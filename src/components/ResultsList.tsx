import type { DocumentRow } from '../schemas/search'

interface Props {
  rows: DocumentRow[]
  busyId: string | null
  onPreview: (doc: DocumentRow) => void
  onDownload: (doc: DocumentRow) => void
}

export default function ResultsList({ rows, busyId, onPreview, onDownload }: Props) {
  return (
    <div className="table-responsive">
      <table className="table table-hover align-middle">
        <thead>
          <tr>
            <th>File</th>
            <th>Category</th>
            <th>Date</th>
            <th>Tags</th>
            <th className="text-end">Actions</th>
          </tr>
        </thead>
        <tbody>
          {rows.map((r) => (
            <tr key={r.id}>
              <td className="text-break">{r.fileName}</td>
              <td>{[r.majorHead, r.minorHead].filter(Boolean).join(' / ')}</td>
              <td className="text-nowrap">{r.documentDate}</td>
              <td>
                {r.tags.map((t) => (
                  <span key={t} className="badge text-bg-secondary me-1">{t}</span>
                ))}
              </td>
              <td className="text-end text-nowrap">
                <button className="btn btn-outline-primary btn-sm me-1" disabled={!r.fileUrl} onClick={() => onPreview(r)}>
                  Preview
                </button>
                <button className="btn btn-outline-success btn-sm" disabled={!r.fileUrl || busyId === r.id} onClick={() => onDownload(r)}>
                  {busyId === r.id ? '…' : 'Download'}
                </button>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}
