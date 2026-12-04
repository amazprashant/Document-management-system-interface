import { post } from './client'

// Response shapes are not documented in the Postman collection.
// Kept loose here; tightened with Zod once real responses are known.
export interface GenerateOtpResponse {
  status?: boolean
  message?: string
  [key: string]: unknown
}

export interface ValidateOtpResponse {
  status?: boolean
  message?: string
  data?: { token?: string; [key: string]: unknown }
  token?: string
  [key: string]: unknown
}

export function generateOtp(mobileNumber: string) {
  return post<GenerateOtpResponse>(
    'generateOTP',
    { mobile_number: mobileNumber },
    { auth: false },
  )
}

export function validateOtp(mobileNumber: string, otp: string) {
  return post<ValidateOtpResponse>(
    'validateOTP',
    { mobile_number: mobileNumber, otp },
    { auth: false },
  )
}

/** Pull the token out of the validateOTP response, wherever the API puts it. */
export function extractToken(res: ValidateOtpResponse): string | null {
  return res.data?.token ?? res.token ?? null
}
