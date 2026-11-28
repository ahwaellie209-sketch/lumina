import { moderateTestimonialAction } from '@/app/actions/admin'
import { ConfirmButton } from '@/components/admin/action-form'
import { AdminPageHeader } from '@/components/admin/status-badge'
import { requireAdmin } from '@/lib/auth'
import { readDb } from '@/lib/db/store'
import { formatSubmitted } from '@/lib/admin/dates'

export default async function TestimonialsAdminPage() {
  await requireAdmin()
  const { items, tz } = await readDb((db) => ({
    tz: db.business_settings.timezone,
    items: [...db.testimonials].sort((a, b) => Number(a.is_approved) - Number(b.is_approved) || b.created_at.localeCompare(a.created_at)),
  }))

  return (
    <>
      <AdminPageHeader title="Testimonials" description="Customer reviews appear on the website only after you approve them." />
      {items.length === 0 && <p className="text-sm text-muted-foreground">No testimonials yet.</p>}
      <ul className="grid gap-4 md:grid-cols-2">
        {items.map((t) => (
          <li key={t.id} className="flex flex-col gap-3 rounded-xl border border-border bg-card p-5">
            <div className="flex items-center justify-between gap-3">
              <span className="font-medium">{t.name}</span>
              <span className={t.is_approved ? 'text-xs text-emerald-700' : 'text-xs font-medium text-amber-700'}>
                {t.is_approved ? 'Published' : 'Awaiting approval'}
              </span>
            </div>
            <p className="text-sm leading-relaxed text-muted-foreground">{t.message}</p>
            <div className="mt-auto flex items-center justify-between gap-3">
              <span className="text-xs text-muted-foreground">{formatSubmitted(t.created_at, tz)}</span>
              <div className="flex gap-1">
                <ConfirmButton
                  action={moderateTestimonialAction}
                  fields={{ id: t.id, op: t.is_approved ? 'unapprove' : 'approve' }}
                  label={t.is_approved ? 'Unpublish' : 'Approve'}
                  className={t.is_approved ? '' : 'text-primary'}
                />
                <ConfirmButton
                  action={moderateTestimonialAction}
                  fields={{ id: t.id, op: 'delete' }}
                  label="Delete"
                  confirmText="Delete this testimonial?"
                  className="text-destructive"
                />
              </div>
            </div>
          </li>
        ))}
      </ul>
    </>
  )
}
