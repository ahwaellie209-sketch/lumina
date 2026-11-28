import { markMessageReadAction } from '@/app/actions/admin'
import { ConfirmButton } from '@/components/admin/action-form'
import { AdminPageHeader } from '@/components/admin/status-badge'
import { requireAdmin } from '@/lib/auth'
import { readDb } from '@/lib/db/store'
import { formatSubmitted } from '@/lib/admin/dates'
import { cn } from '@/lib/utils'

export default async function MessagesPage() {
  await requireAdmin()
  const { items, tz } = await readDb((db) => ({
    tz: db.business_settings.timezone,
    items: [...db.contact_messages].sort((a, b) => b.created_at.localeCompare(a.created_at)),
  }))

  return (
    <>
      <AdminPageHeader title="Messages" description="Enquiries sent through the contact form." />
      {items.length === 0 && <p className="text-sm text-muted-foreground">No messages yet.</p>}
      <ul className="flex flex-col gap-4">
        {items.map((m) => (
          <li key={m.id} className={cn('flex flex-col gap-3 rounded-xl border bg-card p-5', m.is_read ? 'border-border' : 'border-gold')}>
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex flex-col">
                <span className="font-medium">
                  {m.name}
                  {!m.is_read && <span className="ml-2 rounded-full bg-gold px-2 py-0.5 text-xs text-forest">New</span>}
                </span>
                <span className="text-sm text-muted-foreground">
                  <a href={`mailto:${m.email}`} className="hover:text-primary hover:underline">
                    {m.email}
                  </a>
                  {m.phone && ` · ${m.phone}`}
                </span>
              </div>
              <span className="text-xs text-muted-foreground">{formatSubmitted(m.created_at, tz)}</span>
            </div>
            <p className="whitespace-pre-line text-sm leading-relaxed">{m.message}</p>
            {!m.is_read && <ConfirmButton action={markMessageReadAction} fields={{ id: m.id }} label="Mark as read" className="w-fit text-primary" />}
          </li>
        ))}
      </ul>
    </>
  )
}
