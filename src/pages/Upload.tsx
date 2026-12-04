import { useState } from 'react'
import { Controller, useForm, type Resolver } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { useMutation, useQueryClient } from '@tanstack/react-query'
import TagInput from '../components/TagInput'
import { uploadDocument } from '../api/documents'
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
  const qc = useQueryClient()
  const [success, setSuccess] = useState(false)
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
  const minors = major ? MINOR_HEADS[major] : []

  const mutation = useMutation({
    mutationFn: (v: UploadFormValues) =>
      uploadDocument(v.file, {
        major_head: v.major_head,
        minor_head: v.minor_head,
        document_date: toApiDate(v.document_date),
        document_remarks: v.document_remarks,
        tags: v.tags.map((tag_name) => ({ tag_name })),
        user_id: userStorage.get() ?? 'unknown',
      }),
    onSuccess: () => {
      setSuccess(true)
      reset(defaults)
      qc.invalidateQueries({ queryKey: ['tags'] })
    },
  })

  const onSubmit = (v: UploadFormValues) => {
    setSuccess(false)
    mutation.mutate(v)
  }

  const cls = (name: keyof FormInput) => `form-control ${errors[name] ? 'is-invalid' : ''}`

  return (
    <div style={{ maxWidth: 640 }}>
      <h1 className="h4 mb-3">Upload document</h1>
      {success && <div className="alert alert-success py-2">Document uploaded successfully.</div>}
      {mutation.isError && (
        <div className="alert alert-danger py-2">
          {mutation.error instanceof Error ? mutation.error.message : 'Upload failed'}
        </div>
      )}

      <form onSubmit={handleSubmit(onSubmit)} noValidate>
        <div className="mb-3">
          <label htmlFor="date" className="form-label">Document date</label>
          <input id="date" type="date" className={cls('document_date')} {...register('document_date')} />
          <div className="invalid-feedback">{errors.document_date?.message}</div>
        </div>

        <div className="row">
          <div className="col-sm-6 mb-3">
            <label htmlFor="major" className="form-label">Category</label>
            <select
              id="major"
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
          <div className="col-sm-6 mb-3">
            <label htmlFor="minor" className="form-label">
              {major === 'Professional' ? 'Department' : 'Name'}
            </label>
            <select
              id="minor"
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

        <div className="mb-3">
          <label className="form-label">Tags</label>
          <Controller
            control={control}
            name="tags"
            render={({ field }) => <TagInput value={field.value} onChange={field.onChange} />}
          />
        </div>

        <div className="mb-3">
          <label htmlFor="remarks" className="form-label">Remarks</label>
          <textarea id="remarks" rows={3} className={cls('document_remarks')} {...register('document_remarks')} />
          <div className="invalid-feedback">{errors.document_remarks?.message}</div>
        </div>

        <div className="mb-3">
          <label htmlFor="file" className="form-label">File (PDF or image)</label>
          <Controller
            control={control}
            name="file"
            render={({ field }) => (
              <input
                id="file"
                type="file"
                accept="application/pdf,image/*"
                className={cls('file')}
                onChange={(e) => field.onChange(e.target.files?.[0])}
              />
            )}
          />
          <div className="invalid-feedback">{errors.file?.message as string | undefined}</div>
        </div>

        <button className="btn btn-primary" disabled={mutation.isPending}>
          {mutation.isPending ? 'Uploading…' : 'Upload'}
        </button>
      </form>
    </div>
  )
}
