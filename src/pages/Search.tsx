import { useState } from 'react'
import Pagination from '../components/Pagination'
import SearchForm from '../components/SearchForm'
import { useSearch } from '../hooks/useSearch'
import { PAGE_SIZE, type SearchFormValues } from '../schemas/search'

export default function Search() {
  const [filters, setFilters] = useState<SearchFormValues | null>(null)
  const [page, setPage] = useState(0)
  const { data, isFetching, isError, error } = useSearch(filters, page)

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

      {data && (
        <>
          {data.rows.length === 0 ? (
            <p className="text-muted">No documents found.</p>
          ) : (
            <div className="table-responsive">
              <table className="table table-hover align-middle">
                <thead>
                  <tr>
                    <th>File</th>
                    <th>Category</th>
                    <th>Date</th>
                    <th>Tags</th>
                    <th>Remarks</th>
                  </tr>
                </thead>
                <tbody>
                  {data.rows.map((r) => (
                    <tr key={r.id}>
                      <td>{r.fileName}</td>
                      <td>{[r.majorHead, r.minorHead].filter(Boolean).join(' / ')}</td>
                      <td>{r.documentDate}</td>
                      <td>
                        {r.tags.map((t) => (
                          <span key={t} className="badge text-bg-secondary me-1">{t}</span>
                        ))}
                      </td>
                      <td>{r.remarks}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
          <Pagination page={page} pageSize={PAGE_SIZE} total={data.total} onChange={setPage} />
        </>
      )}
    </div>
  )
}
