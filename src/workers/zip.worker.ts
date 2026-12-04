import { zipSync } from 'fflate'
import { uniqueName } from '../utils/zipNames'

export interface ZipRequest {
  files: { name: string; url: string | null }[]
}

export type ZipMessage =
  | { type: 'progress'; done: number; total: number }
  | { type: 'done'; buffer: ArrayBuffer; added: number; failed: string[] }
  | { type: 'error'; message: string }

const CONCURRENCY = 6

self.onmessage = async (e: MessageEvent<ZipRequest>) => {
  const { files } = e.data
  const total = files.length
  const used = new Set<string>()
  const entries: Record<string, Uint8Array> = {}
  const failed: string[] = []
  let done = 0
  let next = 0

  const report = (msg: ZipMessage, transfer: Transferable[] = []) =>
    self.postMessage(msg, { transfer })

  async function run() {
    while (next < total) {
      const file = files[next++]
      try {
        if (!file.url) throw new Error('no url')
        const res = await fetch(file.url)
        if (!res.ok) throw new Error(String(res.status))
        entries[uniqueName(file.name, used)] = new Uint8Array(await res.arrayBuffer())
      } catch {
        failed.push(file.name)
      }
      done++
      report({ type: 'progress', done, total })
    }
  }

  try {
    await Promise.all(Array.from({ length: Math.min(CONCURRENCY, total) }, run))
    const added = Object.keys(entries).length
    if (added === 0) throw new Error('None of the files could be downloaded')
    const zipped = zipSync(entries, { level: 0 }) // PDFs/images are already compressed
    const buffer = zipped.buffer.slice(zipped.byteOffset, zipped.byteOffset + zipped.byteLength) as ArrayBuffer
    report({ type: 'done', buffer, added, failed }, [buffer])
  } catch (err) {
    report({ type: 'error', message: err instanceof Error ? err.message : 'ZIP failed' })
  }
}
