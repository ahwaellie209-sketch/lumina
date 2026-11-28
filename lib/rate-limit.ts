import { headers } from 'next/headers'

const buckets = (globalThis as unknown as { __ahwazzRate?: Map<string, number[]> }).__ahwazzRate ?? new Map<string, number[]>()
;(globalThis as unknown as { __ahwazzRate?: Map<string, number[]> }).__ahwazzRate = buckets

export async function clientIp() {
  const h = await headers()
  return h.get('x-forwarded-for')?.split(',')[0]?.trim() || h.get('x-real-ip') || 'unknown'
}

/** Sliding-window limiter keyed by action and client IP. */
export async function rateLimit(action: string, limit: number, windowMs: number) {
  const key = `${action}:${await clientIp()}`
  const now = Date.now()
  const hits = (buckets.get(key) ?? []).filter((t) => now - t < windowMs)
  if (hits.length >= limit) {
    buckets.set(key, hits)
    return false
  }
  hits.push(now)
  buckets.set(key, hits)
  return true
}
