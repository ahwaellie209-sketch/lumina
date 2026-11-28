import type { Metadata } from 'next'
import { AdminNav } from '@/components/admin/admin-nav'
import { logoutAction } from '@/app/actions/auth'
import { requireAdmin } from '@/lib/auth'
import { readDb } from '@/lib/db/store'

export const dynamic = 'force-dynamic'

export const metadata: Metadata = {
  title: 'Admin',
  robots: { index: false, follow: false },
}

export default async function AdminPanelLayout({ children }: { children: React.ReactNode }) {
  const user = await requireAdmin()
  const counts = await readDb((db) => ({
    pending: db.bookings.filter((b) => b.status === 'pending').length,
    testimonials: db.testimonials.filter((t) => !t.is_approved).length,
    messages: db.contact_messages.filter((m) => !m.is_read).length,
  }))

  return (
    <div className="flex min-h-svh flex-col bg-background md:flex-row">
      <AdminNav counts={counts} userName={user.full_name} />
      <main className="flex-1 px-4 py-6 md:px-10 md:py-10">
        <div className="mx-auto flex max-w-6xl flex-col gap-8">{children}</div>
        <form action={logoutAction} className="mt-10 md:hidden">
          <button type="submit" className="text-sm text-muted-foreground underline">
            Sign out
          </button>
        </form>
      </main>
    </div>
  )
}
