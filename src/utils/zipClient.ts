import type { DocumentRow } from '../schemas/search'
import type { ZipMessage, ZipRequest } from '../workers/zip.worker'

export interface ZipResult {
  blob: Blob
  added: number
  failed: string[]
}

/** Builds the ZIP inside a Web Worker so the main thread never blocks. */
export function buildZipInWorker(
  rows: DocumentRow[],
  onProgress?: (done: number, total: number) => void,
): Promise<ZipResult> {
  return new Promise((resolve, reject) => {
    const worker = new Worker(new URL('../workers/zip.worker.ts', import.meta.url), { type: 'module' })

    worker.onmessage = (e: MessageEvent<ZipMessage>) => {
      const msg = e.data
      if (msg.type === 'progress') {
        onProgress?.(msg.done, msg.total)
        return
      }
      worker.terminate()
      if (msg.type === 'done') {
        resolve({
          blob: new Blob([msg.buffer], { type: 'application/zip' }),
          added: msg.added,
          failed: msg.failed,
        })
      } else {
        reject(new Error(msg.message))
      }
    }
    worker.onerror = (e) => {
      worker.terminate()
      reject(new Error(e.message || 'ZIP worker crashed'))
    }

    const req: ZipRequest = { files: rows.map((r) => ({ name: r.fileName, url: r.fileUrl })) }
    worker.postMessage(req)
  })
}
