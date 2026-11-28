'use client'

import Link from 'next/link'
import { useState, useTransition } from 'react'
import { CheckCircle2, Loader2 } from 'lucide-react'
import { getSlotsAction, submitBookingAction, type FormState } from '@/app/actions/public'
import { Field, FormMessage, Honeypot, SubmitButton, nativeSelectClass, useActionForm } from '@/components/forms/field'
import { Input } from '@/components/ui/input'
import { Textarea } from '@/components/ui/textarea'
import { formatDuration, formatPrice, formatTime12 } from '@/lib/utils/format'
import { cn } from '@/lib/utils'

type ServiceOption = { id: string; name: string; price: number; currency: string; duration_minutes: number }

function dayOfWeekLocal(date: string) {
  const [y, m, d] = date.split('-').map(Number)
  return new Date(Date.UTC(y, m - 1, d)).getUTCDay()
}

export function BookingForm({
  services,
  initialServiceId,
  initialDesign,
  minDate,
  maxDate,
  closedDays,
  blockedDates,
}: {
  services: ServiceOption[]
  initialServiceId?: string
  initialDesign?: string
  minDate: string
  maxDate: string
  closedDays: number[]
  blockedDates: string[]
}) {
  const { state, pending, onSubmit } = useActionForm<FormState>(submitBookingAction)
  const [serviceId, setServiceId] = useState(initialServiceId ?? '')
  const [date, setDate] = useState('')
  const [time, setTime] = useState('')
  const [slots, setSlots] = useState<string[]>([])
  const [slotReason, setSlotReason] = useState<string>()
  const [loadingSlots, startLoading] = useTransition()

  const service = services.find((s) => s.id === serviceId)
  const e = state.errors ?? {}

  function loadSlots(nextService: string, nextDate: string) {
    setTime('')
    setSlots([])
    setSlotReason(undefined)
    if (!nextService || !nextDate) return
    if (closedDays.includes(dayOfWeekLocal(nextDate))) {
      setSlotReason('The studio is closed on this day. Please choose another date.')
      return
    }
    if (blockedDates.includes(nextDate)) {
      setSlotReason('This date is unavailable. Please choose another date.')
      return
    }
    startLoading(async () => {
      const result = await getSlotsAction(nextService, nextDate)
      setSlots(result.slots)
      setSlotReason(result.reason)
    })
  }

  if (state.status === 'success') {
    return (
      <div className="flex flex-col items-center gap-5 py-6 text-center" role="status">
        <CheckCircle2 className="size-14 text-primary" aria-hidden="true" />
        <h2 className="font-serif text-3xl text-forest">Request received</h2>
        <p className="max-w-md leading-relaxed text-muted-foreground">{state.message}</p>
        {state.reference && (
          <p className="rounded-xl border border-gold bg-champagne px-6 py-3">
            <span className="block text-xs uppercase tracking-widest text-muted-foreground">Your reference</span>
            <span className="font-mono text-xl font-semibold text-forest">{state.reference}</span>
          </p>
        )}
        <p className="text-sm text-muted-foreground">Status: Pending review</p>
        <Link href="/" className="text-sm font-semibold text-primary underline-offset-4 hover:underline">
          Back to home
        </Link>
      </div>
    )
  }

  return (
    <form onSubmit={onSubmit} className="flex flex-col gap-6" noValidate>
      <Honeypot />
      <fieldset className="flex flex-col gap-5">
        <legend className="mb-4 font-serif text-xl text-forest">Your details</legend>
        <Field id="b-name" label="Full name" error={e.customer_name} required>
          <Input id="b-name" name="customer_name" autoComplete="name" required aria-invalid={!!e.customer_name} className="h-10" />
        </Field>
        <div className="grid gap-5 sm:grid-cols-2">
          <Field id="b-phone" label="Phone / WhatsApp" error={e.customer_phone} required>
            <Input id="b-phone" name="customer_phone" type="tel" autoComplete="tel" required aria-invalid={!!e.customer_phone} className="h-10" />
          </Field>
          <Field id="b-email" label="Email" error={e.customer_email} hint="Optional">
            <Input id="b-email" name="customer_email" type="email" autoComplete="email" aria-invalid={!!e.customer_email} className="h-10" />
          </Field>
        </div>
      </fieldset>

      <fieldset className="flex flex-col gap-5 border-t border-border pt-6">
        <legend className="mb-4 font-serif text-xl text-forest">Your appointment</legend>
        <Field id="b-service" label="Service" error={e.service_id} required>
          <select
            id="b-service"
            name="service_id"
            required
            value={serviceId}
            aria-invalid={!!e.service_id}
            onChange={(ev) => {
              setServiceId(ev.target.value)
              loadSlots(ev.target.value, date)
            }}
            className={nativeSelectClass}
          >
            <option value="">Select a service</option>
            {services.map((s) => (
              <option key={s.id} value={s.id}>
                {`${s.name} — ${formatPrice(s.price, s.currency)} · ${formatDuration(s.duration_minutes)}`}
              </option>
            ))}
          </select>
        </Field>

        <Field id="b-date" label="Preferred date" error={e.preferred_date} required>
          <Input
            id="b-date"
            name="preferred_date"
            type="date"
            required
            min={minDate}
            max={maxDate}
            value={date}
            aria-invalid={!!e.preferred_date}
            onChange={(ev) => {
              setDate(ev.target.value)
              loadSlots(serviceId, ev.target.value)
            }}
            className="h-10"
          />
        </Field>

        <div className="flex flex-col gap-2">
          <span id="b-time-label" className="text-sm font-medium text-ink">
            Available times <span className="text-destructive" aria-hidden="true">*</span>
          </span>
          <input type="hidden" name="preferred_time" value={time} />
          {!serviceId || !date ? (
            <p className="text-sm text-muted-foreground">Choose a service and date to see available times.</p>
          ) : loadingSlots ? (
            <p className="flex items-center gap-2 text-sm text-muted-foreground" aria-live="polite">
              <Loader2 className="size-4 animate-spin" aria-hidden="true" /> Checking availability...
            </p>
          ) : slots.length ? (
            <div role="radiogroup" aria-labelledby="b-time-label" className="grid grid-cols-3 gap-2 sm:grid-cols-5">
              {slots.map((slot) => (
                <button
                  key={slot}
                  type="button"
                  role="radio"
                  aria-checked={time === slot}
                  onClick={() => setTime(slot)}
                  className={cn(
                    'h-10 rounded-lg border text-sm transition-colors',
                    time === slot ? 'border-primary bg-primary text-primary-foreground' : 'border-border hover:border-gold hover:text-primary',
                  )}
                >
                  {formatTime12(slot)}
                </button>
              ))}
            </div>
          ) : (
            <p className="text-sm text-muted-foreground" aria-live="polite">{slotReason}</p>
          )}
          {e.preferred_time && (
            <p role="alert" className="text-xs font-medium text-destructive">{e.preferred_time}</p>
          )}
          {service && time && (
            <p className="text-xs text-muted-foreground">{`Estimated duration: ${formatDuration(service.duration_minutes)}`}</p>
          )}
        </div>
      </fieldset>

      <fieldset className="flex flex-col gap-5 border-t border-border pt-6">
        <legend className="mb-4 font-serif text-xl text-forest">Design</legend>
        <Field id="b-design" label="Design preference" error={e.design_preference} hint="e.g. Arabic floral on both hands">
          <Input id="b-design" name="design_preference" defaultValue={initialDesign} className="h-10" />
        </Field>
        <Field id="b-image" label="Reference image" error={e.reference_image} hint="Optional. JPG, PNG or WebP, up to 5 MB.">
          <Input id="b-image" name="reference_image" type="file" accept="image/jpeg,image/png,image/webp" className="h-10 py-1.5" />
        </Field>
        <Field id="b-notes" label="Special requests" error={e.special_requests}>
          <Textarea id="b-notes" name="special_requests" rows={4} />
        </Field>
      </fieldset>

      <FormMessage state={state} />
      <SubmitButton pending={pending} pendingLabel="Sending request..." className="h-12 rounded-full text-base">
        Request Appointment
      </SubmitButton>
      <p className="text-center text-xs text-muted-foreground">
        Submitting a request does not confirm your appointment. The studio will review and contact you.
      </p>
    </form>
  )
}
