import { useEffect } from 'react'
import { getFileKind } from '../utils/file'
import type { DocumentRow } from '../schemas/search'

interface Props {
  doc: DocumentRow | null
  onClose: () => void
  onDownload: (doc: DocumentRow) => void
}

export default function PreviewModal({ doc, onClose, onDownload }: Props) {
  useEffect(() => {
    if (!doc) return
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && onClose()
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [doc, onClose])

  if (!doc) return null

  const kind = getFileKind(doc.fileName !== 'Untitled' ? doc.fileName : (doc.fileUrl ?? ''))
  const url = doc.fileUrl

  let body
  if (!url) {
    body = <div className="alert alert-warning m-0">No file available for this document.</div>
  } else if (kind === 'pdf') {
    body = <iframe src={url} title={doc.fileName} className="w-100 border-0" style={{ height: '70vh' }} />
  } else if (kind === 'image') {
    body = <img src={url} alt={doc.fileName} className="img-fluid d-block mx-auto" style={{ maxHeight: '70vh' }} />
  } else {
    body = (
      <div className="alert alert-info m-0">
        Preview is not supported for this file type. You can download it instead.
      </div>
    )
  }

  return (
    <>
      <div className="modal d-block" tabIndex={-1} role="dialog" aria-modal="true" aria-label="File preview" onClick={onClose}>
        <div className="modal-dialog modal-xl modal-fullscreen-md-down modal-dialog-scrollable" onClick={(e) => e.stopPropagation()}>
          <div className="modal-content">
            <div className="modal-header">
              <h2 className="modal-title h5 text-truncate">{doc.fileName}</h2>
              <button type="button" className="btn-close" aria-label="Close" onClick={onClose} />
            </div>
            <div className="modal-body">{body}</div>
            <div className="modal-footer">
              {url && (
                <button className="btn btn-primary" onClick={() => onDownload(doc)}>Download</button>
              )}
              <button className="btn btn-secondary" onClick={onClose}>Close</button>
            </div>
          </div>
        </div>
      </div>
      <div className="modal-backdrop show" />
    </>
  )
}
