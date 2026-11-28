import { createHash, randomBytes, randomUUID, scrypt as scryptCb, timingSafeEqual } from 'node:crypto'
import { promisify } from 'node:util'
import { cookies } from 'next/headers'
import { redirect } from 'next/navigation'
import { readDb, transaction } from '@/lib/db/store'
import type { Profile } from '@/types/database.types'

const scrypt = promisify(scryptCb) as (pw: string, salt: Buffer, len: number) => Promise<Buffer>

export const SESSION_COOKIE = 'ahwazz_session'
const SESSION_TTL_MS = 1000 * 60 * 60 * 24 * 7

export async function hashPassword(password: string) {
  const salt = randomBytes(16)
  const key = await scrypt(password, salt, 64)
  return `scrypt$${salt.toString('hex')}$${key.toString('hex')}`
}

export async function verifyPassword(password: string, stored: string) {
  const [scheme, saltHex, keyHex] = stored.split('$')
  if (scheme !== 'scrypt' || !saltHex || !keyHex) return false
  const expected = Buffer.from(keyHex, 'hex')
  const actual = await scrypt(password, Buffer.from(saltHex, 'hex'), expected.length)
  return timingSafeEqual(expected, actual)
}

const hashToken = (token: string) => createHash('sha256').update(token).digest('hex')

async function setSessionCookie(token: string, expires: Date) {
  const jar = await cookies()
  jar.set(SESSION_COOKIE, token, {
    httpOnly: true,
    secure: true,
    sameSite: 'none',
    path: '/',
    expires,
  })
}

export async function createSession(userId: string) {
  const token = randomBytes(32).toString('base64url')
  const expires = new Date(Date.now() + SESSION_TTL_MS)
  await transaction((db) => {
    const now = Date.now()
    db.sessions = db.sessions.filter((s) => Date.parse(s.expires_at) > now)
    db.sessions.push({ token_hash: hashToken(token), user_id: userId, expires_at: expires.toISOString() })
  })
  await setSessionCookie(token, expires)
}

export async function destroySession() {
  const jar = await cookies()
  const token = jar.get(SESSION_COOKIE)?.value
  if (token) {
    const tokenHash = hashToken(token)
    await transaction((db) => {
      db.sessions = db.sessions.filter((s) => s.token_hash !== tokenHash)
    })
  }
  jar.delete(SESSION_COOKIE)
}

export type SessionUser = Pick<Profile, 'id' | 'email' | 'full_name' | 'role'>

export async function getSessionUser(): Promise<SessionUser | null> {
  const jar = await cookies()
  const token = jar.get(SESSION_COOKIE)?.value
  if (!token) return null
  const tokenHash = hashToken(token)
  return readDb((db) => {
    const session = db.sessions.find((s) => s.token_hash === tokenHash)
    if (!session || Date.parse(session.expires_at) <= Date.now()) return null
    const user = db.profiles.find((p) => p.id === session.user_id)
    if (!user) return null
    return { id: user.id, email: user.email, full_name: user.full_name, role: user.role }
  })
}

/** Server-side guard for every admin page and mutation. */
export async function requireAdmin() {
  const user = await getSessionUser()
  if (!user || user.role !== 'admin') redirect('/admin/login')
  return user
}

export async function isAdmin() {
  const user = await getSessionUser()
  return user?.role === 'admin'
}

export function hasAnyAdmin() {
  return readDb((db) => db.profiles.some((p) => p.role === 'admin'))
}

/** Creates the first administrator. Fails once any admin exists, so it cannot be used to escalate. */
export async function createInitialAdmin(input: { full_name: string; email: string; password: string }) {
  const password_hash = await hashPassword(input.password)
  return transaction((db) => {
    if (db.profiles.some((p) => p.role === 'admin')) {
      throw new Error('ADMIN_EXISTS')
    }
    const profile: Profile = {
      id: randomUUID(),
      email: input.email.toLowerCase(),
      full_name: input.full_name,
      role: 'admin',
      password_hash,
      created_at: new Date().toISOString(),
    }
    db.profiles.push(profile)
    return profile.id
  })
}

export function findProfileByEmail(email: string) {
  return readDb((db) => db.profiles.find((p) => p.email === email.toLowerCase()) ?? null)
}
