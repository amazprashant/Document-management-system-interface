import { openDB, type DBSchema } from 'idb'
import type { SearchFormValues, SearchResult } from '../schemas/search'

const MAX_ENTRIES = 10

interface CacheDB extends DBSchema {
  searches: {
    key: string
    value: { key: string; result: SearchResult; savedAt: number }
    indexes: { 'by-saved': number }
  }
}

const dbPromise = openDB<CacheDB>('dms-cache', 1, {
  upgrade(db) {
    const store = db.createObjectStore('searches', { keyPath: 'key' })
    store.createIndex('by-saved', 'savedAt')
  },
})

export const searchCacheKey = (f: SearchFormValues, start: number, length: number) =>
  JSON.stringify({ f, start, length })

/** Best-effort: cache failures (private mode, quota) must never break search. */
export async function saveSearch(key: string, result: SearchResult) {
  try {
    const db = await dbPromise
    await db.put('searches', { key, result: { rows: result.rows, total: result.total }, savedAt: Date.now() })
    const keys = await db.getAllKeysFromIndex('searches', 'by-saved') // oldest first
    for (const old of keys.slice(0, Math.max(0, keys.length - MAX_ENTRIES))) {
      await db.delete('searches', old)
    }
  } catch {
    /* ignore */
  }
}

export async function loadSearch(key: string) {
  try {
    return (await (await dbPromise).get('searches', key)) ?? null
  } catch {
    return null
  }
}
