import { post } from './client'
import { normalizeTags, tagsResponseSchema } from '../schemas/tags'

export async function fetchTags(term: string, signal?: AbortSignal): Promise<string[]> {
  const res = await post('documentTags', { term }, { signal, schema: tagsResponseSchema })
  return normalizeTags(res)
}
