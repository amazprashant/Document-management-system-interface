import { keepPreviousData, useQuery } from '@tanstack/react-query'
import { searchDocuments } from '../api/search'
import { PAGE_SIZE, type SearchFormValues } from '../schemas/search'

export function useSearch(filters: SearchFormValues | null, page: number) {
  return useQuery({
    queryKey: ['search', filters, page],
    queryFn: ({ signal }) => searchDocuments(filters!, page * PAGE_SIZE, PAGE_SIZE, signal),
    enabled: filters !== null,
    placeholderData: keepPreviousData,
  })
}
