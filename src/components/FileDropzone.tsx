import { useEffect, useRef, useState, type DragEvent } from 'react'
import { MAX_FILE_SIZE, validateFile } from '../schemas/upload'
import { formatSize, getFileKind } from '../utils/file'

interface Props {
  id: string
  value: File | undefined
  onChange: (file: File | undefined) => void
  error?: string
}

export default function FileDropzone({ id, value, onChange, error }: Props) {
  const inputRef = useRef<HTMLInputElement>(null)
  const [dragging, setDragging] = useState(false)
  const [thumb, setThumb] = useState<{ file: File; url: string } | null>(null)

  const kind = value ? getFileKind(value.name) : null
  const message = (value ? validateFile(value) : null) ?? error

  // Thumbnail for images, read asynchronously; only shown if it belongs to the current file.
  useEffect(() => {
    if (!value || kind !== 'image') return
    let cancelled = false
    const reader = new FileReader()
    reader.onload = () => {
      if (!cancelled) setThumb({ file: value, url: String(reader.result) })
    }
    reader.readAsDataURL(value)
    return () => {
      cancelled = true
    }
  }, [value, kind])
  const thumbUrl = thumb && thumb.file === value ? thumb.url : null

  const pick = (file: File | undefined) => onChange(file)

  const clear = () => {
    if (inputRef.current) inputRef.current.value = '' // allow re-selecting the same file
    onChange(undefined)
  }

  const onDrop = (e: DragEvent) => {
    e.preventDefault()
    setDragging(false)
    pick(e.dataTransfer.files?.[0])
  }

  return (
    <div>
      <input
        ref={inputRef}
        id={id}
        aria-required="true"
        type="file"
        accept="application/pdf,image/*"
        className="visually-hidden"
        onChange={(e) => pick(e.target.files?.[0])}
      />

      {!value ? (
        <div
          role="button"
          tabIndex={0}
          className={`dropzone ${dragging ? 'dragging' : ''} ${message ? 'invalid' : ''}`}
          onClick={() => inputRef.current?.click()}
          onKeyDown={(e) => (e.key === 'Enter' || e.key === ' ') && (e.preventDefault(), inputRef.current?.click())}
          onDragOver={(e) => {
            e.preventDefault()
            setDragging(true)
          }}
          onDragLeave={() => setDragging(false)}
          onDrop={onDrop}
        >
          <i className="bi bi-cloud-arrow-up dropzone-icon" aria-hidden="true" />
          <div className="fw-semibold">Drag &amp; drop a file here</div>
          <div className="text-secondary small">or click to browse</div>
          <div className="text-secondary small mt-2">PDF or image · max {MAX_FILE_SIZE / 1024 / 1024} MB</div>
        </div>
      ) : (
        <div className={`file-chip ${message ? 'invalid' : ''}`}>
          {thumbUrl ? (
            <img src={thumbUrl} alt="" className="file-thumb" />
          ) : (
            <span className="file-thumb file-thumb-icon">
              <i className={`bi ${kind === 'pdf' ? 'bi-file-earmark-pdf text-danger' : 'bi-file-earmark'}`} aria-hidden="true" />
            </span>
          )}
          <div className="flex-grow-1 min-w-0">
            <div className="text-truncate fw-semibold" title={value.name}>{value.name}</div>
            <div className="text-secondary small">{formatSize(value.size)}</div>
          </div>
          <button type="button" className="btn btn-sm btn-outline-secondary" onClick={clear} aria-label="Remove file">
            <i className="bi bi-x-lg" aria-hidden="true" />
          </button>
        </div>
      )}

      {message && <div className="text-danger small mt-2" role="alert">{message}</div>}
    </div>
  )
}
