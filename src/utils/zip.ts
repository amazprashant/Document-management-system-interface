import { zipSync } from 'fflate'
import { fetchFileBlob } from '../api/files'
import type { DocumentRow } from '../schemas/search'

/** Make names unique inside the archive: a.pdf, a (1).pdf, ... */
function uniqueName(name: string, used: Set<string>) {
  if (!used.has(name)) return used.add(name), name
  const dot = name.lastIndexOf('.')
  const base = dot > 0 ? name.slice(0, dot) : name
  const ext = dot > 0 ? name.slice(dot) : ''
  let i = 1
  while (used.has(`${base} (${i})${ext}`)) i++
  const next = `${base} (${i})${ext}`
  used.add(next)
  return next
}

export interface ZipResult {
  blob: Blob
  added: number
  failed: string[]
}

// Main-thread version. Moved into a Web Worker in the performance phase.
export async function buildZip(rows: DocumentRow[]): Promise<ZipResult> {
  const used = new Set<string>()
  const files: Record<string, Uint8Array> = {}
  const failed: string[] = []

  await Promise.all(
    rows.map(async (r) => {
      if (!r.fileUrl) return void failed.push(r.fileName)
      try {
        const buf = await (await fetchFileBlob(r.fileUrl)).arrayBuffer()
        files[uniqueName(r.fileName, used)] = new Uint8Array(buf)
      } catch {
        failed.push(r.fileName)
      }
    }),
  )

  const added = Object.keys(files).length
  if (added === 0) throw new Error('None of the files could be downloaded')
  const zipped = zipSync(files, { level: 0 }) // PDFs/images are already compressed
  return { blob: new Blob([zipped as BlobPart], { type: 'application/zip' }), added, failed }
}
