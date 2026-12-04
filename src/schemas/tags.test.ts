import { describe, expect, it } from 'vitest'
import { normalizeTags } from './tags'

describe('normalizeTags', () => {
  it('accepts strings', () => expect(normalizeTags(['a', 'b'])).toEqual(['a', 'b']))
  it('accepts objects and { data } wrappers', () => {
    expect(normalizeTags({ data: [{ tag_name: 'a' }, { label: 'b' }, { name: 'c' }] })).toEqual(['a', 'b', 'c'])
  })
  it('trims, drops blanks and dedupes', () => {
    expect(normalizeTags([' a ', 'a', '', { tag_name: '  ' }])).toEqual(['a'])
  })
  it('throws on a bad shape', () => expect(() => normalizeTags(123)).toThrow())
})
