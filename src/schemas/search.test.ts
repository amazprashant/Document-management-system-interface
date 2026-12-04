import { describe, expect, it } from 'vitest'
import { emptyFilters, normalizeSearch, searchFormSchema } from './search'

describe('searchFormSchema date range', () => {
  it('accepts from <= to', () => {
    expect(searchFormSchema.safeParse({ ...emptyFilters, from_date: '2024-01-01', to_date: '2024-01-31' }).success).toBe(true)
  })
  it('accepts a single open-ended bound', () => {
    expect(searchFormSchema.safeParse({ ...emptyFilters, from_date: '2024-01-01' }).success).toBe(true)
    expect(searchFormSchema.safeParse({ ...emptyFilters, to_date: '2024-01-01' }).success).toBe(true)
  })
  it('rejects from after to, on the "to" field', () => {
    const r = searchFormSchema.safeParse({ ...emptyFilters, from_date: '2024-02-01', to_date: '2024-01-01' })
    expect(r.success).toBe(false)
    expect(r.error?.issues[0].path).toEqual(['to_date'])
  })
  it('rejects a minor head without a matching category', () => {
    expect(searchFormSchema.safeParse({ ...emptyFilters, minor_head: 'HR' }).success).toBe(false)
    expect(searchFormSchema.safeParse({ ...emptyFilters, major_head: 'Professional', minor_head: 'HR' }).success).toBe(true)
  })
})

describe('normalizeSearch', () => {
  it('handles a DataTables-style response', () => {
    const r = normalizeSearch({
      recordsFiltered: 42,
      data: [{ document_id: 7, file_name: 'a.pdf', file_url: 'https://x/a.pdf', major_head: 'Personal', tags: [{ tag_name: 'x' }, 'y'] }],
    })
    expect(r.total).toBe(42)
    expect(r.rows[0]).toMatchObject({ id: '7', fileName: 'a.pdf', fileUrl: 'https://x/a.pdf', tags: ['x', 'y'] })
  })
  it('handles a bare array and falls back to the URL for the file name', () => {
    const r = normalizeSearch([{ file_path: 'https://x/files/b.png' }])
    expect(r.total).toBe(1)
    expect(r.rows[0].fileName).toBe('b.png')
  })
  it('strips S3 presigned query params from the file name', () => {
    const url =
      'https://bucket.s3.ap-south-1.amazonaws.com/71a0b5b7-f5df-4e2d-a1e8-b2d95b659b42.png?X-Amz-Expires=1800&X-Amz-Signature=abc'
    const r = normalizeSearch([{ file_url: url }])
    expect(r.rows[0].fileName).toBe('71a0b5b7-f5df-4e2d-a1e8-b2d95b659b42.png')
    expect(r.rows[0].fileUrl).toBe(url) // the full signed URL is kept for preview/download
  })
  it('throws on an unexpected shape', () => {
    expect(() => normalizeSearch('nope')).toThrow()
  })
})
