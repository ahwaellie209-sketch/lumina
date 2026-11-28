import { readDb } from './store'

/** Public-safe reads: only active services, published designs, approved testimonials and public settings. */
export function getPublicSettings() {
  return readDb((db) => {
    const s = db.business_settings
    return {
      business_name: s.business_name,
      tagline: s.tagline,
      description: s.description,
      about_story: s.about_story,
      about_inspiration: s.about_inspiration,
      about_mission: s.about_mission,
      about_approach: s.about_approach,
      whatsapp_number: s.whatsapp_number,
      instagram_url: s.instagram_url,
      tiktok_url: s.tiktok_url,
      email: s.email,
      location: s.location,
      currency: s.currency,
      timezone: s.timezone,
    }
  })
}

export type PublicSettings = Awaited<ReturnType<typeof getPublicSettings>>

export function getActiveServices() {
  return readDb((db) =>
    db.services
      .filter((s) => s.is_active)
      .map((s) => ({ ...s, currency: db.business_settings.currency })),
  )
}

export type PublicService = Awaited<ReturnType<typeof getActiveServices>>[number]

export function getPublishedGallery() {
  return readDb((db) => ({
    items: db.gallery.filter((g) => g.is_published).sort((a, b) => b.created_at.localeCompare(a.created_at)),
    categories: db.gallery_categories,
    currency: db.business_settings.currency,
  }))
}

export function getFeaturedDesigns(limit = 4) {
  return readDb((db) => db.gallery.filter((g) => g.is_published && g.is_featured).slice(0, limit))
}

export function getApprovedTestimonials() {
  return readDb((db) =>
    db.testimonials
      .filter((t) => t.is_approved)
      .map(({ id, name, message }) => ({ id, name, message })),
  )
}

export function getBookingCalendarRules() {
  return readDb((db) => ({
    closedDays: db.business_hours.filter((h) => !h.is_open).map((h) => h.day_of_week),
    blockedDates: db.blocked_dates.map((b) => b.blocked_date),
    timezone: db.business_settings.timezone,
  }))
}
