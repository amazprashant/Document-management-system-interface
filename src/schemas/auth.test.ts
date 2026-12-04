import { describe, expect, it } from 'vitest'
import { mobileSchema, otpSchema, validateOtpResponseSchema } from './auth'

describe('mobileSchema', () => {
  it('accepts a 10-digit number', () => {
    expect(mobileSchema.safeParse({ mobile_number: '9876543210' }).success).toBe(true)
  })
  it('trims whitespace', () => {
    expect(mobileSchema.parse({ mobile_number: ' 9876543210 ' }).mobile_number).toBe('9876543210')
  })
  it.each(['', '12345', '98765432101', '98765abcde', '+919876543210'])('rejects %j', (v) => {
    expect(mobileSchema.safeParse({ mobile_number: v }).success).toBe(false)
  })
})

describe('otpSchema', () => {
  it('accepts 4-6 digit codes', () => {
    for (const otp of ['1234', '12345', '123456']) {
      expect(otpSchema.safeParse({ otp }).success).toBe(true)
    }
  })
  it.each(['', '123', '1234567', 'abcd'])('rejects %j', (otp) => {
    expect(otpSchema.safeParse({ otp }).success).toBe(false)
  })
})

describe('validateOtpResponseSchema', () => {
  it('finds a top-level token', () => {
    expect(validateOtpResponseSchema.safeParse({ token: 'abc' }).success).toBe(true)
  })
  it('finds a nested data.token', () => {
    expect(validateOtpResponseSchema.safeParse({ data: { token: 'abc' } }).success).toBe(true)
  })
  it('keeps unknown fields', () => {
    expect(validateOtpResponseSchema.parse({ token: 'abc', extra: 1 })).toMatchObject({ extra: 1 })
  })
  it('rejects a response without a token', () => {
    expect(validateOtpResponseSchema.safeParse({ status: true }).success).toBe(false)
  })
})
