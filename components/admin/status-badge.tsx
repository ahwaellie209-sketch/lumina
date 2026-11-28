import type { BookingStatus } from '@/types/database.types'
import { cn } from '@/lib/utils'

const STYLES: Record<BookingStatus, string> = {
  pending: 'bg-amber-100 text-amber-900 border-amber-300',
  approved: 'bg-emerald-100 text-emerald-900 border-emerald-300',
  rescheduled: 'bg-sky-100 text-sky-900 border-sky-300',
  declined: 'bg-rose-100 text-rose-900 border-rose-300',
  cancelled: 'bg-zinc-100 text-zinc-700 border-zinc-300',
}

export function StatusBadge({ status }: { status: BookingStatus }) {
  return (
    <span className={cn('inline-flex items-center rounded-full border px-2.5 py-0.5 text-xs font-medium capitalize', STYLES[status])}>
      {status}
    </span>
  )
}

export function AdminPageHeader({ title, description, children }: { title: string; description?: string; children?: React.ReactNode }) {
  return (
    <div className="flex flex-wrap items-end justify-between gap-4 border-b border-border pb-6">
      <div className="flex flex-col gap-1">
        <h1 className="font-serif text-3xl text-forest">{title}</h1>
        {description && <p className="text-sm text-muted-foreground">{description}</p>}
      </div>
      {children}
    </div>
  )
}

export function Panel({ title, children, className }: { title?: string; children: React.ReactNode; className?: string }) {
  return (
    <section className={cn('flex flex-col gap-4 rounded-xl border border-border bg-card p-5 md:p-6', className)}>
      {title && <h2 className="font-serif text-xl text-forest">{title}</h2>}
      {children}
    </section>
  )
}
