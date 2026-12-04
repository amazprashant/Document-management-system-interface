import { z } from 'zod'
import { fileNameFromUrl } from '../utils/file'
import { MAJOR_HEADS, MINOR_HEADS, type MajorHead } from '../constants/categories'

export const PAGE_SIZE = 10

// ---------- Filter form ----------
export const searchFormSchema = z
  .object({
    major_head: z.union([z.enum(MAJOR_HEADS), z.literal('')]),
    minor_head: z.string(),
    tags: z.array(z.string().min(1)),
    from_date: z.string(), // yyyy-mm-dd or ''
    to_date: z.string(),
  })
  .refine((v) => !v.minor_head || (v.major_head && MINOR_HEADS[v.major_head as MajorHead].includes(v.minor_head)), {
    path: ['minor_head'],
    message: 'Invalid selection for this category',
  })
  .refine((v) => !v.from_date || !v.to_date || v.from_date <= v.to_date, {
    path: ['to_date'],
    message: '"To" date cannot be before "From" date',
  })

export type SearchFormValues = z.infer<typeof searchFormSchema>

export const emptyFilters: SearchFormValues = {
  major_head: '',
  minor_head: '',
  tags: [],
  from_date: '',
  to_date: '',
}

// ---------- Request payload ----------
export const searchRequestSchema = z.object({
  major_head: z.string(),
  minor_head: z.string(),
  from_date: z.string(),
  to_date: z.string(),
  tags: z.array(z.object({ tag_name: z.string().min(1) })),
  uploaded_by: z.string(),
  start: z.number().int().min(0),
  length: z.number().int().min(1),
  filterId: z.string(),
  search: z.object({ value: z.string() }),
})
export type SearchRequest = z.infer<typeof searchRequestSchema>

// ---------- Response (loose: shape is undocumented) ----------
const str = z.union([z.string(), z.number()]).transform(String).optional()

const rawRow = z.looseObject({
  document_id: str,
  id: str,
  file_name: z.string().optional(),
  document_name: z.string().optional(),
  file_url: z.string().optional(),
  file_path: z.string().optional(),
  document_path: z.string().optional(),
  major_head: z.string().optional(),
  minor_head: z.string().optional(),
  document_date: z.string().optional(),
  document_remarks: z.string().nullish(),
  uploaded_by: z.string().optional(),
  upload_time: z.string().optional(),
  tags: z
    .array(z.union([z.string(), z.looseObject({ tag_name: z.string().optional() })]))
    .nullish(),
})

export const searchResponseSchema = z.union([
  z.array(rawRow),
  z.looseObject({
    data: z.array(rawRow).optional(),
    recordsTotal: z.coerce.number().optional(),
    recordsFiltered: z.coerce.number().optional(),
    total: z.coerce.number().optional(),
  }),
])

export interface DocumentRow {
  id: string
  fileName: string
  fileUrl: string | null
  majorHead: string
  minorHead: string
  documentDate: string
  remarks: string
  uploadedBy: string
  tags: string[]
  /** Optimistic row not yet confirmed by the server. */
  pending?: boolean
}

export interface SearchResult {
  rows: DocumentRow[]
  total: number
  /** Set when served from the offline IndexedDB cache. */
  fromCache?: boolean
  cachedAt?: number
}

export function normalizeSearch(raw: unknown): SearchResult {
  const parsed = searchResponseSchema.parse(raw)
  const list = Array.isArray(parsed) ? parsed : (parsed.data ?? [])
  const total = Array.isArray(parsed)
    ? parsed.length
    : (parsed.recordsFiltered ?? parsed.recordsTotal ?? parsed.total ?? list.length)

  const rows = list.map((r, i): DocumentRow => {
    const fileUrl = r.file_url ?? r.file_path ?? r.document_path ?? null
    return {
      id: r.document_id ?? r.id ?? String(i),
      fileName: (r.file_name ?? r.document_name ?? (fileUrl ? fileNameFromUrl(fileUrl) : '')) || 'Untitled',
      fileUrl,
      majorHead: r.major_head ?? '',
      minorHead: r.minor_head ?? '',
      documentDate: r.document_date ?? '',
      remarks: r.document_remarks ?? '',
      uploadedBy: r.uploaded_by ?? '',
      tags: (r.tags ?? []).map((t) => (typeof t === 'string' ? t : (t.tag_name ?? ''))).filter(Boolean),
    }
  })
  return { rows, total }
}
