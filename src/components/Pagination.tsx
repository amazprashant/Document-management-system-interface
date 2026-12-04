interface Props {
  page: number
  pageSize: number
  total: number
  onChange: (page: number) => void
}

export default function Pagination({ page, pageSize, total, onChange }: Props) {
  const pages = Math.max(1, Math.ceil(total / pageSize))
  return (
    <div className="d-flex flex-column flex-sm-row align-items-sm-center justify-content-between gap-2">
      <span className="text-muted small">
        Page {page + 1} of {pages} · {total} result{total === 1 ? '' : 's'}
      </span>
      <div className="btn-group">
        <button className="btn btn-outline-secondary btn-sm" disabled={page === 0} onClick={() => onChange(page - 1)}>
          Previous
        </button>
        <button className="btn btn-outline-secondary btn-sm" disabled={page + 1 >= pages} onClick={() => onChange(page + 1)}>
          Next
        </button>
      </div>
    </div>
  )
}
