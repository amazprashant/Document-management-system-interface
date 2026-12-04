import { useCallback, useState } from 'react'
import { Controller, useForm, type Resolver } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import FileDropzone from '../components/FileDropzone'
import TagInput from '../components/TagInput'
import { useAutoClear } from '../hooks/useAutoClear'
import { useRecentUploads, useUploadDocument } from '../hooks/useUploadDocument'
import { friendlyError } from '../utils/errors'
import { userStorage } from '../api/client'
import { MAJOR_HEADS, MINOR_HEADS, type MajorHead } from '../constants/categories'
import { uploadFormSchema, type UploadFormValues } from '../schemas/upload'
import { toApiDate } from '../utils/date'

type FormInput = Omit<UploadFormValues, 'major_head' | 'file'> & {
  major_head: MajorHead | ''
  file: File | undefined
}

const defaults: FormInput = {
  document_date: '',
  major_head: '',
  minor_head: '',
  tags: [],
  document_remarks: '',
  file: undefined,
}

export default function Upload() {
  const [success, setSuccess] = useState(false)
  const [formKey, setFormKey] = useState(0) // remounting clears the native file input too
  const {
    register,
    control,
    handleSubmit,
    watch,
    setValue,
    reset,
    formState: { errors },
  } = useForm<FormInput, unknown, UploadFormValues>({
    resolver: zodResolver(uploadFormSchema) as unknown as Resolver<FormInput, unknown, UploadFormValues>,
    defaultValues: defaults,
  })

  const major = watch('major_head')
  const remarksLength = watch('document_remarks')?.length ?? 0
  const minors = major ? MINOR_HEADS[major] : []

  const mutation = useUploadDocument()
  const { data: recent } = useRecentUploads()
  const { reset: resetMutation } = mutation

  // success / failure messages disappear after 3 seconds
  useAutoClear(success, useCallback(() => setSuccess(false), []))
  useAutoClear(mutation.isError, resetMutation)

  // Optimistic: the document shows up below immediately and is rolled back if the request fails.
  const onSubmit = (v: UploadFormValues) => {
    setSuccess(false)
    mutation.mutate(
      {
        file: v.file,
        payload: {
          major_head: v.major_head,
          minor_head: v.minor_head,
          document_date: toApiDate(v.document_date),
          document_remarks: v.document_remarks,
          tags: v.tags.map((tag_name) => ({ tag_name })),
          user_id: userStorage.get() ?? 'unknown',
        },
      },
      {
        onSuccess: () => {
          setSuccess(true)
          reset(defaults)
          setFormKey((k) => k + 1)
        },
      },
    )
  }

  const resetForm = () => {
    reset(defaults)
    setFormKey((k) => k + 1)
  }

  return (
    <div>
      {success && (
        <div className="alert alert-success py-2" role="status">
          <i className="bi bi-check-circle me-2" aria-hidden="true" />
          Document uploaded successfully.
        </div>
      )}
      {mutation.isError && (
        <div className="alert alert-danger py-2" role="alert">
          <i className="bi bi-exclamation-triangle me-2" aria-hidden="true" />
          Upload failed and was rolled back. {friendlyError(mutation.error)}
        </div>
      )}

      <form key={formKey} onSubmit={handleSubmit(onSubmit)} noValidate className="row g-3">
        {/* ---------- left: details ---------- */}
        <div className="col-xl-8">
          <div className="card card-outline card-primary h-100 mb-0">
            <div className="card-header">
              <h3 className="card-title"><i className="bi bi-card-text me-2 text-primary" aria-hidden="true" />Document details</h3>
            </div>
            <div className="card-body">
              <p className="required-note"><span className="text-danger">*</span> Required field</p>
              <div className="row g-3">
                <div className="col-md-4">
                  <label htmlFor="date" className="form-label required">Document date</label>
                  <div className="input-group has-validation">
                    <span className="input-group-text"><i className="bi bi-calendar3" aria-hidden="true" /></span>
                    <input id="date" type="date" aria-required="true" className={`form-control ${errors.document_date ? 'is-invalid' : ''}`} {...register('document_date')} />
                    <div className="invalid-feedback">{errors.document_date?.message}</div>
                  </div>
                </div>

                <div className="col-md-4">
                  <label htmlFor="major" className="form-label required">Category</label>
                  <div className="input-group has-validation">
                    <span className="input-group-text"><i className="bi bi-diagram-3" aria-hidden="true" /></span>
                    <select
                      id="major"
                      aria-required="true"
                      className={`form-select ${errors.major_head ? 'is-invalid' : ''}`}
                      {...register('major_head', {
                        onChange: () => setValue('minor_head', '', { shouldValidate: false }),
                      })}
                    >
                      <option value="">Select…</option>
                      {MAJOR_HEADS.map((m) => <option key={m}>{m}</option>)}
                    </select>
                    <div className="invalid-feedback">{errors.major_head?.message}</div>
                  </div>
                </div>

                <div className="col-md-4">
                  <label htmlFor="minor" className="form-label required">
                    {major === 'Professional' ? 'Department' : 'Name'}
                  </label>
                  <div className="input-group has-validation">
                    <span className="input-group-text">
                      <i className={`bi ${major === 'Professional' ? 'bi-building' : 'bi-person'}`} aria-hidden="true" />
                    </span>
                    <select
                      id="minor"
                      aria-required="true"
                      disabled={!major}
                      className={`form-select ${errors.minor_head ? 'is-invalid' : ''}`}
                      {...register('minor_head')}
                    >
                      <option value="">Select…</option>
                      {minors.map((m) => <option key={m}>{m}</option>)}
                    </select>
                    <div className="invalid-feedback">{errors.minor_head?.message}</div>
                  </div>
                </div>

                <div className="col-12">
                  <label className="form-label">Tags</label>
                  <Controller
                    control={control}
                    name="tags"
                    render={({ field }) => <TagInput value={field.value} onChange={field.onChange} />}
                  />
                  <div className="form-text">Press Enter to add a tag, or pick an existing one.</div>
                </div>

                <div className="col-12">
                  <label htmlFor="remarks" className="form-label">Remarks</label>
                  <textarea
                    id="remarks"
                    rows={4}
                    placeholder="Optional notes about this document"
                    className={`form-control ${errors.document_remarks ? 'is-invalid' : ''}`}
                    {...register('document_remarks')}
                  />
                  <div className="d-flex justify-content-between">
                    <div className="invalid-feedback d-block">{errors.document_remarks?.message}</div>
                    <div className={`form-text ms-auto ${remarksLength > 500 ? 'text-danger' : ''}`}>{remarksLength}/500</div>
                  </div>
                </div>
              </div>
            </div>
            <div className="card-footer d-grid d-sm-flex justify-content-sm-end gap-2">
              <button type="button" className="btn btn-outline-secondary" onClick={resetForm} disabled={mutation.isPending}>
                Reset
              </button>
              <button className="btn btn-primary" disabled={mutation.isPending}>
                <i className="bi bi-cloud-arrow-up me-1" aria-hidden="true" />
                {mutation.isPending ? 'Uploading…' : 'Upload'}
              </button>
            </div>
          </div>
        </div>

        {/* ---------- right: file + recent ---------- */}
        <div className="col-xl-4">
          <div className="card card-outline card-primary">
            <div className="card-header">
              <label htmlFor="file" className="card-title m-0 required">
                <i className="bi bi-paperclip me-2 text-primary" aria-hidden="true" />File (PDF or image)
              </label>
            </div>
            <div className="card-body">
              <Controller
                control={control}
                name="file"
                render={({ field }) => (
                  <FileDropzone
                    id="file"
                    value={field.value}
                    onChange={field.onChange}
                    error={errors.file?.message as string | undefined}
                  />
                )}
              />
            </div>
          </div>

          <div className="card card-outline card-secondary mb-0">
            <div className="card-header">
              <h3 className="card-title"><i className="bi bi-clock-history me-2 text-secondary" aria-hidden="true" />Recent uploads</h3>
            </div>
            {recent.length === 0 ? (
              <div className="card-body text-secondary small">Documents you upload will appear here.</div>
            ) : (
              <ul className="list-group list-group-flush">
                {recent.map((r) => (
                  <li key={r.id} className="list-group-item d-flex justify-content-between align-items-center gap-2">
                    <span className="text-break min-w-0">
                      {r.fileName}
                      <span className="d-block text-secondary small">{r.majorHead} / {r.minorHead}</span>
                    </span>
                    {r.pending ? (
                      <span className="badge text-bg-warning flex-none">Uploading…</span>
                    ) : (
                      <span className="badge text-bg-success flex-none">Saved</span>
                    )}
                  </li>
                ))}
              </ul>
            )}
          </div>
        </div>
      </form>
    </div>
  )
}
