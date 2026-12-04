import { post } from './client'
import { normalizeTags } from '../schemas/tags'

export async function fetchTags(term: string, signal?: AbortSignal): Promise<string[]> {
  const raw = await post('documentTags', { term }, { signal })
  return normalizeTags(raw)
}
