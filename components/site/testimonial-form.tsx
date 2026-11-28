'use client'

import { submitTestimonialAction, type FormState } from '@/app/actions/public'
import { Field, FormMessage, Honeypot, SubmitButton, useActionForm } from '@/components/forms/field'
import { Input } from '@/components/ui/input'
import { Textarea } from '@/components/ui/textarea'

export function TestimonialForm() {
  const { state, pending, onSubmit } = useActionForm<FormState>(submitTestimonialAction)

  if (state.status === 'success') {
    return <FormMessage state={state} />
  }

  return (
    <details className="mx-auto w-full max-w-xl rounded-xl border border-border bg-card p-5">
      <summary className="cursor-pointer text-center text-sm font-semibold text-primary">Share your experience</summary>
      <form onSubmit={onSubmit} className="mt-5 flex flex-col gap-4" noValidate>
        <Honeypot />
        <Field id="t-name" label="Your name" error={state.errors?.name} required>
          <Input id="t-name" name="name" autoComplete="name" required aria-invalid={!!state.errors?.name} />
        </Field>
        <Field id="t-message" label="Your review" error={state.errors?.message} required>
          <Textarea id="t-message" name="message" rows={4} required aria-invalid={!!state.errors?.message} />
        </Field>
        <FormMessage state={state} />
        <SubmitButton pending={pending} pendingLabel="Sending..." className="h-10 rounded-full">
          Submit review
        </SubmitButton>
      </form>
    </details>
  )
}
