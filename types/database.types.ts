export const BOOKING_STATUSES = ['pending', 'approved', 'declined', 'rescheduled', 'cancelled'] as const
export type BookingStatus = (typeof BOOKING_STATUSES)[number]

export const USER_ROLES = ['admin', 'customer'] as const
export type UserRole = (typeof USER_ROLES)[number]

export interface Profile {
  id: string
  email: string
  full_name: string
  role: UserRole
  password_hash: string
  created_at: string
}

export interface Session {
  token_hash: string
  user_id: string
  expires_at: string
}

export interface Service {
  id: string
  name: string
  slug: string
  description: string
  price: number
  currency: string
  duration_minutes: number
  image_url: string | null
  is_active: boolean
  is_popular: boolean
  created_at: string
  updated_at: string
}

export interface GalleryItem {
  id: string
  title: string
  description: string
  category: string
  image_url: string
  starting_price: number | null
  is_featured: boolean
  is_published: boolean
  created_at: string
}

export interface Booking {
  id: string
  booking_reference: string
  customer_name: string
  customer_phone: string
  customer_email: string | null
  service_id: string
  preferred_date: string
  preferred_time: string
  confirmed_start: string | null
  confirmed_end: string | null
  design_preference: string | null
  special_requests: string | null
  reference_image_url: string | null
  status: BookingStatus
  admin_notes: string | null
  created_at: string
  updated_at: string
}

export interface BusinessSettings {
  id: string
  business_name: string
  tagline: string
  description: string
  about_story: string
  about_inspiration: string
  about_mission: string
  about_approach: string
  whatsapp_number: string
  instagram_url: string
  tiktok_url: string
  email: string
  location: string
  currency: string
  timezone: string
  slot_interval_minutes: number
  updated_at: string
}

export interface BusinessHours {
  id: string
  day_of_week: number
  opening_time: string
  closing_time: string
  is_open: boolean
}

export interface BreakPeriod {
  id: string
  label: string
  start_time: string
  end_time: string
}

export interface BlockedDate {
  id: string
  blocked_date: string
  reason: string
  created_at: string
}

export type NotificationType = 'new_booking' | 'approved' | 'declined' | 'rescheduled' | 'cancelled'
export type NotificationStatus = 'in_app' | 'queued' | 'sent' | 'failed'

export interface Notification {
  id: string
  booking_id: string
  recipient: string
  message: string
  notification_type: NotificationType
  status: NotificationStatus
  created_at: string
}

export interface Testimonial {
  id: string
  name: string
  message: string
  is_approved: boolean
  created_at: string
}

export interface ContactMessage {
  id: string
  name: string
  email: string
  phone: string | null
  message: string
  is_read: boolean
  created_at: string
}

export interface Database {
  profiles: Profile[]
  sessions: Session[]
  services: Service[]
  gallery: GalleryItem[]
  gallery_categories: string[]
  bookings: Booking[]
  business_settings: BusinessSettings
  business_hours: BusinessHours[]
  breaks: BreakPeriod[]
  blocked_dates: BlockedDate[]
  notifications: Notification[]
  testimonials: Testimonial[]
  contact_messages: ContactMessage[]
}
