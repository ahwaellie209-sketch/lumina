import Link from 'next/link'
import { AdminPageHeader, StatusBadge } from '@/components/admin/status-badge'
import { Input } from '@/components/ui/input'
import { requireAdmin } from '@/lib/auth'
import { readDb } from '@/lib/db/store'
import { formatSlot } from '@/lib/admin/dates'
import { formatDateLong, formatTime12 } from '@/lib/utils/format'
import { BOOKING_STATUSES, type BookingStatus } from '@/types/database.types'
import { cn } from '@/lib/utils'

export default async function BookingsPage({ searchParams }: { searchParams: Promise<{ status?: string; q?: string }> }) {
  await requireAdmin()
  const { status, q } = await searchParams
  const filter = BOOKING_STATUSES.includes(status as BookingStatus) ? (status as BookingStatus) : null
  const query = q?.trim().toLowerCase().slice(0, 80) ?? ''

  const { rows, tz } = await readDb((db) => ({
    tz: db.business_settings.timezone,
    rows: db.bookings
      .filter((b) => !filter || b.status === filter)
      .filter(
        (b) =>
          !query ||
          b.customer_name.toLowerCase().includes(query) ||
          b.booking_reference.toLowerCase().includes(query) ||
          b.customer_phone.includes(query),
      )
      .map((b) => ({ ...b, service: db.services.find((s) => s.id === b.service_id)?.name ?? 'Removed service' })),
  }))

  const tabs: { label: string; value: BookingStatus | null }[] = [{ label: 'All', value: null }, ...BOOKING_STATUSES.map((s) => ({ label: s, value: s }))]

  return (
    <>
      <AdminPageHeader title="Bookings" description="Review, approve, reschedule or decline appointment requests." />
      <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
        <nav aria-label="Filter by status" className="flex flex-wrap gap-2">
          {tabs.map((t) => (
            <Link
              key={t.label}
              href={t.value ? `/admin/bookings?status=${t.value}` : '/admin/bookings'}
              aria-current={filter === t.value ? 'page' : undefined}
              className={cn(
                'rounded-full border px-3 py-1 text-sm capitalize',
                filter === t.value ? 'border-primary bg-primary text-primary-foreground' : 'border-border hover:border-gold',
              )}
            >
              {t.label}
            </Link>
          ))}
        </nav>
        <form className="flex gap-2" role="search">
          {filter && <input type="hidden" name="status" value={filter} />}
          <label htmlFor="q" className="sr-only">
            Search bookings
          </label>
          <Input id="q" name="q" defaultValue={q} placeholder="Name, phone or reference" className="h-9 w-64" />
        </form>
      </div>

      <div className="overflow-x-auto rounded-xl border border-border bg-card">
        <table className="w-full min-w-[720px] text-sm">
          <thead className="bg-muted/50 text-left text-xs uppercase tracking-wider text-muted-foreground">
            <tr>
              <th scope="col" className="px-4 py-3 font-medium">Customer</th>
              <th scope="col" className="px-4 py-3 font-medium">Service</th>
              <th scope="col" className="px-4 py-3 font-medium">Requested / confirmed time</th>
              <th scope="col" className="px-4 py-3 font-medium">Status</th>
              <th scope="col" className="px-4 py-3 font-medium">
                <span className="sr-only">Actions</span>
              </th>
            </tr>
          </thead>
          <tbody className="divide-y divide-border">
            {rows.map((b) => (
              <tr key={b.id} className="hover:bg-muted/30">
                <td className="px-4 py-3">
                  <div className="font-medium">{b.customer_name}</div>
                  <div className="font-mono text-xs text-muted-foreground">{b.booking_reference}</div>
                </td>
                <td className="px-4 py-3">{b.service}</td>
                <td className="px-4 py-3">
                  {b.confirmed_start ? formatSlot(b.confirmed_start, tz) : `${formatDateLong(b.preferred_date)}, ${formatTime12(b.preferred_time)}`}
                </td>
                <td className="px-4 py-3">
                  <StatusBadge status={b.status} />
                </td>
                <td className="px-4 py-3 text-right">
                  <Link href={`/admin/bookings/${b.id}`} className="font-medium text-primary hover:underline">
                    Review
                  </Link>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
        {rows.length === 0 && <p className="p-8 text-center text-sm text-muted-foreground">No bookings match this view.</p>}
      </div>
    </>
  )
}
