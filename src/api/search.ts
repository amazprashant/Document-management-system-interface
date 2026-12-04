import { post } from './client'
import { applyOverlay } from './mock'
import { loadSearch, saveSearch, searchCacheKey } from '../lib/searchCache'
import {
  normalizeSearch,
  searchRequestSchema,
  type SearchFormValues,
  type SearchResult,
} from '../schemas/search'
import { toApiDate } from '../utils/date'

async function fromCache(key: string, original?: unknown): Promise<SearchResult> {
  const hit = await loadSearch(key)
  if (hit) return { ...hit.result, fromCache: true, cachedAt: hit.savedAt }
  throw original ?? new Error('You are offline and this search has not been cached yet.')
}

export async function searchDocuments(
  filters: SearchFormValues,
  start: number,
  length: number,
  signal?: AbortSignal,
): Promise<SearchResult> {
  const key = searchCacheKey(filters, start, length)
  if (!navigator.onLine) return fromCache(key)

  try {
    const payload = searchRequestSchema.parse({
      major_head: filters.major_head,
      minor_head: filters.minor_head,
      from_date: filters.from_date ? toApiDate(filters.from_date) : '',
      to_date: filters.to_date ? toApiDate(filters.to_date) : '',
      tags: filters.tags.map((tag_name) => ({ tag_name })),
      uploaded_by: '',
      start,
      length,
      filterId: '',
      search: { value: '' },
    })
    const raw = await post('searchDocumentEntry', payload, { signal })
    const result = applyOverlay(normalizeSearch(raw))
    void saveSearch(key, result)
    return result
  } catch (err) {
    // fetch() rejects with TypeError when the network drops mid-flight
    if (err instanceof TypeError && !signal?.aborted) return fromCache(key, err)
    throw err
  }
}
