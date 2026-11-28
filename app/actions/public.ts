'use server'

import { randomBytes, randomUUID } from 'node:crypto'
import { revalidatePath } from 'next/cache'
import { readDb, transaction } from '@/lib/db/store'
import { checkDate, getAvailableSlots, BOOKING_WINDOW_DAYS } from '@/lib/booking/availability'
import { addDays, nowInZone } from '@/lib/booking/time'
import { bookingRequestSchema, contactSchema, fieldErrors, testimonialSchema } from '@/lib/validation/schemas'
import { rateLimit } from '@/lib/rate-limit'
import { isRealFile, saveUpload } from '@/lib/storage'
import { recordNotification } from '@/lib/notifications'
import type { Booking } from '@/types/database.types'

export type FormState = {
  status: 'idle' | 'success' | 'error'
  message?: string
  errors?: Record<string, string>
  reference?: string
}

export async function getSlotsAction(serviceId: string, date: string) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) return { slots: [] as string[], reason: 'Please choose a valid date.' }
  return readDb((db) => {
    const service = db.services.find((s) => s.id === serviceId && s.is_active)
    if (!service) return { slots: [] as string[], reason: 'Please choose a service first.' }
    const check = checkDate(db, date)
    if (!check.ok) return { slots: [] as string[], reason: check.reason }
    const slots = getAvailableSlots(db, date, service.duration_minutes)
    return { slots, reason: slots.length ? undefined : 'No times are available on this date. Please try another day.' }
  })
}

function newReference() {
  const alphabet = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'
  const bytes = randomBytes(6)
  return `AHZ-${Array.from(bytes, (b) => alphabet[b % alphabet.length]).join('')}`
}

export async function submitBookingAction(_prev: FormState, formData: FormData): Promise<FormState> {
  if (formData.get('website')) return { status: 'success', message: 'Thank you.' }

  if (!(await rateLimit('booking', 5, 10 * 60_000))) {
    return { status: 'error', message: 'Too many requests. Please wait a few minutes and try again.' }
  }

  const parsed = bookingRequestSchema.safeParse(Object.fromEntries(formData))
  if (!parsed.success) {
    return { status: 'error', message: 'Please check the highlighted fields.', errors: fieldErrors(parsed.error) }
  }

  let reference_image_url: string | null = null
  const file = formData.get('reference_image')
  if (isRealFile(file)) {
    const upload = await saveUpload('booking-references', file)
    if (!upload.ok) return { status: 'error', message: upload.error, errors: { reference_image: upload.error } }
    reference_image_url = upload.url
  }

  const input = parsed.data
  try {
    const reference = await transaction((db) => {
      const service = db.services.find((s) => s.id === input.service_id && s.is_active)
      if (!service) throw new Error('This service is no longer available.')
      const today = nowInZone(db.business_settings.timezone).date
      if (input.preferred_date > addDays(today, BOOKING_WINDOW_DAYS)) {
        throw new Error(`Requests can be made up to ${BOOKING_WINDOW_DAYS} days ahead.`)
      }
      const check = checkDate(db, input.preferred_date)
      if (!check.ok) throw new Error(check.reason)
      if (!getAvailableSlots(db, input.preferred_date, service.duration_minutes).includes(input.preferred_time)) {
        throw new Error('That time is no longer available. Please choose another time.')
      }
      let ref = newReference()
      while (db.bookings.some((b) => b.booking_reference === ref)) ref = newReference()
      const now = new Date().toISOString()
      const booking: Booking = {
        id: randomUUID(),
        booking_reference: ref,
        customer_name: input.customer_name,
        customer_phone: input.customer_phone,
        customer_email: input.customer_email,
        service_id: service.id,
        preferred_date: input.preferred_date,
        preferred_time: input.preferred_time,
        confirmed_start: null,
        confirmed_end: null,
        design_preference: input.design_preference,
        special_requests: input.special_requests,
        reference_image_url,
        status: 'pending',
        admin_notes: null,
        created_at: now,
        updated_at: now,
      }
      db.bookings.unshift(booking)
      recordNotification(db, booking, 'new_booking')
      return ref
    })
    revalidatePath('/admin', 'layout')
    return {
      status: 'success',
      reference,
      message:
        'Thank you for choosing Ahwa,zZ Henna Studio! Your appointment request has been received. We will contact you once your request has been reviewed.',
    }
  } catch (error) {
    return { status: 'error', message: error instanceof Error ? error.message : 'Something went wrong. Please try again.' }
  }
}

export async function submitContactAction(_prev: FormState, formData: FormData): Promise<FormState> {
  if (formData.get('website')) return { status: 'success', message: 'Thank you.' }
  if (!(await rateLimit('contact', 5, 10 * 60_000))) {
    return { status: 'error', message: 'Too many messages. Please try again later.' }
  }
  const parsed = contactSchema.safeParse(Object.fromEntries(formData))
  if (!parsed.success) return { status: 'error', message: 'Please check the highlighted fields.', errors: fieldErrors(parsed.error) }
  await transaction((db) => {
    db.contact_messages.unshift({
      id: randomUUID(),
      ...parsed.data,
      is_read: false,
      created_at: new Date().toISOString(),
    })
  })
  revalidatePath('/admin', 'layout')
  return { status: 'success', message: 'Thank you for your message. We will be in touch soon.' }
}

export async function submitTestimonialAction(_prev: FormState, formData: FormData): Promise<FormState> {
  if (formData.get('website')) return { status: 'success', message: 'Thank you.' }
  if (!(await rateLimit('testimonial', 3, 60 * 60_000))) {
    return { status: 'error', message: 'Too many submissions. Please try again later.' }
  }
  const parsed = testimonialSchema.safeParse(Object.fromEntries(formData))
  if (!parsed.success) return { status: 'error', message: 'Please check the highlighted fields.', errors: fieldErrors(parsed.error) }
  await transaction((db) => {
    db.testimonials.unshift({
      id: randomUUID(),
      ...parsed.data,
      is_approved: false,
      created_at: new Date().toISOString(),
    })
  })
  return { status: 'success', message: 'Thank you! Your review will appear once it has been approved.' }
}
