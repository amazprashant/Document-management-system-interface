import { useCallback, useEffect, useRef, useState } from 'react'
import { useQueryClient } from '@tanstack/react-query'
import Pagination from '../components/Pagination'
import PreviewModal from '../components/PreviewModal'
import ResultsList from '../components/ResultsList'
import SearchForm from '../components/SearchForm'
import { fetchFileBlob } from '../api/files'
import { useAutoClear } from '../hooks/useAutoClear'
import { useAddTag, useDeleteDocument } from '../hooks/useDocumentActions'
import { useOnlineStatus } from '../hooks/useOnlineStatus'
import { useSearch } from '../hooks/useSearch'
import { PAGE_SIZE, type DocumentRow, type SearchFormValues } from '../schemas/search'
import { friendlyError } from '../utils/errors'
import { saveBlob } from '../utils/file'
import { buildZipInWorker } from '../utils/zipClient'

type Notice = { type: 'danger' | 'warning'; text: string }

export default function Search() {
  const qc = useQueryClient()
  const online = useOnlineStatus()
  const [filters, setFilters] = useState<SearchFormValues | null>(null)
  const [page, setPage] = useState(0)
  const [pageSize, setPageSize] = useState(PAGE_SIZE)
  const [useMock, setUseMock] = useState(false)
  const [preview, setPreview] = useState<DocumentRow | null>(null)
  const [busyId, setBusyId] = useState<string | null>(null)
  const [zipProgress, setZipProgress] = useState<{ done: number; total: number } | null>(null)
  const [notice, setNotice] = useState<Notice | null>(null)

  const { data, isFetching, isError, error } = useSearch(filters, page, pageSize, useMock)
  useAutoClear(notice, useCallback(() => setNotice(null), []))
  const deleteMut = useDeleteDocument()
  const tagMut = useAddTag()

  // Back online: replace cached results with fresh ones.
  const wasOnline = useRef(online)
  useEffect(() => {
    if (online && !wasOnline.current) void qc.invalidateQueries({ queryKey: ['search'] })
    wasOnline.current = online
  }, [online, qc])

  const onSearch = (f: SearchFormValues) => {
    setPage(0)
    setFilters(f)
  }

  const downloadOne = async (doc: DocumentRow) => {
    if (!doc.fileUrl) return
    setBusyId(doc.id)
    setNotice(null)
    try {
      saveBlob(await fetchFileBlob(doc.fileUrl), doc.fileName)
    } catch (err) {
      setNotice({ type: 'danger', text: friendlyError(err) })
    } finally {
      setBusyId(null)
    }
  }

  const downloadAll = async () => {
    if (!data) return
    setZipProgress({ done: 0, total: data.rows.length })
    setNotice(null)
    try {
      const { blob, failed } = await buildZipInWorker(data.rows, (done, total) =>
        setZipProgress({ done, total }),
      )
      saveBlob(blob, 'documents.zip')
      if (failed.length) {
        setNotice({ type: 'warning', text: `Skipped ${failed.length} file(s): ${failed.join(', ')}` })
      }
    } catch (err) {
      setNotice({ type: 'danger', text: friendlyError(err) })
    } finally {
      setZipProgress(null)
    }
  }

  const deleteDoc = (doc: DocumentRow) => {
    if (!window.confirm(`Delete "${doc.fileName}"?`)) return
    setNotice(null)
    deleteMut.mutate(doc.id, {
      onError: (err) =>
        setNotice({ type: 'danger', text: `Delete failed, change rolled back. ${friendlyError(err)}` }),
    })
  }

  const addTag = (doc: DocumentRow, tag: string) => {
    setNotice(null)
    tagMut.mutate(
      { id: doc.id, tag },
      {
        onError: (err) =>
          setNotice({ type: 'danger', text: `Tag not saved, change rolled back. ${friendlyError(err)}` }),
      },
    )
  }

  const zipping = zipProgress !== null

  return (
    <div>
      <div className="d-flex justify-content-sm-end mb-2">
        <div className="form-check form-switch m-0">
          <input
            id="mock"
            type="checkbox"
            role="switch"
            className="form-check-input"
            checked={useMock}
            onChange={(e) => {
              setUseMock(e.target.checked)
              setPage(0)
            }}
          />
          <label htmlFor="mock" className="form-check-label small text-secondary">
            Use 1,500 mock rows (test virtualization)
          </label>
        </div>
      </div>

      <SearchForm onSearch={onSearch} loading={isFetching} />

      {!online && <div className="alert alert-warning py-2">You are offline.</div>}
      {data?.fromCache && (
        <div className="alert alert-info py-2">
          Offline, showing cached results
          {data.cachedAt ? ` saved ${new Date(data.cachedAt).toLocaleString()}` : ''}.
        </div>
      )}
      {isError && <div className="alert alert-danger">{friendlyError(error)}</div>}
      {notice && <div className={`alert alert-${notice.type}`}>{notice.text}</div>}

      {data && (
        <div className="card card-outline card-primary">
          <div className="card-header d-flex flex-wrap justify-content-between align-items-center gap-2">
            <h3 className="card-title m-0">
              Results <span className="badge text-bg-primary ms-1">{data.total}</span>
            </h3>
            <div className="toolbar-grow d-flex flex-wrap align-items-center gap-2">
              {!useMock && data.rows.length > 0 && (
                <>
                  <label htmlFor="psize" className="small text-muted m-0">Rows per page</label>
                  <select
                    id="psize"
                    className="form-select form-select-sm w-auto"
                    value={pageSize}
                    onChange={(e) => {
                      setPageSize(Number(e.target.value))
                      setPage(0)
                    }}
                  >
                    {[10, 25, 50, 100, 500].map((n) => <option key={n}>{n}</option>)}
                  </select>
                </>
              )}
              {data.rows.length > 0 && (
                <button className="btn btn-success btn-sm" disabled={zipping} onClick={downloadAll}>
                  <i className="bi bi-file-earmark-zip me-1" aria-hidden="true" />
                  {zipProgress
                    ? `Zipping ${zipProgress.done}/${zipProgress.total}…`
                    : `Download all as ZIP (${data.rows.length})`}
                </button>
              )}
            </div>
          </div>

          {data.rows.length === 0 ? (
            <div className="card-body text-muted">No documents found.</div>
          ) : (
            <div className="card-body p-0">
              <ResultsList
                rows={data.rows}
                busyId={busyId}
                onPreview={setPreview}
                onDownload={downloadOne}
                onDelete={deleteDoc}
                onAddTag={addTag}
              />
            </div>
          )}

          {!useMock && (
            <div className="card-footer py-2">
              <Pagination page={page} pageSize={pageSize} total={data.total} onChange={setPage} />
            </div>
          )}
        </div>
      )}
      <PreviewModal doc={preview} onClose={() => setPreview(null)} onDownload={downloadOne} />
    </div>
  )
}
