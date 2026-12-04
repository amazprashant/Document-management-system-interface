import type { DocumentRow, SearchFormValues } from '../schemas/search'

/** "12-02-2024" -> "2024-02-12" (null if not in that format) */
export function apiDateToIso(d: string): string | null {
  const m = /^(\d{2})-(\d{2})-(\d{4})$/.exec(d)
  return m ? `${m[3]}-${m[2]}-${m[1]}` : null
}

/** Client-side mirror of the server filters (used for optimistic inserts and mock data). */
export function matchesFilters(f: SearchFormValues, row: DocumentRow): boolean {
  if (f.major_head && row.majorHead !== f.major_head) return false
  if (f.minor_head && row.minorHead !== f.minor_head) return false
  if (!f.tags.every((t) => row.tags.some((x) => x.toLowerCase() === t.toLowerCase()))) return false
  const iso = apiDateToIso(row.documentDate)
  if (iso) {
    if (f.from_date && iso < f.from_date) return false
    if (f.to_date && iso > f.to_date) return false
  }
  return true
}
