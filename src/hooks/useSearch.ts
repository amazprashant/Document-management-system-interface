import { keepPreviousData, useQuery } from '@tanstack/react-query'
import { applyOverlay } from '../api/mock'
import { searchDocuments } from '../api/search'
import { emptyFilters, type SearchFormValues, type SearchResult } from '../schemas/search'
import { matchesFilters } from '../utils/filters'
import { generateMockRows } from '../utils/mockData'

const MOCK_ROWS = generateMockRows(1500)

function mockSearch(filters: SearchFormValues): SearchResult {
  const rows = MOCK_ROWS.filter((r) => matchesFilters(filters, r))
  return applyOverlay({ rows, total: rows.length })
}

export function useSearch(
  filters: SearchFormValues | null,
  page: number,
  pageSize: number,
  mock = false,
) {
  return useQuery({
    queryKey: ['search', filters, page, pageSize, mock],
    queryFn: ({ signal }) =>
      mock
        ? mockSearch(filters ?? emptyFilters)
        : searchDocuments(filters!, page * pageSize, pageSize, signal),
    enabled: mock || filters !== null,
    placeholderData: keepPreviousData,
    networkMode: 'always', // let the queryFn fall back to the IndexedDB cache when offline
  })
}
