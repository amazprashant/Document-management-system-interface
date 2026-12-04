import { Controller, useForm, type Resolver } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import TagInput from './TagInput'
import { MAJOR_HEADS, MINOR_HEADS } from '../constants/categories'
import { emptyFilters, searchFormSchema, type SearchFormValues } from '../schemas/search'

interface Props {
  onSearch: (filters: SearchFormValues) => void
  loading?: boolean
}

export default function SearchForm({ onSearch, loading }: Props) {
  const {
    register,
    control,
    handleSubmit,
    watch,
    setValue,
    reset,
    formState: { errors },
  } = useForm<SearchFormValues>({
    resolver: zodResolver(searchFormSchema) as unknown as Resolver<SearchFormValues>,
    defaultValues: emptyFilters,
  })

  const major = watch('major_head')
  const minors = major ? MINOR_HEADS[major] : []

  const clear = () => {
    reset(emptyFilters)
    onSearch(emptyFilters)
  }

  return (
    <form onSubmit={handleSubmit(onSearch)} noValidate className="card card-outline card-primary mb-3">
      <div className="card-header"><h3 className="card-title">Filters</h3></div>
      <div className="card-body">
      <div className="row g-3">
        <div className="col-sm-6 col-lg-3">
          <label htmlFor="s-major" className="form-label">Category</label>
          <select
            id="s-major"
            className="form-select"
            {...register('major_head', { onChange: () => setValue('minor_head', '') })}
          >
            <option value="">All</option>
            {MAJOR_HEADS.map((m) => <option key={m}>{m}</option>)}
          </select>
        </div>
        <div className="col-sm-6 col-lg-3">
          <label htmlFor="s-minor" className="form-label">
            {major === 'Professional' ? 'Department' : 'Name'}
          </label>
          <select
            id="s-minor"
            disabled={!major}
            className={`form-select ${errors.minor_head ? 'is-invalid' : ''}`}
            {...register('minor_head')}
          >
            <option value="">All</option>
            {minors.map((m) => <option key={m}>{m}</option>)}
          </select>
          <div className="invalid-feedback">{errors.minor_head?.message}</div>
        </div>
        <div className="col-sm-6 col-lg-3">
          <label htmlFor="s-from" className="form-label">From date</label>
          <input id="s-from" type="date" className="form-control" {...register('from_date')} />
        </div>
        <div className="col-sm-6 col-lg-3">
          <label htmlFor="s-to" className="form-label">To date</label>
          <input
            id="s-to"
            type="date"
            className={`form-control ${errors.to_date ? 'is-invalid' : ''}`}
            {...register('to_date')}
          />
          <div className="invalid-feedback">{errors.to_date?.message}</div>
        </div>
        <div className="col-12">
          <label className="form-label">Tags</label>
          <Controller
            control={control}
            name="tags"
            render={({ field }) => <TagInput value={field.value} onChange={field.onChange} />}
          />
        </div>
      </div>
      </div>
      <div className="card-footer d-grid d-sm-flex gap-2">
        <button className="btn btn-primary" disabled={loading}>
          <i className="bi bi-search me-1" aria-hidden="true" />
          {loading ? 'Searching…' : 'Search'}
        </button>
        <button type="button" className="btn btn-outline-secondary" onClick={clear}>
          Clear
        </button>
      </div>
    </form>
  )
}
