import { z } from 'zod'

// ---------- Form schemas ----------

export const mobileSchema = z.object({
  mobile_number: z
    .string()
    .trim()
    .regex(/^\d{10}$/, 'Enter a valid 10-digit mobile number'),
})

export const otpSchema = z.object({
  otp: z
    .string()
    .trim()
    .regex(/^\d{4,6}$/, 'Enter the OTP you received'),
})

export type MobileForm = z.infer<typeof mobileSchema>
export type OtpForm = z.infer<typeof otpSchema>

// ---------- Request payload schemas ----------
// Validate what we actually send to the API.

export const generateOtpPayloadSchema = mobileSchema

export const validateOtpPayloadSchema = z.object({
  mobile_number: mobileSchema.shape.mobile_number,
  otp: otpSchema.shape.otp,
})

// ---------- Response schemas (loose) ----------
// The Postman collection has no sample responses, so only the fields we
// depend on are checked. Unknown extra fields are allowed through.

export const generateOtpResponseSchema = z.looseObject({
  status: z.boolean().optional(),
  message: z.string().optional(),
})

export const validateOtpResponseSchema = z
  .looseObject({
    status: z.boolean().optional(),
    message: z.string().optional(),
    token: z.string().optional(),
    data: z.looseObject({ token: z.string().optional() }).optional(),
  })
  .refine((res) => Boolean(res.token ?? res.data?.token), {
    message: 'Token missing from response',
  })

export type ValidateOtpResponse = z.infer<typeof validateOtpResponseSchema>