import type { Metadata } from 'next'
import { BookingForm } from '@/components/site/booking-form'
import { PageHero } from '@/components/site/section-heading'
import { BOOKING_WINDOW_DAYS } from '@/lib/booking/availability'
import { addDays, nowInZone } from '@/lib/booking/time'
import { getActiveServices, getBookingCalendarRules } from '@/lib/db/queries'

export const dynamic = 'force-dynamic'

export const metadata: Metadata = {
  title: 'Book an Appointment',
  description: 'Request a henna appointment with Ahwa,zZ Henna Studio. Choose your service, date and time.',
}

export default async function BookPage({ searchParams }: { searchParams: Promise<{ service?: string; design?: string }> }) {
  const [{ service, design }, services, rules] = await Promise.all([searchParams, getActiveServices(), getBookingCalendarRules()])
  const today = nowInZone(rules.timezone).date

  return (
    <>
      <PageHero
        eyebrow="Booking"
        title="Request your appointment"
        description="Choose a service and an available time. Your request is reviewed personally and confirmed by the studio."
      />
      <section className="px-4 py-16 md:px-6 md:py-24">
        <div className="mx-auto max-w-3xl rounded-2xl border border-border bg-card p-6 shadow-sm md:p-10">
          {services.length ? (
            <BookingForm
              services={services.map((s) => ({ id: s.id, name: s.name, price: s.price, currency: s.currency, duration_minutes: s.duration_minutes }))}
              initialServiceId={services.some((s) => s.id === service) ? service : undefined}
              initialDesign={design?.slice(0, 200)}
              minDate={today}
              maxDate={addDays(today, BOOKING_WINDOW_DAYS)}
              closedDays={rules.closedDays}
              blockedDates={rules.blockedDates}
            />
          ) : (
            <p className="text-center text-muted-foreground">Online booking is temporarily unavailable. Please contact us on WhatsApp.</p>
          )}
        </div>
      </section>
    </>
  )
}
