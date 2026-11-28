import type { Booking, Database } from '@/types/database.types'
import { dayOfWeek, minutesToTime, nowInZone, timeToMinutes, zonedToUtcIso } from './time'

export const BOOKING_WINDOW_DAYS = 90

/** Statuses that hold a confirmed (or proposed) slot on the calendar. */
const SLOT_HOLDING_STATUSES: Booking['status'][] = ['approved', 'rescheduled']

export function rangesOverlap(aStart: number, aEnd: number, bStart: number, bEnd: number) {
  return aStart < bEnd && bStart < aEnd
}

export function findConflict(db: Database, startIso: string, endIso: string, ignoreBookingId?: string) {
  const start = Date.parse(startIso)
  const end = Date.parse(endIso)
  return db.bookings.find(
    (b) =>
      b.id !== ignoreBookingId &&
      SLOT_HOLDING_STATUSES.includes(b.status) &&
      b.confirmed_start &&
      b.confirmed_end &&
      rangesOverlap(start, end, Date.parse(b.confirmed_start), Date.parse(b.confirmed_end)),
  )
}

export type DateCheck = { ok: true } | { ok: false; reason: string }

export function checkDate(db: Database, date: string): DateCheck {
  const tz = db.business_settings.timezone
  const today = nowInZone(tz).date
  if (date < today) return { ok: false, reason: 'Please choose a date in the future.' }
  const blocked = db.blocked_dates.find((b) => b.blocked_date === date)
  if (blocked) return { ok: false, reason: blocked.reason || 'The studio is unavailable on this date.' }
  const hours = db.business_hours.find((h) => h.day_of_week === dayOfWeek(date))
  if (!hours?.is_open) return { ok: false, reason: 'The studio is closed on this day.' }
  return { ok: true }
}

/**
 * Lists start times for a service on a date that fit within opening hours, avoid breaks,
 * and do not overlap appointments that already hold a slot.
 */
export function getAvailableSlots(db: Database, date: string, durationMinutes: number, ignoreBookingId?: string) {
  if (!checkDate(db, date).ok) return []
  const settings = db.business_settings
  const hours = db.business_hours.find((h) => h.day_of_week === dayOfWeek(date))!
  const open = timeToMinutes(hours.opening_time)
  const close = timeToMinutes(hours.closing_time)
  const step = Math.max(15, settings.slot_interval_minutes)
  const now = nowInZone(settings.timezone)
  const slots: string[] = []

  for (let start = open; start + durationMinutes <= close; start += step) {
    const end = start + durationMinutes
    if (date === now.date && start <= now.minutes) continue
    const hitsBreak = db.breaks.some((br) =>
      rangesOverlap(start, end, timeToMinutes(br.start_time), timeToMinutes(br.end_time)),
    )
    if (hitsBreak) continue
    const time = minutesToTime(start)
    const startIso = zonedToUtcIso(date, time, settings.timezone)
    const endIso = new Date(Date.parse(startIso) + durationMinutes * 60_000).toISOString()
    if (findConflict(db, startIso, endIso, ignoreBookingId)) continue
    slots.push(time)
  }
  return slots
}

export function slotRange(db: Database, date: string, time: string, durationMinutes: number) {
  const startIso = zonedToUtcIso(date, time, db.business_settings.timezone)
  const endIso = new Date(Date.parse(startIso) + durationMinutes * 60_000).toISOString()
  return { startIso, endIso }
}
