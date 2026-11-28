import { deleteServiceAction, saveServiceAction } from '@/app/actions/admin'
import { ActionForm, ConfirmButton } from '@/components/admin/action-form'
import { AdminPageHeader, Panel } from '@/components/admin/status-badge'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import { requireAdmin } from '@/lib/auth'
import { readDb } from '@/lib/db/store'
import { formatDuration, formatPrice } from '@/lib/utils/format'
import type { Service } from '@/types/database.types'

function ServiceFields({ service, currency }: { service?: Service; currency: string }) {
  const p = service?.id ?? 'new'
  return (
    <>
      {service && <input type="hidden" name="id" value={service.id} />}
      <div className="grid gap-4 sm:grid-cols-2">
        <div className="flex flex-col gap-2 sm:col-span-2">
          <Label htmlFor={`${p}-name`}>Name</Label>
          <Input id={`${p}-name`} name="name" defaultValue={service?.name} required />
        </div>
        <div className="flex flex-col gap-2 sm:col-span-2">
          <Label htmlFor={`${p}-desc`}>Description</Label>
          <Textarea id={`${p}-desc`} name="description" rows={3} defaultValue={service?.description} required />
        </div>
        <div className="flex flex-col gap-2">
          <Label htmlFor={`${p}-price`}>{`Price (${currency})`}</Label>
          <Input id={`${p}-price`} name="price" type="number" min={0} step="any" defaultValue={service?.price} required />
        </div>
        <div className="flex flex-col gap-2">
          <Label htmlFor={`${p}-dur`}>Duration (minutes)</Label>
          <Input id={`${p}-dur`} name="duration_minutes" type="number" min={15} step={15} defaultValue={service?.duration_minutes ?? 60} required />
        </div>
        <div className="flex flex-col gap-2 sm:col-span-2">
          <Label htmlFor={`${p}-img`}>{service?.image_url ? 'Replace image (optional)' : 'Image (optional)'}</Label>
          <Input id={`${p}-img`} name="image" type="file" accept="image/jpeg,image/png,image/webp" />
        </div>
      </div>
      <div className="flex flex-wrap gap-6 text-sm">
        <label className="flex items-center gap-2">
          <input type="checkbox" name="is_active" defaultChecked={service?.is_active ?? true} className="size-4 accent-primary" />
          Bookable (visible on website)
        </label>
        <label className="flex items-center gap-2">
          <input type="checkbox" name="is_popular" defaultChecked={service?.is_popular ?? false} className="size-4 accent-primary" />
          Mark as popular
        </label>
      </div>
    </>
  )
}

export default async function ServicesAdminPage() {
  await requireAdmin()
  const { services, currency } = await readDb((db) => ({ services: db.services, currency: db.business_settings.currency }))

  return (
    <>
      <AdminPageHeader title="Services" description="Prices and durations shown on the website and used for availability." />
      <Panel title="Add a service">
        <ActionForm action={saveServiceAction} submitLabel="Create service" resetOnSuccess>
          <ServiceFields currency={currency} />
        </ActionForm>
      </Panel>

      <ul className="flex flex-col gap-4">
        {services.map((s) => (
          <li key={s.id}>
            <details className="group rounded-xl border border-border bg-card">
              <summary className="flex cursor-pointer list-none items-center justify-between gap-4 p-5">
                <span className="flex flex-col">
                  <span className="font-medium">
                    {s.name}
                    {!s.is_active && <span className="ml-2 text-xs text-muted-foreground">(hidden)</span>}
                    {s.is_popular && <span className="ml-2 rounded-full bg-gold/20 px-2 py-0.5 text-xs text-forest">Popular</span>}
                  </span>
                  <span className="text-sm text-muted-foreground">{`${formatPrice(s.price, s.currency)} · ${formatDuration(s.duration_minutes)}`}</span>
                </span>
                <span className="text-sm text-primary group-open:hidden">Edit</span>
                <span className="hidden text-sm text-muted-foreground group-open:inline">Close</span>
              </summary>
              <div className="flex flex-col gap-4 border-t border-border p-5">
                <ActionForm action={saveServiceAction} submitLabel="Save changes">
                  <ServiceFields service={s} currency={currency} />
                </ActionForm>
                <ConfirmButton
                  action={deleteServiceAction}
                  fields={{ id: s.id }}
                  label="Delete service"
                  confirmText="Delete this service? Services with bookings are hidden instead of deleted."
                  className="text-destructive"
                />
              </div>
            </details>
          </li>
        ))}
      </ul>
    </>
  )
}
