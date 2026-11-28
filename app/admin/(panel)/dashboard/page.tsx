import Link from 'next/link'
import { AdminPageHeader, Panel, StatusBadge } from '@/components/admin/status-badge'
import { requireAdmin } from '@/lib/auth'
import { readDb } from '@/lib/db/store'
import { nowInZone } from '@/lib/booking/time'
import { formatSlot, formatSubmitted, zonedDate } from '@/lib/admin/dates'
import { formatDateLong, formatTime12 } from '@/lib/utils/format'

export default async function DashboardPage() {
  await requireAdmin()
  const data = await readDb((db) => {
    const tz = db.business_settings.timezone
    const today = nowInZone(tz).date
    const serviceName = (id: string) => db.services.find((s) => s.id === id)?.name ?? 'Removed service'
    const confirmed = db.bookings.filter((b) => b.status === 'approved' && b.confirmed_start)
    const upcoming = confirmed
      .filter((b) => zonedDate(b.confirmed_start!, tz) >= today)
      .sort((a, b) => a.confirmed_start!.localeCompare(b.confirmed_start!))
    return {
      tz,
      stats: [
        { label: 'Pending requests', value: db.bookings.filter((b) => b.status === 'pending').length, href: '/admin/bookings?status=pending' },
        { label: "Today's appointments", value: upcoming.filter((b) => zonedDate(b.confirmed_start!, tz) === today).length, href: '/admin/bookings?status=approved' },
        { label: 'Upcoming confirmed', value: upcoming.length, href: '/admin/bookings?status=approved' },
        { label: 'Unread messages', value: db.contact_messages.filter((m) => !m.is_read).length, href: '/admin/messages' },
      ],
      pending: db.bookings
        .filter((b) => b.status === 'pending')
        .slice(0, 6)
        .map((b) => ({ ...b, service: serviceName(b.service_id) })),
      upcoming: upcoming.slice(0, 6).map((b) => ({ ...b, service: serviceName(b.service_id) })),
      queued: db.notifications.filter((n) => n.status === 'queued').length,
    }
  })

  return (
    <>
      <AdminPageHeader title="Dashboard" description="An overview of your studio's bookings and activity." />

      <ul className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        {data.stats.map((s) => (
          <li key={s.label}>
            <Link href={s.href} className="flex flex-col gap-1 rounded-xl border border-border bg-card p-5 transition-colors hover:border-gold">
              <span className="font-serif text-4xl text-forest">{s.value}</span>
              <span className="text-sm text-muted-foreground">{s.label}</span>
            </Link>
          </li>
        ))}
      </ul>

      {data.queued > 0 && (
        <p className="rounded-lg border border-gold/50 bg-champagne px-4 py-3 text-sm text-ink">
          {`${data.queued} customer notification${data.queued === 1 ? ' is' : 's are'} queued. No email/WhatsApp provider is configured, so please contact customers directly.`}
        </p>
      )}

      <div className="grid gap-6 lg:grid-cols-2">
        <Panel title="Awaiting review">
          {data.pending.length ? (
            <ul className="flex flex-col divide-y divide-border">
              {data.pending.map((b) => (
                <li key={b.id}>
                  <Link href={`/admin/bookings/${b.id}`} className="flex items-center justify-between gap-3 py-3 hover:text-primary">
                    <span className="flex flex-col">
                      <span className="font-medium">{b.customer_name}</span>
                      <span className="text-xs text-muted-foreground">
                        {`${b.service} · ${formatDateLong(b.preferred_date)}, ${formatTime12(b.preferred_time)}`}
                      </span>
                    </span>
                    <span className="text-xs text-muted-foreground">{formatSubmitted(b.created_at, data.tz)}</span>
                  </Link>
                </li>
              ))}
            </ul>
          ) : (
            <p className="text-sm text-muted-foreground">No pending requests. You are all caught up.</p>
          )}
        </Panel>
        <Panel title="Upcoming appointments">
          {data.upcoming.length ? (
            <ul className="flex flex-col divide-y divide-border">
              {data.upcoming.map((b) => (
                <li key={b.id}>
                  <Link href={`/admin/bookings/${b.id}`} className="flex items-center justify-between gap-3 py-3 hover:text-primary">
                    <span className="flex flex-col">
                      <span className="font-medium">{b.customer_name}</span>
                      <span className="text-xs text-muted-foreground">{`${b.service} · ${formatSlot(b.confirmed_start!, data.tz)}`}</span>
                    </span>
                    <StatusBadge status={b.status} />
                  </Link>
                </li>
              ))}
            </ul>
          ) : (
            <p className="text-sm text-muted-foreground">No confirmed appointments coming up.</p>
          )}
        </Panel>
      </div>
    </>
  )
}
