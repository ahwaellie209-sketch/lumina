'use server'

import { randomUUID } from 'node:crypto'
import { revalidatePath } from 'next/cache'
import { z } from 'zod'
import { requireAdmin } from '@/lib/auth'
import { transaction } from '@/lib/db/store'
import { checkDate, findConflict, slotRange } from '@/lib/booking/availability'
import { timeToMinutes } from '@/lib/booking/time'
import { dispatch, recordNotification } from '@/lib/notifications'
import { deleteUpload, isRealFile, saveUpload } from '@/lib/storage'
import { fieldErrors, gallerySchema, serviceSchema, settingsSchema } from '@/lib/validation/schemas'
import { slugify } from '@/lib/utils/format'
import type { Booking, NotificationType } from '@/types/database.types'
import type { FormState } from './public'

function refreshPublic() {
  revalidatePath('/', 'layout')
}

const fail = (message: string, errors?: Record<string, string>): FormState => ({ status: 'error', message, errors })
const ok = (message: string): FormState => ({ status: 'success', message })

/* ---------------------------- Bookings ---------------------------- */

const bookingDecisionSchema = z.object({
  id: z.uuid(),
  decision: z.enum(['approve', 'decline', 'reschedule', 'cancel']),
  date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).optional().or(z.literal('')),
  time: z.string().regex(/^([01]\d|2[0-3]):[0-5]\d$/).optional().or(z.literal('')),
  ignore_hours: z.literal('on').optional(),
})

/**
 * Approval and rescheduling run inside a single serialized transaction that re-checks
 * availability, so two simultaneous approvals can never both claim the same slot.
 */
export async function decideBookingAction(_prev: FormState, formData: FormData): Promise<FormState> {
  await requireAdmin()
  const parsed = bookingDecisionSchema.safeParse(Object.fromEntries(formData))
  if (!parsed.success) return fail('Invalid request.')
  const { id, decision, date, time, ignore_hours } = parsed.data

  let result: { booking: Booking; notificationId: string; type: NotificationType }
  try {
    result = await transaction((db) => {
      const booking = db.bookings.find((b) => b.id === id)
      if (!booking) throw new Error('Booking not found.')
      const service = db.services.find((s) => s.id === booking.service_id)
      const duration = service?.duration_minutes ?? 60

      const assignSlot = (slotDate: string, slotTime: string) => {
        if (!ignore_hours) {
          const check = checkDate(db, slotDate)
          if (!check.ok) throw new Error(check.reason)
          const hours = db.business_hours.find((h) => h.is_open && h.day_of_week === new Date(`${slotDate}T00:00:00Z`).getUTCDay())
          const start = timeToMinutes(slotTime)
          if (hours && (start < timeToMinutes(hours.opening_time) || start + duration > timeToMinutes(hours.closing_time))) {
            throw new Error('That time falls outside working hours. Tick "Allow outside working hours" to override.')
          }
        }
        const { startIso, endIso } = slotRange(db, slotDate, slotTime, duration)
        const conflict = findConflict(db, startIso, endIso, booking.id)
        if (conflict) {
          throw new Error(`This time overlaps with booking ${conflict.booking_reference}. Please choose another time.`)
        }
        booking.confirmed_start = startIso
        booking.confirmed_end = endIso
      }

      let type: NotificationType
      if (decision === 'approve') {
        if (!['pending', 'rescheduled'].includes(booking.status)) throw new Error('Only pending or rescheduled requests can be approved.')
        if (booking.status === 'rescheduled' && booking.confirmed_start && !date) {
          const { startIso, endIso } = { startIso: booking.confirmed_start, endIso: booking.confirmed_end! }
          const conflict = findConflict(db, startIso, endIso, booking.id)
          if (conflict) throw new Error(`This time overlaps with booking ${conflict.booking_reference}.`)
        } else {
          assignSlot(date || booking.preferred_date, time || booking.preferred_time)
        }
        booking.status = 'approved'
        type = 'approved'
      } else if (decision === 'reschedule') {
        if (!date || !time) throw new Error('Choose a new date and time to propose.')
        if (['declined', 'cancelled'].includes(booking.status)) throw new Error('This booking is closed.')
        assignSlot(date, time)
        booking.status = 'rescheduled'
        type = 'rescheduled'
      } else if (decision === 'decline') {
        if (booking.status !== 'pending' && booking.status !== 'rescheduled') throw new Error('Only open requests can be declined.')
        booking.status = 'declined'
        booking.confirmed_start = null
        booking.confirmed_end = null
        type = 'declined'
      } else {
        if (booking.status === 'cancelled' || booking.status === 'declined') throw new Error('This booking is already closed.')
        booking.status = 'cancelled'
        booking.confirmed_start = null
        booking.confirmed_end = null
        type = 'cancelled'
      }
      booking.updated_at = new Date().toISOString()
      const notification = recordNotification(db, booking, type)
      return { booking, notificationId: notification.id, type }
    })
  } catch (error) {
    return fail(error instanceof Error ? error.message : 'Could not update booking.')
  }

  const notifications = await transaction((db) => db.notifications.find((n) => n.id === result.notificationId)!)
  const status = await dispatch(notifications, result.booking)
  if (status !== notifications.status) {
    await transaction((db) => {
      const n = db.notifications.find((x) => x.id === result.notificationId)
      if (n) n.status = status
    })
  }

  revalidatePath('/admin', 'layout')
  const labels = { approved: 'approved', declined: 'declined', rescheduled: 'rescheduled', cancelled: 'cancelled', new_booking: '' }
  const delivery =
    status === 'sent'
      ? 'The customer has been notified.'
      : 'Customer notification is queued — no delivery provider is configured yet, so please contact the customer directly.'
  return ok(`Booking ${labels[result.type]}. ${delivery}`)
}

