import { z } from 'zod'
import { MAJOR_HEADS, MINOR_HEADS, type MajorHead } from '../constants/categories'

export const MAX_FILE_SIZE = 10 * 1024 * 1024 // 10 MB
export const ALLOWED_EXTENSIONS = ['pdf', 'png', 'jpg', 'jpeg', 'gif', 'webp']

export function validateFile(file: File | undefined): string | null {
  if (!file) return 'Please choose a file'
  const ext = file.name.split('.').pop()?.toLowerCase() ?? ''
  const okType = file.type === 'application/pdf' || file.type.startsWith('image/')
  if (!okType || !ALLOWED_EXTENSIONS.includes(ext)) {
    return 'Only PDF and image files (png, jpg, jpeg, gif, webp) are allowed'
  }
  if (file.size > MAX_FILE_SIZE) return 'File must be 10 MB or smaller'
  return null
}

export const uploadFormSchema = z
  .object({
    document_date: z.string().min(1, 'Select a date'),
    major_head: z.enum(MAJOR_HEADS, { error: 'Select a category' }),
    minor_head: z.string().min(1, 'Select a name / department'),
    tags: z.array(z.string().min(1)),
    document_remarks: z.string().trim().max(500, 'Max 500 characters'),
    file: z.custom<File>((f) => f instanceof File, 'Please choose a file').superRefine((f, ctx) => {
      const msg = validateFile(f)
      if (msg) ctx.addIssue({ code: 'custom', message: msg })
    }),
  })
  .refine((v) => MINOR_HEADS[v.major_head as MajorHead]?.includes(v.minor_head), {
    path: ['minor_head'],
    message: 'Invalid selection for this category',
  })

export type UploadFormValues = z.infer<typeof uploadFormSchema>

/** Payload sent in the multipart `data` field. */
export const uploadPayloadSchema = z.object({
  major_head: z.string().min(1),
  minor_head: z.string().min(1),
  document_date: z.string().regex(/^\d{2}-\d{2}-\d{4}$/),
  document_remarks: z.string(),
  tags: z.array(z.object({ tag_name: z.string().min(1) })),
  user_id: z.string().min(1),
})
export type UploadPayload = z.infer<typeof uploadPayloadSchema>
