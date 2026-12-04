import { MAJOR_HEADS, MINOR_HEADS } from '../constants/categories'
import type { DocumentRow } from '../schemas/search'

const TAGS = ['invoice', 'contract', '2024', '2025', 'urgent', 'draft', 'scan', 'approved', 'rmc', 'work_order']

/** Deterministic mock rows for exercising the virtualized list. */
export function generateMockRows(count = 1500): DocumentRow[] {
  return Array.from({ length: count }, (_, i) => {
    const major = MAJOR_HEADS[i % 2]
    const minors = MINOR_HEADS[major]
    const day = String((i % 28) + 1).padStart(2, '0')
    const month = String((i % 12) + 1).padStart(2, '0')
    return {
      id: `mock-${i}`,
      fileName: `Document_${String(i + 1).padStart(4, '0')}.${i % 3 === 0 ? 'jpg' : 'pdf'}`,
      fileUrl: null,
      majorHead: major,
      minorHead: minors[i % minors.length],
      documentDate: `${day}-${month}-${2023 + (i % 3)}`,
      remarks: `Mock remark ${i + 1}`,
      uploadedBy: 'mock',
      tags: [TAGS[i % TAGS.length], TAGS[(i * 3 + 1) % TAGS.length]].filter((t, k, a) => a.indexOf(t) === k),
    }
  })
}
