import { addBlockedDateAction, addBreakAction, deleteBlockedDateAction, deleteBreakAction, saveHoursAction } from '@/app/actions/admin'
import { ActionForm, ConfirmButton } from '@/components/admin/action-form'
import { AdminPageHeader, Panel } from '@/components/admin/status-badge'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { requireAdmin } from '@/lib/auth'
import { readDb } from '@/lib/db/store'
import { formatDateLong, formatTime12 } from '@/lib/utils/format'

const DAYS = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday']

export default async function AvailabilityPage() {
  await requireAdmin()
  const { hours, breaks, blocked, interval, timezone } = await readDb((db) => ({
    hours: [...db.business_hours].sort((a, b) => ((a.day_of_week + 6) % 7) - ((b.day_of_week + 6) % 7)),
    breaks: db.breaks,
    blocked: db.blocked_dates,
    interval: db.business_settings.slot_interval_minutes,
    timezone: db.business_settings.timezone,
  }))

  return (
    <>
      <AdminPageHeader title="Availability" description={`Customers can only request slots inside these hours (${timezone}).`} />

      <Panel title="Working hours">
        <ActionForm action={saveHoursAction} submitLabel="Save hours">
          <div className="flex flex-col divide-y divide-border">
            {hours.map((h) => (
              <fieldset key={h.day_of_week} className="grid grid-cols-[7rem_auto] items-center gap-3 py-3 sm:grid-cols-[9rem_6rem_1fr]">
                <legend className="sr-only">{DAYS[h.day_of_week]}</legend>
                <span className="text-sm font-medium" aria-hidden="true">
                  {DAYS[h.day_of_week]}
                </span>
                <label className="flex items-center gap-2 text-sm">
                  <input type="checkbox" name={`open_${h.day_of_week}`} defaultChecked={h.is_open} className="size-4 accent-primary" />
                  Open
                </label>
                <div className="col-span-2 flex items-center gap-2 sm:col-span-1">
                  <Label htmlFor={`o-${h.day_of_week}`} className="sr-only">{`${DAYS[h.day_of_week]} opening time`}</Label>
                  <Input id={`o-${h.day_of_week}`} type="time" name={`opening_${h.day_of_week}`} defaultValue={h.opening_time} className="w-32" />
                  <span className="text-sm text-muted-foreground">to</span>
                  <Label htmlFor={`c-${h.day_of_week}`} className="sr-only">{`${DAYS[h.day_of_week]} closing time`}</Label>
                  <Input id={`c-${h.day_of_week}`} type="time" name={`closing_${h.day_of_week}`} defaultValue={h.closing_time} className="w-32" />
                </div>
              </fieldset>
            ))}
          </div>
          <div className="flex max-w-xs flex-col gap-2">
            <Label htmlFor="interval">Slot interval (minutes)</Label>
            <Input id="interval" name="slot_interval_minutes" type="number" min={15} max={240} step={15} defaultValue={interval} />
          </div>
        </ActionForm>
      </Panel>

      <div className="grid gap-6 lg:grid-cols-2">
        <Panel title="Daily breaks">
          {breaks.length ? (
            <ul className="flex flex-col divide-y divide-border">
              {breaks.map((b) => (
                <li key={b.id} className="flex items-center justify-between py-2 text-sm">
                  <span>{`${b.label}: ${formatTime12(b.start_time)} – ${formatTime12(b.end_time)}`}</span>
                  <ConfirmButton action={deleteBreakAction} fields={{ id: b.id }} label="Remove" className="text-destructive" />
                </li>
              ))}
            </ul>
          ) : (
            <p className="text-sm text-muted-foreground">No breaks set.</p>
          )}
          <ActionForm action={addBreakAction} submitLabel="Add break" variant="outline" resetOnSuccess>
            <div className="grid gap-3 sm:grid-cols-3">
              <div className="flex flex-col gap-2">
                <Label htmlFor="b-label">Label</Label>
                <Input id="b-label" name="label" placeholder="Lunch" required />
              </div>
              <div className="flex flex-col gap-2">
                <Label htmlFor="b-start">Start</Label>
                <Input id="b-start" name="start_time" type="time" required />
              </div>
              <div className="flex flex-col gap-2">
                <Label htmlFor="b-end">End</Label>
                <Input id="b-end" name="end_time" type="time" required />
              </div>
            </div>
          </ActionForm>
        </Panel>

        <Panel title="Blocked dates">
          {blocked.length ? (
            <ul className="flex flex-col divide-y divide-border">
              {blocked.map((b) => (
                <li key={b.id} className="flex items-center justify-between gap-3 py-2 text-sm">
                  <span>
                    {formatDateLong(b.blocked_date)}
                    {b.reason && <span className="text-muted-foreground">{` — ${b.reason}`}</span>}
                  </span>
                  <ConfirmButton action={deleteBlockedDateAction} fields={{ id: b.id }} label="Unblock" className="text-destructive" />
                </li>
              ))}
            </ul>
          ) : (
            <p className="text-sm text-muted-foreground">No dates blocked.</p>
          )}
          <ActionForm action={addBlockedDateAction} submitLabel="Block date" variant="outline" resetOnSuccess>
            <div className="grid gap-3 sm:grid-cols-2">
              <div className="flex flex-col gap-2">
                <Label htmlFor="bd-date">Date</Label>
                <Input id="bd-date" name="blocked_date" type="date" required />
              </div>
              <div className="flex flex-col gap-2">
                <Label htmlFor="bd-reason">Reason (optional)</Label>
                <Input id="bd-reason" name="reason" placeholder="Holiday" />
              </div>
            </div>
          </ActionForm>
        </Panel>
      </div>
    </>
  )
}
