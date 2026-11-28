'use client'

import { loginAction, setupAdminAction } from '@/app/actions/auth'
import type { FormState } from '@/app/actions/public'
import { Field, FormMessage, SubmitButton, useActionForm } from '@/components/forms/field'
import { Input } from '@/components/ui/input'

export function LoginForm({ setup }: { setup: boolean }) {
  const { state, pending, onSubmit } = useActionForm<FormState>(setup ? setupAdminAction : loginAction)
  const e = state.errors ?? {}
  return (
    <form onSubmit={onSubmit} className="flex flex-col gap-4" noValidate>
      {setup && (
        <Field id="a-name" label="Full name" error={e.full_name} required>
          <Input id="a-name" name="full_name" autoComplete="name" className="h-10" aria-invalid={!!e.full_name} />
        </Field>
      )}
      <Field id="a-email" label="Email" error={e.email} required>
        <Input id="a-email" name="email" type="email" autoComplete="email" className="h-10" aria-invalid={!!e.email} />
      </Field>
      <Field id="a-password" label="Password" error={e.password} hint={setup ? 'At least 10 characters.' : undefined} required>
        <Input
          id="a-password"
          name="password"
          type="password"
          autoComplete={setup ? 'new-password' : 'current-password'}
          className="h-10"
          aria-invalid={!!e.password}
        />
      </Field>
      <FormMessage state={state} />
      <SubmitButton pending={pending} pendingLabel={setup ? 'Creating...' : 'Signing in...'} className="h-11 rounded-full">
        {setup ? 'Create account' : 'Sign in'}
      </SubmitButton>
    </form>
  )
}
