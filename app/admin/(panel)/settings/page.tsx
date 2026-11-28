import { saveSettingsAction } from '@/app/actions/admin'
import { ActionForm } from '@/components/admin/action-form'
import { AdminPageHeader, Panel } from '@/components/admin/status-badge'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import { requireAdmin } from '@/lib/auth'
import { readDb } from '@/lib/db/store'

type Key =
  | 'business_name' | 'tagline' | 'description' | 'about_story' | 'about_inspiration' | 'about_mission' | 'about_approach'
  | 'whatsapp_number' | 'instagram_url' | 'tiktok_url' | 'email' | 'location' | 'currency' | 'timezone'

const GROUPS: { title: string; fields: { key: Key; label: string; long?: boolean; hint?: string }[] }[] = [
  {
    title: 'Business',
    fields: [
      { key: 'business_name', label: 'Business name' },
      { key: 'tagline', label: 'Tagline' },
      { key: 'description', label: 'Short description', long: true },
      { key: 'location', label: 'Location' },
      { key: 'currency', label: 'Currency code', hint: 'e.g. SLE, USD, GBP' },
      { key: 'timezone', label: 'Timezone', hint: 'IANA name, e.g. Africa/Freetown' },
    ],
  },
  {
    title: 'Contact & social',
    fields: [
      { key: 'whatsapp_number', label: 'WhatsApp number', hint: 'Include country code, e.g. +232...' },
      { key: 'email', label: 'Email' },
      { key: 'instagram_url', label: 'Instagram URL' },
      { key: 'tiktok_url', label: 'TikTok URL' },
    ],
  },
  {
    title: 'About page',
    fields: [
      { key: 'about_story', label: 'Our story', long: true },
      { key: 'about_inspiration', label: 'Inspiration', long: true },
      { key: 'about_mission', label: 'Mission', long: true },
      { key: 'about_approach', label: 'Approach', long: true },
    ],
  },
]

export default async function SettingsPage() {
  await requireAdmin()
  const settings = await readDb((db) => db.business_settings)

  return (
    <>
      <AdminPageHeader title="Settings" description="Business details used across the website, booking flow and notifications." />
      <ActionForm action={saveSettingsAction} submitLabel="Save settings" className="gap-6">
        {GROUPS.map((g) => (
          <Panel key={g.title} title={g.title}>
            <div className="grid gap-4 md:grid-cols-2">
              {g.fields.map((f) => (
                <div key={f.key} className={f.long ? 'flex flex-col gap-2 md:col-span-2' : 'flex flex-col gap-2'}>
                  <Label htmlFor={f.key}>{f.label}</Label>
                  {f.long ? (
                    <Textarea id={f.key} name={f.key} rows={4} defaultValue={settings[f.key]} />
                  ) : (
                    <Input id={f.key} name={f.key} defaultValue={settings[f.key]} aria-describedby={f.hint ? `${f.key}-hint` : undefined} />
                  )}
                  {f.hint && (
                    <p id={`${f.key}-hint`} className="text-xs text-muted-foreground">
                      {f.hint}
                    </p>
                  )}
                </div>
              ))}
            </div>
          </Panel>
        ))}
      </ActionForm>
    </>
  )
}
