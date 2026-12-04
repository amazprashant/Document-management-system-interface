import { useRef, useState, type FormEvent } from 'react'
import { useVirtualizer } from '@tanstack/react-virtual'
import type { DocumentRow } from '../schemas/search'

interface Props {
  rows: DocumentRow[]
  busyId: string | null
  onPreview: (doc: DocumentRow) => void
  onDownload: (doc: DocumentRow) => void
  onDelete: (doc: DocumentRow) => void
  onAddTag: (doc: DocumentRow, tag: string) => void
}

const GRID = 'minmax(0,2fr) minmax(0,1.3fr) 110px minmax(0,2fr) 300px'

function AddTag({ onAdd, disabled }: { onAdd: (tag: string) => void; disabled?: boolean }) {
  const [open, setOpen] = useState(false)
  const [text, setText] = useState('')

  const submit = (e: FormEvent) => {
    e.preventDefault()
    const tag = text.trim()
    if (tag) onAdd(tag)
    setText('')
    setOpen(false)
  }

  if (!open) {
    return (
      <button type="button" className="badge text-bg-light border" disabled={disabled} onClick={() => setOpen(true)}>
        + tag
      </button>
    )
  }
  return (
    <form onSubmit={submit} className="d-inline">
      <input
        autoFocus
        value={text}
        onChange={(e) => setText(e.target.value)}
        onBlur={() => setOpen(false)}
        onKeyDown={(e) => e.key === 'Escape' && setOpen(false)}
        aria-label="New tag"
        className="form-control form-control-sm d-inline-block"
        style={{ width: 110 }}
      />
    </form>
  )
}

export default function ResultsList({ rows, busyId, onPreview, onDownload, onDelete, onAddTag }: Props) {
  const scrollRef = useRef<HTMLDivElement>(null)
  const virtualizer = useVirtualizer({
    count: rows.length,
    getScrollElement: () => scrollRef.current,
    estimateSize: () => 64,
    overscan: 8,
  })

  return (
    <div className="border rounded bg-white">
      <div style={{ overflowX: 'auto' }}>
        <div style={{ minWidth: 900 }} role="table" aria-rowcount={rows.length}>
          <div
            role="row"
            className="fw-semibold border-bottom bg-light px-3 py-2"
            style={{ display: 'grid', gridTemplateColumns: GRID, gap: 12 }}
          >
            <div role="columnheader">File</div>
            <div role="columnheader">Category</div>
            <div role="columnheader">Date</div>
            <div role="columnheader">Tags</div>
            <div role="columnheader" className="text-end">Actions</div>
          </div>

          <div ref={scrollRef} style={{ height: 560, overflowY: 'auto' }}>
            <div style={{ height: virtualizer.getTotalSize(), position: 'relative' }}>
              {virtualizer.getVirtualItems().map((v) => {
                const r = rows[v.index]
                const locked = Boolean(r.pending)
                return (
                  <div
                    key={r.id}
                    ref={virtualizer.measureElement}
                    data-index={v.index}
                    role="row"
                    aria-rowindex={v.index + 1}
                    className={`px-3 py-2 border-bottom align-items-center ${locked ? 'bg-warning-subtle' : ''}`}
                    style={{
                      position: 'absolute',
                      top: 0,
                      left: 0,
                      width: '100%',
                      transform: `translateY(${v.start}px)`,
                      display: 'grid',
                      gridTemplateColumns: GRID,
                      gap: 12,
                    }}
                  >
                    <div role="cell" className="text-break">
                      {r.fileName}
                      {locked && <span className="badge text-bg-warning ms-2">Uploading…</span>}
                    </div>
                    <div role="cell">{[r.majorHead, r.minorHead].filter(Boolean).join(' / ')}</div>
                    <div role="cell" className="text-nowrap">{r.documentDate}</div>
                    <div role="cell" className="d-flex flex-wrap gap-1">
                      {r.tags.map((t) => (
                        <span key={t} className="badge text-bg-secondary">{t}</span>
                      ))}
                      <AddTag disabled={locked} onAdd={(tag) => onAddTag(r, tag)} />
                    </div>
                    <div role="cell" className="text-end text-nowrap">
                      <button className="btn btn-outline-primary btn-sm me-1" disabled={!r.fileUrl} onClick={() => onPreview(r)}>
                        Preview
                      </button>
                      <button className="btn btn-outline-success btn-sm me-1" disabled={!r.fileUrl || locked || busyId === r.id} onClick={() => onDownload(r)}>
                        {busyId === r.id ? '…' : 'Download'}
                      </button>
                      <button className="btn btn-outline-danger btn-sm" disabled={locked} onClick={() => onDelete(r)}>
                        Delete
                      </button>
                    </div>
                  </div>
                )
              })}
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}
