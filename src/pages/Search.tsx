import { useState } from 'react'
import PreviewModal from '../components/PreviewModal'
import ResultsList from '../components/ResultsList'
import Pagination from '../components/Pagination'
import SearchForm from '../components/SearchForm'
import { useSearch } from '../hooks/useSearch'
import { fetchFileBlob } from '../api/files'
import { saveBlob } from '../utils/file'
import { buildZip } from '../utils/zip'
import { PAGE_SIZE, type DocumentRow, type SearchFormValues } from '../schemas/search'

export default function Search() {
  const [filters, setFilters] = useState<SearchFormValues | null>(null)
  const [page, setPage] = useState(0)
  const [preview, setPreview] = useState<DocumentRow | null>(null)
  const [busyId, setBusyId] = useState<string | null>(null)
  const [zipping, setZipping] = useState(false)
  const [notice, setNotice] = useState<{ type: 'danger' | 'warning'; text: string } | null>(null)
  const { data, isFetching, isError, error } = useSearch(filters, page)

  const downloadOne = async (doc: DocumentRow) => {
    if (!doc.fileUrl) return
    setBusyId(doc.id)
    setNotice(null)
    try {
      saveBlob(await fetchFileBlob(doc.fileUrl), doc.fileName)
    } catch (err) {
      setNotice({ type: 'danger', text: err instanceof Error ? err.message : 'Download failed' })
    } finally {
      setBusyId(null)
    }
  }

  const downloadAll = async () => {
    if (!data) return
    setZipping(true)
    setNotice(null)
    try {
      const { blob, failed } = await buildZip(data.rows)
      saveBlob(blob, 'documents.zip')
      if (failed.length) {
        setNotice({ type: 'warning', text: `Skipped ${failed.length} file(s): ${failed.join(', ')}` })
      }
    } catch (err) {
      setNotice({ type: 'danger', text: err instanceof Error ? err.message : 'ZIP failed' })
    } finally {
      setZipping(false)
    }
  }

  const onSearch = (f: SearchFormValues) => {
    setPage(0)
    setFilters(f)
  }

  return (
    <div>
      <h1 className="h4 mb-3">Search documents</h1>
      <SearchForm onSearch={onSearch} loading={isFetching} />

      {isError && (
        <div className="alert alert-danger">
          {error instanceof Error ? error.message : 'Search failed'}
        </div>
      )}

      {notice && <div className={`alert alert-${notice.type}`}>{notice.text}</div>}

      {data && (
        <>
          {data.rows.length === 0 ? (
            <p className="text-muted">No documents found.</p>
          ) : (
            <>
              <div className="d-flex justify-content-end mb-2">
                <button className="btn btn-success btn-sm" disabled={zipping} onClick={downloadAll}>
                  {zipping ? 'Preparing ZIP…' : `Download all as ZIP (${data.rows.length})`}
                </button>
              </div>
              <ResultsList rows={data.rows} busyId={busyId} onPreview={setPreview} onDownload={downloadOne} />
            </>
          )}
          <Pagination page={page} pageSize={PAGE_SIZE} total={data.total} onChange={setPage} />
        </>
      )}
      <PreviewModal doc={preview} onClose={() => setPreview(null)} onDownload={downloadOne} />
    </div>
  )
}
