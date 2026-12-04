import { describe, expect, it } from 'vitest'
import { MAX_FILE_SIZE, uploadFormSchema, uploadPayloadSchema, validateFile } from './upload'

const file = (name: string, type: string, size = 100) => {
  const f = new File(['x'], name, { type })
  Object.defineProperty(f, 'size', { value: size })
  return f
}

describe('validateFile', () => {
  it('requires a file', () => expect(validateFile(undefined)).toMatch(/choose a file/i))
  it('accepts a PDF', () => expect(validateFile(file('a.pdf', 'application/pdf'))).toBeNull())
  it.each([
    ['a.png', 'image/png'],
    ['a.JPG', 'image/jpeg'],
    ['a.webp', 'image/webp'],
  ])('accepts image %s', (name, type) => expect(validateFile(file(name, type))).toBeNull())
  it.each([
    ['a.docx', 'application/vnd.openxmlformats-officedocument.wordprocessingml.document'],
    ['a.txt', 'text/plain'],
    ['a.exe', 'application/octet-stream'],
  ])('rejects %s', (name, type) => expect(validateFile(file(name, type))).toMatch(/only pdf/i))
  it('rejects a mismatched extension (image type, .exe name)', () => {
    expect(validateFile(file('a.exe', 'image/png'))).not.toBeNull()
  })
  it('rejects files over the size limit', () => {
    expect(validateFile(file('a.pdf', 'application/pdf', MAX_FILE_SIZE + 1))).toMatch(/10 MB/)
  })
  it('accepts a file exactly at the limit', () => {
    expect(validateFile(file('a.pdf', 'application/pdf', MAX_FILE_SIZE))).toBeNull()
  })
})

describe('uploadFormSchema', () => {
  const valid = {
    document_date: '2024-02-12',
    major_head: 'Professional',
    minor_head: 'HR',
    tags: ['rmc'],
    document_remarks: 'ok',
    file: file('a.pdf', 'application/pdf'),
  }

  it('accepts valid data', () => expect(uploadFormSchema.safeParse(valid).success).toBe(true))
  it('requires a date', () => {
    expect(uploadFormSchema.safeParse({ ...valid, document_date: '' }).success).toBe(false)
  })
  it('rejects a minor head that does not belong to the category', () => {
    const r = uploadFormSchema.safeParse({ ...valid, major_head: 'Personal', minor_head: 'HR' })
    expect(r.success).toBe(false)
    expect(r.error?.issues[0].path).toEqual(['minor_head'])
  })
  it('rejects a disallowed file', () => {
    const r = uploadFormSchema.safeParse({ ...valid, file: file('a.txt', 'text/plain') })
    expect(r.success).toBe(false)
  })
  it('rejects remarks over 500 chars', () => {
    expect(uploadFormSchema.safeParse({ ...valid, document_remarks: 'x'.repeat(501) }).success).toBe(false)
  })
})

describe('uploadPayloadSchema', () => {
  const payload = {
    major_head: 'Personal',
    minor_head: 'John',
    document_date: '12-02-2024',
    document_remarks: '',
    tags: [{ tag_name: 'a' }],
    user_id: '9876543210',
  }
  it('accepts a DD-MM-YYYY date', () => expect(uploadPayloadSchema.safeParse(payload).success).toBe(true))
  it('rejects an ISO date', () => {
    expect(uploadPayloadSchema.safeParse({ ...payload, document_date: '2024-02-12' }).success).toBe(false)
  })
})