export async function saveBookingNotesAction(_prev: FormState, formData: FormData): Promise<FormState> {
  await requireAdmin()
  const id = z.uuid().safeParse(formData.get('id'))
  const notes = z.string().max(4000).safeParse(formData.get('admin_notes') ?? '')
  if (!id.success || !notes.success) return fail('Notes must be under 4000 characters.')
  await transaction((db) => {
    const b = db.bookings.find((x) => x.id === id.data)
    if (b) {
      b.admin_notes = notes.data.trim() || null
      b.updated_at = new Date().toISOString()
    }
  })
  revalidatePath('/admin', 'layout')
  return ok('Notes saved.')
}

/* ---------------------------- Services ---------------------------- */

export async function saveServiceAction(_prev: FormState, formData: FormData): Promise<FormState> {
  await requireAdmin()
  const id = formData.get('id')?.toString() || null
  const parsed = serviceSchema.safeParse({
    ...Object.fromEntries(formData),
    is_active: formData.get('is_active') === 'on',
    is_popular: formData.get('is_popular') === 'on',
  })
  if (!parsed.success) return fail('Please check the highlighted fields.', fieldErrors(parsed.error))

  let image_url: string | undefined
  const file = formData.get('image')
  if (isRealFile(file)) {
    const upload = await saveUpload('service-images', file)
    if (!upload.ok) return fail(upload.error, { image: upload.error })
    image_url = upload.url
  }

  const previous = await transaction((db) => {
    const now = new Date().toISOString()
    let slug = slugify(parsed.data.name)
    if (db.services.some((s) => s.slug === slug && s.id !== id)) slug = `${slug}-${randomUUID().slice(0, 4)}`
    if (id) {
      const s = db.services.find((x) => x.id === id)
      if (!s) throw new Error('Service not found')
      const old = image_url ? s.image_url : null
      Object.assign(s, parsed.data, { slug, updated_at: now }, image_url ? { image_url } : {})
      return old
    }
    db.services.push({
      id: randomUUID(),
      ...parsed.data,
      slug,
      currency: db.business_settings.currency,
      image_url: image_url ?? null,
      created_at: now,
      updated_at: now,
    })
    return null
  })
  await deleteUpload(previous)
  refreshPublic()
  return ok(id ? 'Service updated.' : 'Service created.')
}

