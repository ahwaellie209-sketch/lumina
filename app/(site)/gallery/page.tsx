import type { Metadata } from 'next'
import { GalleryGrid } from '@/components/site/gallery-grid'
import { PageHero } from '@/components/site/section-heading'
import { getPublishedGallery } from '@/lib/db/queries'

export const dynamic = 'force-dynamic'

export const metadata: Metadata = {
  title: 'Design Gallery',
  description: 'Browse African, Arabic, Indian, bridal, floral, minimalist and festival henna designs by Ahwa,zZ Henna Studio.',
}

export default async function GalleryPage() {
  const { items, categories, currency } = await getPublishedGallery()
  const used = categories.filter((c) => items.some((i) => i.category === c))
  return (
    <>
      <PageHero eyebrow="Gallery" title="Our henna designs" description="Find inspiration for your next appointment, then book the design you love." />
      <section className="px-4 py-16 md:px-6 md:py-24">
        <div className="mx-auto max-w-6xl">
          <GalleryGrid items={items} categories={used} currency={currency} />
        </div>
      </section>
    </>
  )
}
