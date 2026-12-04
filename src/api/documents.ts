import { post } from './client'
import { uploadPayloadSchema, type UploadPayload } from '../schemas/upload'

export function uploadDocument(file: File, payload: UploadPayload) {
  const data = uploadPayloadSchema.parse(payload)
  const form = new FormData()
  form.append('file', file)
  form.append('data', JSON.stringify(data))
  return post('saveDocumentEntry', form)
}