export async function deleteServiceAction(formData: FormData) {
  await requireAdmin()
  const id = String(formData.get('id'))
  const image = await transaction((db) => {
    if (db.bookings.some((b) => b.service_id === id)) {
      const s = db.services.find((x) => x.id === id)
      if (s) s.is_active = false
      return null
    }
    const s = db.services.find((x) => x.id === id)
    db.services = db.services.filter((x) => x.id !== id)
    return s?.image_url ?? null
  })
  await deleteUpload(image)
  refreshPublic()
}

/* ---------------------------- Gallery ---------------------------- */

export async function saveGalleryAction(_prev: FormState, formData: FormData): Promise<FormState> {
  await requireAdmin()
  const id = formData.get('id')?.toString() || null
  const parsed = gallerySchema.safeParse({
    ...Object.fromEntries(formData),
    starting_price: formData.get('starting_price') ?? '',
    is_featured: formData.get('is_featured') === 'on',
    is_published: formData.get('is_published') === 'on',
  })
  if (!parsed.success) return fail('Please check the highlighted fields.', fieldErrors(parsed.error))

  let image_url: string | undefined
  const file = formData.get('image')
  if (isRealFile(file)) {
    const upload = await saveUpload('gallery-images', file)
    if (!upload.ok) return fail(upload.error, { image: upload.error })
    image_url = upload.url
  } else if (!id) {
    return fail('Please upload a photograph.', { image: 'Please upload a photograph.' })
  }

  const previous = await transaction((db) => {
    if (!db.gallery_categories.includes(parsed.data.category)) db.gallery_categories.push(parsed.data.category)
    if (id) {
      const g = db.gallery.find((x) => x.id === id)
      if (!g) throw new Error('Design not found')
      const old = image_url ? g.image_url : null
      Object.assign(g, parsed.data, image_url ? { image_url } : {})
      return old
    }
    db.gallery.unshift({ id: randomUUID(), ...parsed.data, image_url: image_url!, created_at: new Date().toISOString() })
    return null
  })
  await deleteUpload(previous)
  refreshPublic()
  return ok(id ? 'Design updated.' : 'Design added to the gallery.')
}

export async function deleteGalleryAction(formData: FormData) {
  await requireAdmin()
  const id = String(formData.get('id'))
  const image = await transaction((db) => {
    const g = db.gallery.find((x) => x.id === id)
    db.gallery = db.gallery.filter((x) => x.id !== id)
    return g?.image_url ?? null
  })
  await deleteUpload(image)
  refreshPublic()
}

export async function toggleGalleryAction(formData: FormData) {
  await requireAdmin()
  const id = String(formData.get('id'))
  const field = formData.get('field') === 'is_featured' ? 'is_featured' : 'is_published'
  await transaction((db) => {
    const g = db.gallery.find((x) => x.id === id)
    if (g) g[field] = !g[field]
  })
  refreshPublic()
}

export async function addCategoryAction(_prev: FormState, formData: FormData): Promise<FormState> {
  await requireAdmin()
  const name = z.string().trim().min(2).max(60).safeParse(formData.get('category'))
  if (!name.success) return fail('Category names need 2–60 characters.')
  const added = await transaction((db) => {
    if (db.gallery_categories.some((c) => c.toLowerCase() === name.data.toLowerCase())) return false
    db.gallery_categories.push(name.data)
    return true
  })
  refreshPublic()
  return added ? ok('Category added.') : fail('That category already exists.')
}

export async function deleteCategoryAction(formData: FormData) {
  await requireAdmin()
  const name = String(formData.get('category'))
  await transaction((db) => {
    if (db.gallery.some((g) => g.category === name)) return
    db.gallery_categories = db.gallery_categories.filter((c) => c !== name)
  })
  refreshPublic()
}

/* ---------------------------- Availability ---------------------------- */

const timeRe = /^([01]\d|2[0-3]):[0-5]\d$/

