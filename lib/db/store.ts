import { promises as fs } from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import type { Database } from '@/types/database.types'
import { createSeed } from './seed'

let dataDirPromise: Promise<string> | null = null

async function resolveDataDir() {
  const candidates = [process.env.DATA_DIR, path.join(process.cwd(), '.data'), path.join(os.tmpdir(), 'ahwazz-data')]
  for (const dir of candidates) {
    if (!dir) continue
    try {
      await fs.mkdir(dir, { recursive: true })
      await fs.access(dir, fs.constants.W_OK)
      return dir
    } catch {}
  }
  throw new Error('No writable data directory available')
}

export function getDataDir() {
  dataDirPromise ??= resolveDataDir()
  return dataDirPromise
}

async function dbFile() {
  return path.join(await getDataDir(), 'db.json')
}

const globalStore = globalThis as unknown as { __ahwazzQueue?: Promise<unknown> }

async function load(): Promise<Database> {
  const file = await dbFile()
  try {
    const raw = await fs.readFile(file, 'utf8')
    return JSON.parse(raw) as Database
  } catch {
    const seed = createSeed()
    await persist(seed)
    return seed
  }
}

async function persist(db: Database) {
  const file = await dbFile()
  const tmp = `${file}.${process.pid}.tmp`
  await fs.writeFile(tmp, JSON.stringify(db, null, 2))
  await fs.rename(tmp, file)
}

/** Every read and write runs through a single serialized queue so a write sees a consistent snapshot. */
function enqueue<T>(task: () => Promise<T>): Promise<T> {
  const previous = globalStore.__ahwazzQueue ?? Promise.resolve()
  const next = previous.then(task, task)
  globalStore.__ahwazzQueue = next.catch(() => undefined)
  return next
}

export function readDb<T>(selector: (db: Database) => T): Promise<T> {
  return enqueue(async () => structuredClone(selector(await load())))
}

/**
 * Runs a mutation as an atomic transaction: the callback works on a draft and the
 * result is only persisted if it returns without throwing.
 */
export function transaction<T>(mutate: (db: Database) => T): Promise<T> {
  return enqueue(async () => {
    const draft = await load()
    const result = mutate(draft)
    await persist(draft)
    return structuredClone(result)
  })
}
