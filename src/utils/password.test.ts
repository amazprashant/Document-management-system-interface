import { describe, expect, it } from 'vitest'
import { passwordStrength } from './password'

describe('passwordStrength', () => {
  it.each([
    ['', 0, ''],
    ['abc', 1, 'Weak'],
    ['abcdef', 1, 'Weak'],
    ['abcdefghij', 2, 'Fair'],
    ['Abcdefghij', 3, 'Strong'],
    ['Abcdef1!', 3, 'Strong'],
  ])('%j -> %d %s', (pw, score, label) => {
    expect(passwordStrength(pw)).toEqual({ score, label })
  })
})
