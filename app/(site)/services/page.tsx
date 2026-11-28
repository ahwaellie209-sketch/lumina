import type { Metadata } from 'next'
import { PageHero } from '@/components/site/section-heading'
import { ServiceCard } from '@/components/site/service-card'
import { getActiveServices } from '@/lib/db/queries'

export const dynamic = 'force-dynamic'

export const metadata: Metadata = {
  title: 'Services & Prices',
  description: 'Henna services and prices at Ahwa,zZ Henna Studio — simple, detailed, bridal, feet, minimalist, event and custom henna.',
}

export default async function ServicesPage() {
  const services = await getActiveServices()
  return (
    <>
      <PageHero
        eyebrow="Services"
        title="Henna services & prices"
        description="Every appointment is hand-drawn with care. Prices and durations are a guide — custom requests are always welcome."
      />
      <section className="px-4 py-16 md:px-6 md:py-24">
        <div className="mx-auto max-w-6xl">
          {services.length ? (
            <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
              {services.map((s) => (
                <ServiceCard key={s.id} service={s} />
              ))}
            </div>
          ) : (
            <p className="text-center text-muted-foreground">Our service menu is being updated. Please check back soon.</p>
          )}
        </div>
      </section>
    </>
  )
}
