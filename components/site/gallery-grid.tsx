'use client'

import Image from 'next/image'
import Link from 'next/link'
import { useEffect, useRef, useState } from 'react'
import { X } from 'lucide-react'
import type { GalleryItem } from '@/types/database.types'
import { formatPrice } from '@/lib/utils/format'
import { cn } from '@/lib/utils'

export function GalleryGrid({ items, categories, currency }: { items: GalleryItem[]; categories: string[]; currency: string }) {
  const [filter, setFilter] = useState<string>('All')
  const [active, setActive] = useState<GalleryItem | null>(null)
  const dialogRef = useRef<HTMLDialogElement>(null)
  const visible = filter === 'All' ? items : items.filter((i) => i.category === filter)

  useEffect(() => {
    const dialog = dialogRef.current
    if (!dialog) return
    if (active && !dialog.open) dialog.showModal()
    if (!active && dialog.open) dialog.close()
  }, [active])

  if (!items.length) {
    return <p className="text-center text-muted-foreground">New designs are coming soon.</p>
  }

  return (
    <div className="flex flex-col gap-10">
      <div role="group" aria-label="Filter designs by category" className="flex flex-wrap justify-center gap-2">
        {['All', ...categories].map((c) => (
          <button
            key={c}
            type="button"
            aria-pressed={filter === c}
            onClick={() => setFilter(c)}
            className={cn(
              'h-9 rounded-full border px-4 text-sm transition-colors',
              filter === c ? 'border-primary bg-primary text-primary-foreground' : 'border-border text-ink hover:border-gold hover:text-primary',
            )}
          >
            {c}
          </button>
        ))}
      </div>

      <ul className="grid grid-cols-2 gap-4 md:grid-cols-3">
        {visible.map((item) => (
          <li key={item.id}>
            <button
              type="button"
              onClick={() => setActive(item)}
              className="group relative block aspect-[4/5] w-full overflow-hidden rounded-xl text-left focus-visible:ring-3 focus-visible:ring-ring"
            >
              <Image
                src={item.image_url}
                alt={item.title}
                fill
                sizes="(min-width: 768px) 33vw, 50vw"
                className="object-cover transition-transform duration-500 group-hover:scale-105"
              />
              <span className="absolute inset-x-0 bottom-0 flex flex-col gap-0.5 bg-gradient-to-t from-forest/95 via-forest/60 to-transparent p-4">
                <span className="text-xs uppercase tracking-widest text-gold">{item.category}</span>
                <span className="font-serif text-lg text-champagne">{item.title}</span>
              </span>
            </button>
          </li>
        ))}
      </ul>

      <dialog
        ref={dialogRef}
        onClose={() => setActive(null)}
        onClick={(e) => e.target === e.currentTarget && setActive(null)}
        aria-labelledby="gallery-dialog-title"
        className="m-auto w-[min(92vw,56rem)] overflow-hidden rounded-2xl bg-card p-0 backdrop:bg-forest/80"
      >
        {active && (
          <div className="grid md:grid-cols-2">
            <div className="relative aspect-square bg-champagne">
              <Image src={active.image_url} alt={active.title} fill sizes="(min-width: 768px) 28rem, 92vw" className="object-cover" />
            </div>
            <div className="flex flex-col gap-4 p-6 md:p-8">
              <div className="flex items-start justify-between gap-4">
                <div>
                  <p className="text-xs uppercase tracking-widest text-gold">{active.category}</p>
                  <h2 id="gallery-dialog-title" className="mt-1 font-serif text-2xl text-forest">
                    {active.title}
                  </h2>
                </div>
                <button type="button" onClick={() => setActive(null)} className="rounded-full p-2 hover:bg-muted">
                  <X className="size-5" aria-hidden="true" />
                  <span className="sr-only">Close</span>
                </button>
              </div>
              {active.description && <p className="leading-relaxed text-muted-foreground">{active.description}</p>}
              {active.starting_price !== null && (
                <p className="text-sm text-ink">
                  From <span className="text-lg font-semibold text-primary">{formatPrice(active.starting_price, currency)}</span>
                </p>
              )}
              <Link
                href={`/book?design=${encodeURIComponent(active.title)}`}
                className="mt-auto inline-flex h-11 items-center justify-center rounded-full bg-primary text-sm font-semibold text-primary-foreground hover:bg-forest"
              >
                Book this design
              </Link>
            </div>
          </div>
        )}
      </dialog>
    </div>
  )
}
