import type { Metadata } from 'next'
import Link from 'next/link'
import { redirect } from 'next/navigation'
import { LoginForm } from '@/components/admin/login-form'
import { hasAnyAdmin, isAdmin } from '@/lib/auth'

export const dynamic = 'force-dynamic'

export const metadata: Metadata = {
  title: 'Admin sign in',
  robots: { index: false, follow: false },
}

export default async function AdminLoginPage() {
  if (await isAdmin()) redirect('/admin/dashboard')
  const setup = !(await hasAnyAdmin())

  return (
    <main className="henna-pattern flex min-h-svh items-center justify-center bg-forest px-4 py-12">
      <div className="flex w-full max-w-md flex-col gap-6 rounded-2xl bg-card p-8 shadow-xl">
        <div className="flex flex-col gap-2 text-center">
          <p className="font-serif text-2xl text-primary">Ahwa,zZ Henna Studio</p>
          <h1 className="text-sm uppercase tracking-[0.3em] text-muted-foreground">
            {setup ? 'Create administrator' : 'Admin sign in'}
          </h1>
          {setup && (
            <p className="text-sm text-muted-foreground">
              No administrator exists yet. Create the owner account — this form is disabled once an admin exists.
            </p>
          )}
        </div>
        <LoginForm setup={setup} />
        <Link href="/" className="text-center text-sm text-muted-foreground hover:text-primary">
          Back to website
        </Link>
      </div>
    </main>
  )
}
