/** "2024-02-12" (input[type=date]) -> "12-02-2024" (API format) */
export function toApiDate(iso: string): string {
  const [y, m, d] = iso.split('-')
  return `${d}-${m}-${y}`
}
