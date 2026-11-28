import Link from 'next/link'
import { notFound } from 'next/navigation'
import { ArrowLeft, MessageCircle } from 'lucide-react'
import { decideBookingAction, saveBookingNotesAction } from '@/app/actions/admin'
import { ActionForm } from '@/components/admin/action-form'
import { AdminPageHeader, Panel, StatusBadge } from '@/components/admin/status-badge'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import { requireAdmin } from '@/lib/auth'
import { readDb } from '@/lib/db/store'
import { formatSlot, formatSubmitted, zonedDate, zonedTime } from '@/lib/admin/dates'
import { formatDateLong, formatDuration, formatPrice, formatTime12, whatsappLink } from '@/lib/utils/format'

export default async function BookingDetailPage({ params }: { params: Promise<{ id: string }> }) {
  await requireAdmin()
  const { id } = await params
  const data = await readDb((db) => {
    const booking = db.bookings.find((b) => b.id === id)
    if (!booking) return null
    return {
      booking,
      service: db.services.find((s) => s.id === booking.service_id) ?? null,
      notifications: db.notifications.filter((n) => n.booking_id === booking.id),
      settings: db.business_settings,
    }
  })
  if (!data) notFound()
  const { booking: b, service, notifications, settings } = data
  const tz = settings.timezone
  const open = b.status === 'pending' || b.status === 'rescheduled'
  const active = b.status !== 'declined' && b.status !== 'cancelled'
  const defaultDate = b.confirmed_start ? zonedDate(b.confirmed_start, tz) : b.preferred_date
  const defaultTime = b.confirmed_start ? zonedTime(b.confirmed_start, tz) : b.preferred_time

  const details: [string, React.ReactNode][] = [
    ['Reference', <span key="r" className="font-mono">{b.booking_reference}</span>],
    ['Phone', b.customer_phone],
    ['Email', b.customer_email ?? '—'],
    ['Service', service ? `${service.name} · ${formatPrice(service.price, settings.currency)} · ${formatDuration(service.duration_minutes)}` : 'Removed service'],
    ['Requested', `${formatDateLong(b.preferred_date)}, ${formatTime12(b.preferred_time)}`],
    ['Confirmed slot', b.confirmed_start ? `${formatSlot(b.confirmed_start, tz)} – ${zonedTime(b.confirmed_end!, tz)}` : '—'],
    ['Design preference', b.design_preference ?? '—'],
    ['Special requests', b.special_requests ?? '—'],
    ['Submitted', formatSubmitted(b.created_at, tz)],
  ]

  return (
    <>
      <Link href="/admin/bookings" className="flex w-fit items-center gap-2 text-sm text-muted-foreground hover:text-primary">
        <ArrowLeft className="size-4" aria-hidden="true" /> All bookings
      </Link>
      <AdminPageHeader title={b.customer_name}>
        <div className="flex items-center gap-3">
          <StatusBadge status={b.status} />
          <a
            href={whatsappLink(b.customer_phone, `Hello ${b.customer_name}, this is ${settings.business_name} regarding booking ${b.booking_reference}.`)}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex h-9 items-center gap-2 rounded-full border border-primary px-4 text-sm font-medium text-primary hover:bg-primary hover:text-primary-foreground"
          >
            <MessageCircle className="size-4" aria-hidden="true" /> WhatsApp customer
          </a>
        </div>
      </AdminPageHeader>

      <div className="grid gap-6 lg:grid-cols-3">
        <div className="flex flex-col gap-6 lg:col-span-2">
          <Panel title="Request details">
            <dl className="grid gap-x-6 gap-y-3 sm:grid-cols-[10rem_1fr]">
              {details.map(([k, v]) => (
                <div key={k} className="contents">
                  <dt className="text-sm text-muted-foreground">{k}</dt>
                  <dd className="whitespace-pre-line text-sm">{v}</dd>
                </div>
              ))}
            </dl>
            {b.reference_image_url && (
              <div className="flex flex-col gap-2">
                <span className="text-sm text-muted-foreground">Reference image</span>
                <a href={b.reference_image_url} target="_blank" rel="noopener noreferrer" className="w-fit">
                  {/* Private upload served via an authenticated route, so it bypasses the image optimizer. */}
                  <img src={b.reference_image_url} alt={`Reference design from ${b.customer_name}`} className="max-h-72 rounded-lg border border-border object-contain" />
                </a>
              </div>
            )}
          </Panel>

          <Panel title="Internal notes">
            <ActionForm action={saveBookingNotesAction} submitLabel="Save notes" variant="outline">
              <input type="hidden" name="id" value={b.id} />
              <Label htmlFor="admin_notes" className="sr-only">
                Internal notes
              </Label>
              <Textarea id="admin_notes" name="admin_notes" rows={4} defaultValue={b.admin_notes ?? ''} placeholder="Only visible to admins" />
            </ActionForm>
          </Panel>

          <Panel title="Notification history">
            {notifications.length ? (
              <ul className="flex flex-col divide-y divide-border">
                {notifications.map((n) => (
                  <li key={n.id} className="flex flex-col gap-1 py-3 text-sm">
                    <div className="flex items-center justify-between gap-3">
                      <span className="font-medium capitalize">{n.notification_type.replace('_', ' ')}</span>
                      <span className="text-xs text-muted-foreground">{`${n.status.replace('_', '-')} · ${formatSubmitted(n.created_at, tz)}`}</span>
                    </div>
                    <p className="text-muted-foreground">{n.message}</p>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="text-sm text-muted-foreground">No notifications yet.</p>
            )}
          </Panel>
        </div>

        <div className="flex flex-col gap-6">
          {open && (
            <Panel title="Approve">
              <p className="text-sm text-muted-foreground">
                {b.status === 'rescheduled' ? 'Confirm the proposed slot once the customer agrees.' : 'Confirm the requested time. Overlapping bookings are blocked automatically.'}
              </p>
              <ActionForm action={decideBookingAction} submitLabel="Approve booking" pendingLabel="Approving..." buttonClassName="w-full">
                <input type="hidden" name="id" value={b.id} />
                <input type="hidden" name="decision" value="approve" />
              </ActionForm>
            </Panel>
          )}

          {active && (
            <Panel title={b.status === 'approved' ? 'Change time' : 'Propose a new time'}>
              <ActionForm action={decideBookingAction} submitLabel="Reschedule" variant="outline" buttonClassName="w-full">
                <input type="hidden" name="id" value={b.id} />
                <input type="hidden" name="decision" value="reschedule" />
                <div className="grid grid-cols-2 gap-3">
                  <div className="flex flex-col gap-2">
                    <Label htmlFor="r-date">Date</Label>
                    <Input id="r-date" name="date" type="date" defaultValue={defaultDate} required />
                  </div>
                  <div className="flex flex-col gap-2">
                    <Label htmlFor="r-time">Time</Label>
                    <Input id="r-time" name="time" type="time" step={300} defaultValue={defaultTime} required />
                  </div>
                </div>
                <label className="flex items-center gap-2 text-sm">
                  <input type="checkbox" name="ignore_hours" className="size-4 accent-primary" />
                  Allow outside working hours
                </label>
              </ActionForm>
            </Panel>
          )}

          {active && (
            <Panel title={open ? 'Decline' : 'Cancel'}>
              <ActionForm
                action={decideBookingAction}
                submitLabel={open ? 'Decline request' : 'Cancel appointment'}
                variant="destructive"
                buttonClassName="w-full"
              >
                <input type="hidden" name="id" value={b.id} />
                <input type="hidden" name="decision" value={open ? 'decline' : 'cancel'} />
              </ActionForm>
            </Panel>
          )}

          {!active && <Panel title="Closed"><p className="text-sm text-muted-foreground">This booking is {b.status} and no further actions are available.</p></Panel>}
        </div>
      </div>
    </>
  )
}
