import { cn } from '@/lib/utils'

export function SectionHeading({
  eyebrow,
  title,
  description,
  align = 'center',
  tone = 'light',
  as: Tag = 'h2',
}: {
  eyebrow?: string
  title: string
  description?: string
  align?: 'center' | 'left'
  tone?: 'light' | 'dark'
  as?: 'h1' | 'h2'
}) {
  return (
    <div className={cn('flex flex-col gap-3', align === 'center' ? 'items-center text-center' : 'items-start text-left')}>
      {eyebrow && (
        <p className="flex items-center gap-3 text-xs font-semibold uppercase tracking-[0.3em] text-gold">
          <span className="h-px w-8 bg-gold" aria-hidden="true" />
          {eyebrow}
          <span className="h-px w-8 bg-gold" aria-hidden="true" />
        </p>
      )}
      <Tag
        className={cn(
          'text-balance font-serif text-3xl leading-tight md:text-5xl',
          tone === 'dark' ? 'text-champagne' : 'text-forest',
        )}
      >
        {title}
      </Tag>
      {description && (
        <p className={cn('max-w-2xl text-pretty leading-relaxed', tone === 'dark' ? 'text-champagne/80' : 'text-muted-foreground')}>
          {description}
        </p>
      )}
    </div>
  )
}

export function PageHero({ eyebrow, title, description }: { eyebrow: string; title: string; description?: string }) {
  return (
    <section className="henna-pattern relative overflow-hidden bg-forest px-4 py-16 md:py-24">
      <div className="mx-auto max-w-4xl">
        <SectionHeading as="h1" eyebrow={eyebrow} title={title} description={description} tone="dark" />
      </div>
    </section>
  )
}
