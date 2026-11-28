import { randomUUID } from 'node:crypto'
import type { Database, GalleryItem, Service } from '@/types/database.types'

export const DEFAULT_CATEGORIES = [
  'African Henna',
  'Arabic Henna',
  'Indian Henna',
  'Bridal Henna',
  'Minimalist Henna',
  'Floral Henna',
  'Festival Henna',
  'Custom Designs',
]

export function createSeed(): Database {
  const now = new Date().toISOString()

  const service = (
    name: string,
    slug: string,
    description: string,
    price: number,
    duration: number,
    image: string,
    popular = false,
  ): Service => ({
    id: randomUUID(),
    name,
    slug,
    description,
    price,
    currency: 'SLE',
    duration_minutes: duration,
    image_url: image,
    is_active: true,
    is_popular: popular,
    created_at: now,
    updated_at: now,
  })

  const design = (
    title: string,
    category: string,
    description: string,
    image: string,
    price: number | null,
    featured: boolean,
  ): GalleryItem => ({
    id: randomUUID(),
    title,
    description,
    category,
    image_url: image,
    starting_price: price,
    is_featured: featured,
    is_published: true,
    created_at: now,
  })

  return {
    profiles: [],
    sessions: [],
    services: [
      service('Simple Henna', 'simple-henna', 'Elegant, quick designs for any occasion — perfect for a first henna experience.', 100, 30, '/images/designs/minimalist.png', true),
      service('Detailed Henna', 'detailed-henna', 'Intricate patterns with fine linework, shading and layered motifs.', 250, 60, '/images/designs/floral.png', true),
      service('Full Hand Henna', 'full-hand-henna', 'Front and back of the hand, from fingertips to wrist.', 350, 75, '/images/designs/african.png'),
      service('Bridal Henna', 'bridal-henna', 'Our signature bridal experience with hands and arms in rich, personalised detail.', 1500, 240, '/images/designs/bridal.png', true),
      service('Feet Henna', 'feet-henna', 'Graceful patterns for the feet and ankles.', 250, 60, '/images/designs/feet.png'),
      service('Minimalist Henna', 'minimalist-henna', 'Clean lines, dots and delicate accents for a modern look.', 120, 30, '/images/designs/minimalist.png'),
      service('Event & Party Henna', 'event-party-henna', 'Henna for guests at weddings, birthdays and celebrations. Price per guest.', 80, 120, '/images/designs/festival.png'),
      service('Custom Henna', 'custom-henna', 'Bring your idea and we will create a one-of-a-kind design just for you.', 300, 90, '/images/about-studio.png'),
    ],
    gallery: [
      design('Royal Bride', 'Bridal Henna', 'Full bridal mehndi with paisley, peacock and lattice details.', '/images/designs/bridal.png', 1500, true),
      design('Rose Vine', 'Floral Henna', 'Bold Arabic-inspired roses trailing across the hand.', '/images/designs/floral.png', 250, true),
      design('Heritage Lines', 'African Henna', 'Geometric motifs inspired by West African textile art.', '/images/designs/african.png', 300, true),
      design('Fine Whisper', 'Minimalist Henna', 'Delicate lines and dots for an understated, modern look.', '/images/designs/minimalist.png', 100, true),
      design('Mandala Steps', 'Indian Henna', 'Traditional mandala and lace work for the feet.', '/images/designs/feet.png', 250, false),
      design('Crescent Celebration', 'Festival Henna', 'A festive palm design with crescent moon and stars.', '/images/designs/festival.png', 200, false),
    ],
    gallery_categories: [...DEFAULT_CATEGORIES],
    bookings: [],
    business_settings: {
      id: randomUUID(),
      business_name: 'Ahwa,zZ Henna Studio',
      tagline: 'Where Art Meets Tradition.',
      description:
        'Ahwa,zZ Henna Studio creates beautiful, personalised henna artistry — from timeless cultural patterns to modern designs.',
      about_story:
        'Our story will be shared here soon. The studio owner can update this section from the admin dashboard.',
      about_inspiration:
        'Inspiration drawn from African, Arabic and Indian henna traditions, and from the people we create for.',
      about_mission:
        'To make every client feel celebrated through thoughtful, beautiful henna artistry and a warm, welcoming experience.',
      about_approach:
        'Every design begins with a conversation. We listen, sketch and adapt patterns to suit your style, your occasion and your story.',
      whatsapp_number: '+23200000000',
      instagram_url: 'https://instagram.com/',
      tiktok_url: 'https://tiktok.com/',
      email: 'hello@example.com',
      location: 'Freetown, Sierra Leone',
      currency: 'SLE',
      timezone: 'Africa/Freetown',
      slot_interval_minutes: 30,
      updated_at: now,
    },
    business_hours: Array.from({ length: 7 }, (_, day) => ({
      id: randomUUID(),
      day_of_week: day,
      opening_time: day === 0 ? '12:00' : '09:00',
      closing_time: day === 0 ? '17:00' : '18:00',
      is_open: day !== 1,
    })),
    breaks: [{ id: randomUUID(), label: 'Lunch', start_time: '13:00', end_time: '14:00' }],
    blocked_dates: [],
    notifications: [],
    testimonials: [],
    contact_messages: [],
  }
}
