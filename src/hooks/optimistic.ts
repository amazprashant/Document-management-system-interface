import type { QueryClient, QueryKey } from '@tanstack/react-query'
import type { SearchResult } from '../schemas/search'

export type SearchSnapshot = [QueryKey, SearchResult | undefined][]

/**
 * Optimistic-update helper: cancel in-flight searches, snapshot every cached
 * search, apply `fn` to each, and return the snapshot for rollback.
 */
export async function patchSearchCaches(
  qc: QueryClient,
  fn: (data: SearchResult, key: QueryKey) => SearchResult,
): Promise<SearchSnapshot> {
  await qc.cancelQueries({ queryKey: ['search'] })
  const snapshot = qc.getQueriesData<SearchResult>({ queryKey: ['search'] })
  for (const [key, data] of snapshot) {
    if (data) qc.setQueryData<SearchResult>(key, fn(data, key))
  }
  return snapshot
}

export function rollbackSearchCaches(qc: QueryClient, snapshot: SearchSnapshot) {
  for (const [key, data] of snapshot) qc.setQueryData(key, data)
}
