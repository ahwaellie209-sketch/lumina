'use server'

import { redirect } from 'next/navigation'
import { createInitialAdmin, createSession, destroySession, findProfileByEmail, verifyPassword } from '@/lib/auth'
import { rateLimit } from '@/lib/rate-limit'
import { fieldErrors, loginSchema, setupSchema } from '@/lib/validation/schemas'
import type { FormState } from './public'

const DUMMY_HASH = 'scrypt$00000000000000000000000000000000$' + '0'.repeat(128)

export async function loginAction(_prev: FormState, formData: FormData): Promise<FormState> {
  if (!(await rateLimit('login', 8, 15 * 60_000))) {
    return { status: 'error', message: 'Too many sign-in attempts. Please wait and try again.' }
  }
  const parsed = loginSchema.safeParse(Object.fromEntries(formData))
  if (!parsed.success) return { status: 'error', errors: fieldErrors(parsed.error) }

  const profile = await findProfileByEmail(parsed.data.email)
  const valid = await verifyPassword(parsed.data.password, profile?.password_hash ?? DUMMY_HASH)
  if (!profile || !valid || profile.role !== 'admin') {
    return { status: 'error', message: 'Invalid email or password.' }
  }
  await createSession(profile.id)
  redirect('/admin/dashboard')
}

export async function setupAdminAction(_prev: FormState, formData: FormData): Promise<FormState> {
  if (!(await rateLimit('setup', 5, 15 * 60_000))) {
    return { status: 'error', message: 'Too many attempts. Please wait and try again.' }
  }
  const parsed = setupSchema.safeParse(Object.fromEntries(formData))
  if (!parsed.success) return { status: 'error', errors: fieldErrors(parsed.error) }
  let userId: string
  try {
    userId = await createInitialAdmin(parsed.data)
  } catch {
    return { status: 'error', message: 'An administrator account already exists. Please sign in.' }
  }
  await createSession(userId)
  redirect('/admin/dashboard')
}

export async function logoutAction() {
  await destroySession()
  redirect('/admin/login')
}
