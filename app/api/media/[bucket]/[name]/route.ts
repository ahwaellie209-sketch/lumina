import { promises as fs } from 'node:fs'
import path from 'node:path'
import { isAdmin } from '@/lib/auth'
import { BUCKETS, EXTENSION_TYPES, PUBLIC_BUCKETS, bucketDir, type Bucket } from '@/lib/storage'

export async function GET(_req: Request, ctx: RouteContext<'/api/media/[bucket]/[name]'>) {
  const { bucket, name } = await ctx.params
  if (!BUCKETS.includes(bucket as Bucket) || !/^[\w-]+\.(jpg|png|webp)$/.test(name)) {
    return new Response('Not found', { status: 404 })
  }
  const isPublic = PUBLIC_BUCKETS.includes(bucket as Bucket)
  if (!isPublic && !(await isAdmin())) return new Response('Not found', { status: 404 })

  try {
    const data = await fs.readFile(path.join(await bucketDir(bucket as Bucket), name))
    const ext = name.split('.').pop()!
    return new Response(new Uint8Array(data), {
      headers: {
        'Content-Type': EXTENSION_TYPES[ext],
        'Cache-Control': isPublic ? 'public, max-age=31536000, immutable' : 'private, no-store',
        'X-Content-Type-Options': 'nosniff',
      },
    })
  } catch {
    return new Response('Not found', { status: 404 })
  }
}
