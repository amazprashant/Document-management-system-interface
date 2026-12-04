import { describe, expect, it } from 'vitest'
import { toApiDate } from './date'
import { apiDateToIso, matchesFilters } from './filters'
import { fileNameFromUrl, getFileKind } from './file'
import { uniqueName } from './zipNames'
import { emptyFilters, type DocumentRow } from '../schemas/search'

const row: DocumentRow = {
  id: '1', fileName: 'a.pdf', fileUrl: null, majorHead: 'Professional', minorHead: 'HR',
  documentDate: '15-03-2024', remarks: '', uploadedBy: '', tags: ['Invoice', '2024'],
}

describe('dates', () => {
  it('toApiDate converts ISO to DD-MM-YYYY', () => expect(toApiDate('2024-02-12')).toBe('12-02-2024'))
  it('apiDateToIso converts back, and rejects other formats', () => {
    expect(apiDateToIso('12-02-2024')).toBe('2024-02-12')
    expect(apiDateToIso('2024-02-12')).toBeNull()
  })
})

describe('matchesFilters', () => {
  it('matches empty filters', () => expect(matchesFilters(emptyFilters, row)).toBe(true))
  it('filters by category and department', () => {
    expect(matchesFilters({ ...emptyFilters, major_head: 'Professional', minor_head: 'HR' }, row)).toBe(true)
    expect(matchesFilters({ ...emptyFilters, major_head: 'Personal' }, row)).toBe(false)
  })
  it('requires all tags, case-insensitively', () => {
    expect(matchesFilters({ ...emptyFilters, tags: ['invoice', '2024'] }, row)).toBe(true)
    expect(matchesFilters({ ...emptyFilters, tags: ['invoice', 'nope'] }, row)).toBe(false)
  })
  it('filters by date range (inclusive)', () => {
    expect(matchesFilters({ ...emptyFilters, from_date: '2024-03-15', to_date: '2024-03-15' }, row)).toBe(true)
    expect(matchesFilters({ ...emptyFilters, from_date: '2024-03-16' }, row)).toBe(false)
    expect(matchesFilters({ ...emptyFilters, to_date: '2024-03-14' }, row)).toBe(false)
  })
})

describe('getFileKind', () => {
  it.each([
    ['a.pdf', 'pdf'], ['A.PDF', 'pdf'], ['a.png', 'image'], ['x/a.jpeg?v=1', 'image'], ['a.docx', 'other'], ['noext', 'other'],
  ])('%s -> %s', (name, kind) => expect(getFileKind(name)).toBe(kind))
})

describe('fileNameFromUrl', () => {
  it.each([
    ['https://x/y/a.png?X-Amz=1&b=2', 'a.png'],
    ['https://x/y/my%20file.pdf#page=2', 'my file.pdf'],
    ['a.pdf', 'a.pdf'],
    ['https://x/y/', ''],
  ])('%s -> %s', (url, name) => expect(fileNameFromUrl(url)).toBe(name))
})

describe('uniqueName', () => {
  it('suffixes duplicates', () => {
    const used = new Set<string>()
    expect([uniqueName('a.pdf', used), uniqueName('a.pdf', used), uniqueName('a.pdf', used)]).toEqual(['a.pdf', 'a (1).pdf', 'a (2).pdf'])
  })
  it('handles names without an extension', () => {
    const used = new Set<string>()
    expect([uniqueName('readme', used), uniqueName('readme', used)]).toEqual(['readme', 'readme (1)'])
  })
})
