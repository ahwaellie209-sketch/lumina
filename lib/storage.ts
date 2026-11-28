import { randomUUID } from 'node:crypto'
import { promises as fs } from 'node:fs'
import path from 'node:path'
import { getDataDir } from '@/lib/db/store'

export const BUCKETS = ['gallery-images', 'service-images', 'booking-references'] as const
export type Bucket = (typeof BUCKETS)[number]
export const PUBLIC_BUCKETS: Bucket[] = ['gallery-images', 'service-images']

export const MAX_UPLOAD_BYTES = 5 * 1024 * 1024
const ALLOWED_TYPES: Record<string, string> = {
  'image/jpeg': 'jpg',
  'image/png': 'png',
  'image/webp': 'webp',
}

export const EXTENSION_TYPES: Record<string, string> = {
  jpg: 'image/jpeg',
  png: 'image/png',
  webp: 'image/webp',
}

function hasValidSignature(buf: Buffer, type: string) {
  if (type === 'image/jpeg') return buf[0] === 0xff && buf[1] === 0xd8 && buf[2] === 0xff
  if (type === 'image/png') return buf.subarray(0, 8).equals(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]))
  if (type === 'image/webp') return buf.subarray(0, 4).toString() === 'RIFF' && buf.subarray(8, 12).toString() === 'WEBP'
  return false
}

export type UploadResult = { ok: true; url: string } | { ok: false; error: string }

export async function bucketDir(bucket: Bucket) {
  const dir = path.join(await getDataDir(), 'uploads', bucket)
  await fs.mkdir(dir, { recursive: true })
  return dir
}

/** Validates type, size and file signature, then stores the file under a random name. */
export async function saveUpload(bucket: Bucket, file: File): Promise<UploadResult> {
  const ext = ALLOWED_TYPES[file.type]
  if (!ext) return { ok: false, error: 'Please upload a JPG, PNG or WebP image.' }
  if (file.size > MAX_UPLOAD_BYTES) return { ok: false, error: 'Images must be 5 MB or smaller.' }
  const buf = Buffer.from(await file.arrayBuffer())
  if (!hasValidSignature(buf, file.type)) return { ok: false, error: 'That file does not look like a valid image.' }
  const name = `${randomUUID()}.${ext}`
  await fs.writeFile(path.join(await bucketDir(bucket), name), buf)
  return { ok: true, url: `/api/media/${bucket}/${name}` }
}

export async function deleteUpload(url: string | null) {
  if (!url?.startsWith('/api/media/')) return
  const [, , , bucket, name] = url.split('/')
  if (!BUCKETS.includes(bucket as Bucket) || !/^[\w-]+\.(jpg|png|webp)$/.test(name)) return
  await fs.rm(path.join(await bucketDir(bucket as Bucket), name), { force: true })
}

export function isRealFile(value: FormDataEntryValue | null): value is File {
  return typeof value === 'object' && value !== null && 'size' in value && value.size > 0
}
