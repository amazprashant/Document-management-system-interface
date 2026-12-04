// There is no delete / add-tag endpoint, so these are mocked against a
// localStorage "server overlay" that the search API applies to real results.
import type { SearchResult } from '../schemas/search'

const FAIL_KEY = 'dms_simulate_failure'
const OVERLAY_KEY = 'dms_mock_overlay'

export const simulateFailure = {
  get: () => localStorage.getItem(FAIL_KEY) === '1',
  set: (on: boolean) =>
    on ? localStorage.setItem(FAIL_KEY, '1') : localStorage.removeItem(FAIL_KEY),
}

interface Overlay {
  deleted: string[]
  tags: Record<string, string[]>
}

function readOverlay(): Overlay {
  try {
    return { deleted: [], tags: {}, ...JSON.parse(localStorage.getItem(OVERLAY_KEY) ?? '{}') }
  } catch {
    return { deleted: [], tags: {} }
  }
}
const writeOverlay = (o: Overlay) => localStorage.setItem(OVERLAY_KEY, JSON.stringify(o))

const delay = (ms: number) => new Promise((r) => setTimeout(r, ms))

/** Simulated latency, then a failure if the "Simulate failure" switch is on. */
export async function mockLatency(ms = 700) {
  await delay(ms)
  if (simulateFailure.get()) throw new Error('Simulated network failure')
}

export async function mockDeleteDocument(id: string) {
  await mockLatency()
  const o = readOverlay()
  if (!o.deleted.includes(id)) writeOverlay({ ...o, deleted: [...o.deleted, id] })
}

export async function mockAddTag(id: string, tag: string) {
  await mockLatency()
  const o = readOverlay()
  const tags = o.tags[id] ?? []
  if (!tags.some((t) => t.toLowerCase() === tag.toLowerCase())) {
    writeOverlay({ ...o, tags: { ...o.tags, [id]: [...tags, tag] } })
  }
}

/** Apply mocked deletes/tags to a result coming from the real API. */
export function applyOverlay(result: SearchResult): SearchResult {
  const o = readOverlay()
  const rows = result.rows
    .filter((r) => !o.deleted.includes(r.id))
    .map((r) => {
      const extra = (o.tags[r.id] ?? []).filter(
        (t) => !r.tags.some((x) => x.toLowerCase() === t.toLowerCase()),
      )
      return extra.length ? { ...r, tags: [...r.tags, ...extra] } : r
    })
  return { ...result, rows, total: Math.max(0, result.total - (result.rows.length - rows.length)) }
}
