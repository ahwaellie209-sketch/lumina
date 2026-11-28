'use client'

import { submitContactAction, type FormState } from '@/app/actions/public'
import { Field, FormMessage, Honeypot, SubmitButton, useActionForm } from '@/components/forms/field'
import { Input } from '@/components/ui/input'
import { Textarea } from '@/components/ui/textarea'

export function ContactForm() {
  const { state, pending, onSubmit } = useActionForm<FormState>(submitContactAction)
  if (state.status === 'success') return <FormMessage state={state} />
  const e = state.errors ?? {}

  return (
    <form onSubmit={onSubmit} className="flex flex-col gap-5" noValidate>
      <Honeypot />
      <div className="grid gap-5 sm:grid-cols-2">
        <Field id="c-name" label="Name" error={e.name} required>
          <Input id="c-name" name="name" autoComplete="name" required aria-invalid={!!e.name} className="h-10" />
        </Field>
        <Field id="c-phone" label="Phone" error={e.phone}>
          <Input id="c-phone" name="phone" type="tel" autoComplete="tel" className="h-10" />
        </Field>
      </div>
      <Field id="c-email" label="Email" error={e.email} required>
        <Input id="c-email" name="email" type="email" autoComplete="email" required aria-invalid={!!e.email} className="h-10" />
      </Field>
      <Field id="c-message" label="Message" error={e.message} required>
        <Textarea id="c-message" name="message" rows={5} required aria-invalid={!!e.message} />
      </Field>
      <FormMessage state={state} />
      <SubmitButton pending={pending} pendingLabel="Sending..." className="h-11 rounded-full">
        Send message
      </SubmitButton>
    </form>
  )
}
