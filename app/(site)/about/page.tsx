import type { Metadata } from 'next'
import Image from 'next/image'
import Link from 'next/link'
import { PageHero } from '@/components/site/section-heading'
import { getPublicSettings } from '@/lib/db/queries'

export const dynamic = 'force-dynamic'

export const metadata: Metadata = {
  title: 'About',
  description: 'The story, inspiration and mission behind Ahwa,zZ Henna Studio.',
}

export default async function AboutPage() {
  const s = await getPublicSettings()
  const blocks = [
    { title: 'Our inspiration', text: s.about_inspiration },
    { title: 'Our mission', text: s.about_mission },
    { title: 'Our approach', text: s.about_approach },
  ].filter((b) => b.text)

  return (
    <>
      <PageHero eyebrow="About" title={`About ${s.business_name}`} description={s.tagline} />
      <section className="px-4 py-16 md:px-6 md:py-24">
        <div className="mx-auto grid max-w-6xl items-start gap-12 md:grid-cols-2">
          <div className="relative aspect-[4/5] overflow-hidden rounded-2xl gold-frame">
            <Image src="/images/about-studio.png" alt="Henna artist creating a design" fill sizes="(min-width: 768px) 50vw, 100vw" className="object-cover" />
          </div>
          <div className="flex flex-col gap-10">
            <div className="flex flex-col gap-4">
              <h2 className="font-serif text-3xl text-forest md:text-4xl">Our story</h2>
              <p className="whitespace-pre-line text-pretty leading-relaxed text-muted-foreground">{s.about_story}</p>
            </div>
            {blocks.map((b) => (
              <div key={b.title} className="flex flex-col gap-3 border-l-2 border-gold pl-5">
                <h3 className="font-serif text-xl text-forest">{b.title}</h3>
                <p className="whitespace-pre-line leading-relaxed text-muted-foreground">{b.text}</p>
              </div>
            ))}
            <Link href="/book" className="inline-flex h-11 w-fit items-center rounded-full bg-primary px-6 text-sm font-semibold text-primary-foreground hover:bg-forest">
              Book an appointment
            </Link>
          </div>
        </div>
      </section>
    </>
  )
}
