import { post } from './client'
import {
  normalizeSearch,
  searchRequestSchema,
  type SearchFormValues,
  type SearchResult,
} from '../schemas/search'
import { toApiDate } from '../utils/date'

export async function searchDocuments(
  filters: SearchFormValues,
  start: number,
  length: number,
  signal?: AbortSignal,
): Promise<SearchResult> {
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
  return normalizeSearch(raw)
}
