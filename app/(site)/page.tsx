import Image from 'next/image'
import Link from 'next/link'
import { CalendarCheck, Palette, Sparkles } from 'lucide-react'
import { SectionHeading } from '@/components/site/section-heading'
import { ServiceCard } from '@/components/site/service-card'
import { TestimonialForm } from '@/components/site/testimonial-form'
import { getActiveServices, getApprovedTestimonials, getFeaturedDesigns, getPublicSettings } from '@/lib/db/queries'

export const dynamic = 'force-dynamic'

const STEPS = [
  { icon: Palette, title: 'Choose your style', text: 'Browse our services and gallery to find the design that speaks to you.' },
  { icon: CalendarCheck, title: 'Request a time', text: 'Pick an available date and time. Your request goes straight to the studio.' },
  { icon: Sparkles, title: 'Get confirmed', text: 'We review your request and confirm your appointment personally.' },
]

export default async function HomePage() {
  const [settings, services, designs, testimonials] = await Promise.all([
    getPublicSettings(),
    getActiveServices(),
    getFeaturedDesigns(4),
    getApprovedTestimonials(),
  ])
  const popular = services.filter((s) => s.is_popular).slice(0, 3)
  const featuredServices = popular.length ? popular : services.slice(0, 3)

  return (
    <>
      <section className="relative isolate overflow-hidden bg-forest">
        <Image
          src="/images/hero-henna.png"
          alt="Hands adorned with intricate henna designs"
          fill
          priority
          sizes="100vw"
          className="-z-10 object-cover opacity-45"
        />
        <div className="absolute inset-0 -z-10 bg-gradient-to-r from-forest via-forest/85 to-forest/30" aria-hidden="true" />
        <div className="mx-auto flex min-h-[78vh] max-w-6xl flex-col justify-center gap-6 px-4 py-20 md:px-6">
          <p className="flex items-center gap-3 text-xs font-semibold uppercase tracking-[0.35em] text-gold">
            <span className="h-px w-10 bg-gold" aria-hidden="true" />
            {settings.business_name}
          </p>
          <h1 className="max-w-2xl text-balance font-serif text-5xl leading-[1.05] text-champagne md:text-7xl">
            {settings.tagline || 'Where Art Meets Tradition.'}
          </h1>
          <p className="max-w-xl text-pretty text-lg leading-relaxed text-champagne/80">{settings.description}</p>
          <div className="flex flex-wrap gap-3 pt-2">
            <Link
              href="/book"
              className="inline-flex h-12 items-center rounded-full bg-gold px-7 text-sm font-semibold text-forest transition-colors hover:bg-champagne"
            >
              Book Appointment
            </Link>
            <Link
              href="/gallery"
              className="inline-flex h-12 items-center rounded-full border border-gold/70 px-7 text-sm font-semibold text-champagne transition-colors hover:bg-white/10"
            >
              View Gallery
            </Link>
          </div>
        </div>
      </section>

      <section className="px-4 py-20 md:px-6 md:py-28">
        <div className="mx-auto flex max-w-6xl flex-col gap-12">
          <SectionHeading
            eyebrow="Our Services"
            title="Artistry for every occasion"
            description="From a simple accent to a full bridal experience, every design is crafted by hand with natural henna."
          />
          <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {featuredServices.map((s) => (
              <ServiceCard key={s.id} service={s} />
            ))}
          </div>
          <Link href="/services" className="self-center text-sm font-semibold text-primary underline-offset-4 hover:underline">
            See all services and prices
          </Link>
        </div>
      </section>

      {designs.length > 0 && (
        <section className="bg-champagne px-4 py-20 md:px-6 md:py-28">
          <div className="mx-auto flex max-w-6xl flex-col gap-12">
            <SectionHeading eyebrow="Featured Designs" title="A glimpse of our work" />
            <ul className="grid grid-cols-2 gap-4 md:grid-cols-4">
              {designs.map((d, i) => (
                <li key={d.id} className={i === 0 ? 'col-span-2 row-span-2' : ''}>
                  <Link href="/gallery" className="group relative block aspect-square overflow-hidden rounded-xl">
                    <Image
                      src={d.image_url}
                      alt={d.title}
                      fill
                      sizes={i === 0 ? '(min-width: 768px) 50vw, 100vw' : '(min-width: 768px) 25vw, 50vw'}
                      className="object-cover transition-transform duration-500 group-hover:scale-105"
                    />
                    <span className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-forest/90 to-transparent p-4 text-sm font-medium text-champagne">
                      {d.title}
                    </span>
                  </Link>
                </li>
              ))}
            </ul>
          </div>
        </section>
      )}

      <section className="px-4 py-20 md:px-6 md:py-28">
        <div className="mx-auto grid max-w-6xl items-center gap-12 md:grid-cols-2">
          <div className="relative aspect-[4/5] overflow-hidden rounded-2xl gold-frame">
            <Image src="/images/about-studio.png" alt="Henna artist at work in the studio" fill sizes="(min-width: 768px) 50vw, 100vw" className="object-cover" />
          </div>
          <div className="flex flex-col gap-6">
            <SectionHeading align="left" eyebrow="About the Studio" title="Celebrating culture through henna" description={settings.about_mission} />
            <Link href="/about" className="inline-flex h-11 w-fit items-center rounded-full border border-primary px-6 text-sm font-semibold text-primary hover:bg-primary hover:text-primary-foreground">
              Our story
            </Link>
          </div>
        </div>
      </section>

      <section className="henna-pattern bg-forest px-4 py-20 md:px-6 md:py-28">
        <div className="mx-auto flex max-w-6xl flex-col gap-12">
          <SectionHeading eyebrow="How Booking Works" title="Three simple steps" tone="dark" />
          <ol className="grid gap-6 md:grid-cols-3">
            {STEPS.map((step, i) => (
              <li key={step.title} className="flex flex-col gap-4 rounded-xl border border-gold/30 bg-forest/60 p-6">
                <div className="flex items-center gap-3">
                  <span className="flex size-10 items-center justify-center rounded-full bg-gold font-serif text-lg text-forest">{i + 1}</span>
                  <step.icon className="size-5 text-gold" aria-hidden="true" />
                </div>
                <h3 className="font-serif text-xl text-champagne">{step.title}</h3>
                <p className="text-sm leading-relaxed text-champagne/75">{step.text}</p>
              </li>
            ))}
          </ol>
        </div>
      </section>

      <section className="px-4 py-20 md:px-6 md:py-28">
        <div className="mx-auto flex max-w-6xl flex-col gap-12">
          <SectionHeading eyebrow="Kind Words" title="From our clients" />
          {testimonials.length > 0 ? (
            <ul className="grid gap-6 md:grid-cols-3">
              {testimonials.slice(0, 6).map((t) => (
                <li key={t.id}>
                  <figure className="flex h-full flex-col gap-4 rounded-xl border border-border bg-card p-6">
                    <blockquote className="flex-1 font-serif text-lg leading-relaxed text-ink">{`“${t.message}”`}</blockquote>
                    <figcaption className="text-sm font-semibold text-primary">{t.name}</figcaption>
                  </figure>
                </li>
              ))}
            </ul>
          ) : (
            <p className="text-center text-muted-foreground">Be the first to share your experience with the studio.</p>
          )}
          <TestimonialForm />
        </div>
      </section>

      <section className="bg-champagne px-4 py-16 md:px-6">
        <div className="mx-auto flex max-w-4xl flex-col items-center gap-6 text-center">
          <h2 className="text-balance font-serif text-3xl text-forest md:text-4xl">Ready for your henna moment?</h2>
          <Link href="/book" className="inline-flex h-12 items-center rounded-full bg-primary px-8 text-sm font-semibold text-primary-foreground hover:bg-forest">
            Book Appointment
          </Link>
        </div>
      </section>
    </>
  )
}
