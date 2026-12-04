import { z } from 'zod'
import { post, ApiError } from './client'
import { mockLatency } from './mock'
import { uploadPayloadSchema, type UploadPayload } from '../schemas/upload'

const uploadResponseSchema = z
  .looseObject({
    status: z.union([z.boolean(), z.string(), z.number()]).optional(),
    message: z.string().optional(),
  })
  .nullable()

export async function uploadDocument(file: File, payload: UploadPayload) {
  const data = uploadPayloadSchema.parse(payload)
  await mockLatency(0) // honours the "Simulate failure" switch so rollback can be tested
  const form = new FormData()
  form.append('file', file)
  form.append('data', JSON.stringify(data))
  const res = await post('saveDocumentEntry', form, { schema: uploadResponseSchema })
  if (res && res.status === false) {
    throw new ApiError(res.message ?? 'Upload was rejected by the server', 200, res)
  }
  return res
}
