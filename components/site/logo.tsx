import Link from 'next/link'
import { cn } from '@/lib/utils'

export function Logo({ className }: { className?: string }) {
  return (
    <Link href="/" className={cn('group flex flex-col leading-none', className)} aria-label="Ahwa,zZ Henna Studio home">
      <span className="font-serif text-xl tracking-wide text-champagne md:text-2xl">
        Ahwa<span className="text-gold">,</span>zZ
      </span>
      <span className="mt-1 text-[0.6rem] uppercase tracking-[0.35em] text-gold">Henna Studio</span>
    </Link>
  )
}
