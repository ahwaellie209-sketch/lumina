'use client'

import { useEffect, useRef } from 'react'
import { FormMessage, SubmitButton, useActionForm, type ActionState } from '@/components/forms/field'
import { cn } from '@/lib/utils'

/** Admin form wrapper: shows server messages and field errors without resetting typed input on failure. */
export function ActionForm({
  action,
  children,
  submitLabel,
  pendingLabel,
  variant,
  className,
  buttonClassName,
  resetOnSuccess,
}: {
  action: (prev: ActionState, data: FormData) => Promise<ActionState>
  children?: React.ReactNode
  submitLabel: string
  pendingLabel?: string
  variant?: 'default' | 'outline' | 'secondary' | 'destructive' | 'ghost'
  className?: string
  buttonClassName?: string
  resetOnSuccess?: boolean
}) {
  const { state, pending, onSubmit } = useActionForm<ActionState>(action)
  const ref = useRef<HTMLFormElement>(null)

  useEffect(() => {
    if (state.status === 'success' && resetOnSuccess) ref.current?.reset()
  }, [state, resetOnSuccess])

  const errors = Object.values(state.errors ?? {})

  return (
    <form ref={ref} onSubmit={onSubmit} className={cn('flex flex-col gap-4', className)} noValidate>
      {children}
      {errors.length > 0 && (
        <ul role="alert" className="list-inside list-disc text-xs text-destructive">
          {errors.map((err) => (
            <li key={err}>{err}</li>
          ))}
        </ul>
      )}
      <FormMessage state={state} />
      <SubmitButton pending={pending} pendingLabel={pendingLabel} variant={variant} className={cn('w-fit', buttonClassName)}>
        {submitLabel}
      </SubmitButton>
    </form>
  )
}

/** Plain server-action form with a confirmation prompt, for destructive one-click operations. */
export function ConfirmButton({
  action,
  fields,
  label,
  confirmText,
  className,
}: {
  action: (data: FormData) => Promise<void>
  fields: Record<string, string>
  label: string
  confirmText?: string
  className?: string
}) {
  return (
    <form
      action={action}
      onSubmit={(e) => {
        if (confirmText && !window.confirm(confirmText)) e.preventDefault()
      }}
    >
      {Object.entries(fields).map(([k, v]) => (
        <input key={k} type="hidden" name={k} value={v} />
      ))}
      <SubmitButton variant="ghost" pendingLabel="..." className={cn('h-8 px-3 text-xs', className)}>
        {label}
      </SubmitButton>
    </form>
  )
}
