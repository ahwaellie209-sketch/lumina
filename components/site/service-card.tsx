import Image from 'next/image'
import Link from 'next/link'
import { Clock } from 'lucide-react'
import type { PublicService } from '@/lib/db/queries'
import { formatDuration, formatPrice } from '@/lib/utils/format'

export function ServiceCard({ service }: { service: PublicService }) {
  return (
    <article className="group flex flex-col overflow-hidden rounded-xl border border-border bg-card transition-shadow hover:shadow-lg">
      <div className="relative aspect-[4/3] overflow-hidden bg-champagne">
        {service.image_url && (
          <Image
            src={service.image_url}
            alt={`${service.name} design example`}
            fill
            sizes="(min-width: 1024px) 33vw, (min-width: 640px) 50vw, 100vw"
            className="object-cover transition-transform duration-500 group-hover:scale-105"
          />
        )}
        {service.is_popular && (
          <span className="absolute left-3 top-3 rounded-full bg-gold px-3 py-1 text-xs font-semibold text-forest">Popular</span>
        )}
      </div>
      <div className="flex flex-1 flex-col gap-3 p-5">
        <h3 className="font-serif text-xl text-forest">{service.name}</h3>
        <p className="flex-1 text-sm leading-relaxed text-muted-foreground">{service.description}</p>
        <div className="flex items-center justify-between border-t border-border pt-3">
          <span className="text-lg font-semibold text-primary">
            <span className="sr-only">Price: </span>
            {formatPrice(service.price, service.currency)}
          </span>
          <span className="flex items-center gap-1 text-xs text-muted-foreground">
            <Clock className="size-3.5" aria-hidden="true" />
            {formatDuration(service.duration_minutes)}
          </span>
        </div>
        <Link
          href={`/book?service=${service.id}`}
          className="inline-flex h-10 items-center justify-center rounded-full bg-primary text-sm font-semibold text-primary-foreground transition-colors hover:bg-forest"
        >
          Book {service.name}
        </Link>
      </div>
    </article>
  )
}
