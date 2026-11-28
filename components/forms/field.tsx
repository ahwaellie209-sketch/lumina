'use client'

import { useActionState, useTransition } from 'react'
import { useFormStatus } from 'react-dom'
import { Loader2 } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Label } from '@/components/ui/label'
import { cn } from '@/lib/utils'

export function Field({
  id,
  label,
  error,
  hint,
  required,
  children,
  className,
}: {
  id: string
  label: string
  error?: string
  hint?: string
  required?: boolean
  children: React.ReactNode
  className?: string
}) {
  return (
    <div className={cn('flex flex-col gap-2', className)}>
      <Label htmlFor={id} className="text-sm font-medium text-ink">
        {label}
        {required && (
          <span className="text-destructive" aria-hidden="true">
            {' *'}
          </span>
        )}
      </Label>
      {children}
      {hint && !error && (
        <p id={`${id}-hint`} className="text-xs text-muted-foreground">
          {hint}
        </p>
      )}
      {error && (
        <p id={`${id}-error`} role="alert" className="text-xs font-medium text-destructive">
          {error}
        </p>
      )}
    </div>
  )
}

export const nativeSelectClass =
  'h-10 w-full rounded-lg border border-input bg-background px-3 text-sm text-ink outline-none focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50 aria-invalid:border-destructive disabled:opacity-50'

export type ActionState = { status: 'idle' | 'success' | 'error'; message?: string; errors?: Record<string, string>; reference?: string }

/**
 * Submits via a transition instead of the form `action` prop, so React does not reset
 * the form's uncontrolled fields when the server returns validation errors.
 */
export function useActionForm<S extends ActionState>(action: (prev: S, data: FormData) => Promise<S>) {
  const [state, dispatch, pending] = useActionState(
    action as unknown as (prev: Awaited<S>, data: FormData) => Promise<Awaited<S>>,
    { status: 'idle' } as Awaited<S>,
  )
  const [, startTransition] = useTransition()
  const onSubmit = (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    const data = new FormData(event.currentTarget)
    startTransition(() => dispatch(data))
  }
  return { state, pending, onSubmit }
}

export function SubmitButton({
  children,
  pendingLabel,
  className,
  variant,
  pending: pendingOverride,
}: {
  children: React.ReactNode
  pendingLabel?: string
  className?: string
  variant?: 'default' | 'outline' | 'secondary' | 'destructive' | 'ghost'
  pending?: boolean
}) {
  const status = useFormStatus()
  const pending = pendingOverride ?? status.pending
  return (
    <Button type="submit" disabled={pending} variant={variant} className={className} aria-busy={pending}>
      {pending && <Loader2 className="size-4 animate-spin" aria-hidden="true" />}
      {pending ? (pendingLabel ?? 'Saving...') : children}
    </Button>
  )
}

export function FormMessage({ state }: { state: { status: string; message?: string } }) {
  if (!state.message || state.status === 'idle') return null
  return (
    <p
      role={state.status === 'error' ? 'alert' : 'status'}
      className={cn(
        'rounded-lg border px-3 py-2 text-sm',
        state.status === 'error'
          ? 'border-destructive/30 bg-destructive/5 text-destructive'
          : 'border-primary/20 bg-primary/5 text-primary',
      )}
    >
      {state.message}
    </p>
  )
}

/** Hidden honeypot field: real visitors never see or fill it. */
export function Honeypot() {
  return (
    <div className="sr-only" aria-hidden="true">
      <label htmlFor="website">Leave this field empty</label>
      <input id="website" name="website" type="text" tabIndex={-1} autoComplete="off" />
    </div>
  )
}
