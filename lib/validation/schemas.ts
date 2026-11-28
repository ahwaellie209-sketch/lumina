import { z } from 'zod'

const dateString = z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'Please choose a valid date.')
const timeString = z.string().regex(/^([01]\d|2[0-3]):[0-5]\d$/, 'Please choose a valid time.')
const optionalText = (max: number) =>
  z
    .string()
    .trim()
    .max(max, `Please keep this under ${max} characters.`)
    .optional()
    .transform((v) => (v ? v : null))

export const bookingRequestSchema = z.object({
  customer_name: z.string().trim().min(2, 'Please enter your full name.').max(100),
  customer_phone: z
    .string()
    .trim()
    .regex(/^\+?[\d\s()-]{7,20}$/, 'Please enter a valid phone number.'),
  customer_email: z
    .union([z.literal(''), z.email('Please enter a valid email address.')])
    .optional()
    .transform((v) => (v ? v : null)),
  service_id: z.uuid('Please select a service.'),
  preferred_date: dateString,
  preferred_time: timeString,
  design_preference: optionalText(200),
  special_requests: optionalText(1000),
})

export type BookingRequestInput = z.input<typeof bookingRequestSchema>

export const serviceSchema = z.object({
  name: z.string().trim().min(2, 'Name is required.').max(80),
  description: z.string().trim().min(5, 'Add a short description.').max(600),
  price: z.coerce.number().min(0, 'Price cannot be negative.').max(1_000_000),
  duration_minutes: z.coerce.number().int().min(15, 'Minimum 15 minutes.').max(720),
  is_active: z.boolean(),
  is_popular: z.boolean(),
})

export const gallerySchema = z.object({
  title: z.string().trim().min(2, 'Title is required.').max(80),
  description: z.string().trim().max(400).default(''),
  category: z.string().trim().min(2, 'Choose a category.').max(60),
  starting_price: z
    .union([z.literal(''), z.coerce.number().min(0)])
    .transform((v) => (v === '' ? null : v)),
  is_featured: z.boolean(),
  is_published: z.boolean(),
})

export const settingsSchema = z.object({
  business_name: z.string().trim().min(2).max(80),
  tagline: z.string().trim().max(120),
  description: z.string().trim().max(600),
  about_story: z.string().trim().max(3000),
  about_inspiration: z.string().trim().max(2000),
  about_mission: z.string().trim().max(2000),
  about_approach: z.string().trim().max(2000),
  whatsapp_number: z.string().trim().max(25),
  instagram_url: z.union([z.literal(''), z.url('Enter a full Instagram URL.')]),
  tiktok_url: z.union([z.literal(''), z.url('Enter a full TikTok URL.')]),
  email: z.union([z.literal(''), z.email('Enter a valid email.')]),
  location: z.string().trim().max(160),
  currency: z
    .string()
    .trim()
    .toUpperCase()
    .regex(/^[A-Z]{3}$/, 'Use a 3-letter currency code, e.g. SLE.'),
  timezone: z.string().trim().refine((tz) => {
    try {
      new Intl.DateTimeFormat('en', { timeZone: tz })
      return true
    } catch {
      return false
    }
  }, 'Enter a valid IANA timezone, e.g. Africa/Freetown.'),
})

export const contactSchema = z.object({
  name: z.string().trim().min(2, 'Please enter your name.').max(100),
  email: z.email('Please enter a valid email address.'),
  phone: optionalText(25),
  message: z.string().trim().min(10, 'Please write a short message.').max(2000),
})

export const testimonialSchema = z.object({
  name: z.string().trim().min(2, 'Please enter your name.').max(80),
  message: z.string().trim().min(10, 'Please share a little more.').max(600),
})

export const loginSchema = z.object({
  email: z.email('Enter a valid email.'),
  password: z.string().min(1, 'Enter your password.'),
})

export const setupSchema = z.object({
  full_name: z.string().trim().min(2, 'Enter your name.').max(80),
  email: z.email('Enter a valid email.'),
  password: z.string().min(10, 'Use at least 10 characters.').max(128),
})

export function fieldErrors(error: z.ZodError) {
  const out: Record<string, string> = {}
  for (const issue of error.issues) {
    const key = String(issue.path[0] ?? 'form')
    out[key] ??= issue.message
  }
  return out
}
