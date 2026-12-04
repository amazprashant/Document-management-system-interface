import { post } from './client'
import {
  generateOtpPayloadSchema,
  generateOtpResponseSchema,
  validateOtpPayloadSchema,
  validateOtpResponseSchema,
  type ValidateOtpResponse,
} from '../schemas/auth'

export function generateOtp(mobileNumber: string) {
  const payload = generateOtpPayloadSchema.parse({ mobile_number: mobileNumber })
  return post('generateOTP', payload, { auth: false, schema: generateOtpResponseSchema })
}

export function validateOtp(mobileNumber: string, otp: string) {
  const payload = validateOtpPayloadSchema.parse({ mobile_number: mobileNumber, otp })
  return post('validateOTP', payload, { auth: false, schema: validateOtpResponseSchema })
}

/** Pull the token out of the validateOTP response, wherever the API puts it. */
export function extractToken(res: ValidateOtpResponse): string | null {
  return res.data?.token ?? res.token ?? null
}
