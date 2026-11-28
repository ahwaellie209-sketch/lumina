import { randomUUID } from 'node:crypto'
import type { Booking, Database, Notification, NotificationType } from '@/types/database.types'
import { formatDateLong, formatInZone, formatTime12 } from '@/lib/utils/format'

/**
 * A delivery provider (email, WhatsApp, SMS). Register one in `providers` to enable
 * outbound delivery. Until a provider confirms delivery, notifications stay `queued`.
 */
export interface NotificationProvider {
  channel: 'email' | 'whatsapp'
  canDeliver(booking: Booking): boolean
  send(input: { to: string; message: string }): Promise<{ delivered: boolean }>
}

export const providers: NotificationProvider[] = []

function describeSlot(db: Database, booking: Booking) {
  const tz = db.business_settings.timezone
  if (booking.confirmed_start) {
    return `${formatInZone(booking.confirmed_start, tz, { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' })} at ${formatInZone(booking.confirmed_start, tz, { hour: 'numeric', minute: '2-digit' })}`
  }
  return `${formatDateLong(booking.preferred_date)} at ${formatTime12(booking.preferred_time)}`
}

export function buildCustomerMessage(db: Database, booking: Booking, type: NotificationType) {
  const name = db.business_settings.business_name
  const service = db.services.find((s) => s.id === booking.service_id)?.name ?? 'your henna appointment'
  const slot = describeSlot(db, booking)
  const ref = booking.booking_reference
  switch (type) {
    case 'approved':
      return `Hello ${booking.customer_name}, your ${service} appointment with ${name} is confirmed for ${slot}. Reference: ${ref}.`
    case 'declined':
      return `Hello ${booking.customer_name}, unfortunately ${name} is unable to accept your request (${ref}). Please get in touch to find another time.`
    case 'rescheduled':
      return `Hello ${booking.customer_name}, ${name} would like to propose ${slot} for your ${service} appointment (${ref}). Please reply to confirm.`
    case 'cancelled':
      return `Hello ${booking.customer_name}, your ${service} appointment (${ref}) with ${name} has been cancelled.`
    default:
      return `New booking request ${ref} from ${booking.customer_name} for ${service} on ${slot}.`
  }
}

/** Records a notification inside the current transaction. */
export function recordNotification(db: Database, booking: Booking, type: NotificationType) {
  const isAdmin = type === 'new_booking'
  const notification: Notification = {
    id: randomUUID(),
    booking_id: booking.id,
    recipient: isAdmin ? 'admin' : booking.customer_email || booking.customer_phone,
    message: buildCustomerMessage(db, booking, type),
    notification_type: type,
    status: isAdmin ? 'in_app' : 'queued',
    created_at: new Date().toISOString(),
  }
  db.notifications.unshift(notification)
  return notification
}

/** Attempts delivery through configured providers; only marks `sent` on confirmed delivery. */
export async function dispatch(notification: Notification, booking: Booking) {
  if (notification.status !== 'queued') return notification.status
  const provider = providers.find((p) => p.canDeliver(booking))
  if (!provider) return 'queued' as const
  try {
    const result = await provider.send({ to: notification.recipient, message: notification.message })
    return result.delivered ? ('sent' as const) : ('failed' as const)
  } catch {
    return 'failed' as const
  }
}
