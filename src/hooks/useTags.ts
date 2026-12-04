import { useQuery } from '@tanstack/react-query'
import { fetchTags } from '../api/tags'
import { useDebounce } from './useDebounce'

export function useTags(term: string) {
  const debounced = useDebounce(term.trim(), 300)
  return useQuery({
    queryKey: ['tags', debounced],
    queryFn: ({ signal }) => fetchTags(debounced, signal),
    staleTime: 5 * 60_000,
  })
}
