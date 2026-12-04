import { z } from 'zod'

// Response shape is undocumented: accept a bare array or { data: [...] },
// with items being strings or { tag_name } / { label } objects.
const tagItem = z.union([
  z.string(),
  z.looseObject({
    tag_name: z.string().optional(),
    label: z.string().optional(),
    name: z.string().optional(),
  }),
])

export const tagsResponseSchema = z.union([
  z.array(tagItem),
  z.looseObject({ data: z.array(tagItem) }),
])

export function normalizeTags(raw: unknown): string[] {
  const parsed = tagsResponseSchema.parse(raw)
  const items = Array.isArray(parsed) ? parsed : parsed.data
  const names = items
    .map((t) => (typeof t === 'string' ? t : (t.tag_name ?? t.label ?? t.name ?? '')))
    .map((s) => s.trim())
    .filter(Boolean)
  return [...new Set(names)]
}