export async function saveHoursAction(_prev: FormState, formData: FormData): Promise<FormState> {
  await requireAdmin()
  const interval = z.coerce.number().int().min(15).max(240).safeParse(formData.get('slot_interval_minutes'))
  if (!interval.success) return fail('Appointment interval must be between 15 and 240 minutes.')
  const rows = Array.from({ length: 7 }, (_, day) => ({
    day,
    is_open: formData.get(`open_${day}`) === 'on',
    opening_time: String(formData.get(`opening_${day}`) ?? ''),
    closing_time: String(formData.get(`closing_${day}`) ?? ''),
  }))
  for (const r of rows) {
    if (!r.is_open) continue
    if (!timeRe.test(r.opening_time) || !timeRe.test(r.closing_time) || r.opening_time >= r.closing_time) {
      return fail('Each open day needs a closing time after its opening time.')
    }
  }
  await transaction((db) => {
    db.business_settings.slot_interval_minutes = interval.data
    for (const r of rows) {
      const h = db.business_hours.find((x) => x.day_of_week === r.day)
      if (!h) continue
      h.is_open = r.is_open
      if (r.is_open) {
        h.opening_time = r.opening_time
        h.closing_time = r.closing_time
      }
    }
  })
  refreshPublic()
  return ok('Working hours saved.')
}

export async function addBreakAction(_prev: FormState, formData: FormData): Promise<FormState> {
  await requireAdmin()
  const parsed = z
    .object({ label: z.string().trim().min(1).max(40), start_time: z.string().regex(timeRe), end_time: z.string().regex(timeRe) })
    .refine((v) => v.start_time < v.end_time)
    .safeParse(Object.fromEntries(formData))
  if (!parsed.success) return fail('Add a label and an end time after the start time.')
  await transaction((db) => {
    db.breaks.push({ id: randomUUID(), ...parsed.data })
  })
  refreshPublic()
  return ok('Break added.')
}

export async function deleteBreakAction(formData: FormData) {
  await requireAdmin()
  const id = String(formData.get('id'))
  await transaction((db) => {
    db.breaks = db.breaks.filter((b) => b.id !== id)
  })
  refreshPublic()
}

export async function addBlockedDateAction(_prev: FormState, formData: FormData): Promise<FormState> {
  await requireAdmin()
  const parsed = z
    .object({ blocked_date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/), reason: z.string().trim().max(120).default('') })
    .safeParse(Object.fromEntries(formData))
  if (!parsed.success) return fail('Choose a valid date.')
  const added = await transaction((db) => {
    if (db.blocked_dates.some((b) => b.blocked_date === parsed.data.blocked_date)) return false
    db.blocked_dates.push({ id: randomUUID(), ...parsed.data, created_at: new Date().toISOString() })
    db.blocked_dates.sort((a, b) => a.blocked_date.localeCompare(b.blocked_date))
    return true
  })
  refreshPublic()
  return added ? ok('Date blocked.') : fail('That date is already blocked.')
}

export async function deleteBlockedDateAction(formData: FormData) {
  await requireAdmin()
  const id = String(formData.get('id'))
  await transaction((db) => {
    db.blocked_dates = db.blocked_dates.filter((b) => b.id !== id)
  })
  refreshPublic()
}

/* ---------------------------- Settings ---------------------------- */

export async function saveSettingsAction(_prev: FormState, formData: FormData): Promise<FormState> {
  await requireAdmin()
  const parsed = settingsSchema.safeParse(Object.fromEntries(formData))
  if (!parsed.success) return fail('Please check the highlighted fields.', fieldErrors(parsed.error))
  await transaction((db) => {
    Object.assign(db.business_settings, parsed.data, { updated_at: new Date().toISOString() })
    for (const s of db.services) s.currency = parsed.data.currency
  })
  refreshPublic()
  return ok('Settings saved.')
}

/* ---------------------------- Testimonials & messages ---------------------------- */

export async function moderateTestimonialAction(formData: FormData) {
  await requireAdmin()
  const id = String(formData.get('id'))
  const op = formData.get('op')
  await transaction((db) => {
    if (op === 'delete') db.testimonials = db.testimonials.filter((t) => t.id !== id)
    else {
      const t = db.testimonials.find((x) => x.id === id)
      if (t) t.is_approved = op === 'approve'
    }
  })
  refreshPublic()
}

export async function markMessageReadAction(formData: FormData) {
  await requireAdmin()
  const id = String(formData.get('id'))
  await transaction((db) => {
    const m = db.contact_messages.find((x) => x.id === id)
    if (m) m.is_read = true
  })
  revalidatePath('/admin', 'layout')
}
