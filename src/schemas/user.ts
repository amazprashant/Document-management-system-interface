import { z } from 'zod'

export const createUserSchema = z.object({
  username: z
    .string()
    .trim()
    .min(3, 'Username must be at least 3 characters')
    .regex(/^[a-zA-Z0-9_.-]+$/, 'Only letters, numbers, _ . - allowed'),
  password: z.string().min(6, 'Password must be at least 6 characters'),
})

export type CreateUserForm = z.infer<typeof createUserSchema>
