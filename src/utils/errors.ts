import { ZodError } from 'zod'
import { ApiError } from '../api/client'

/** Turn any thrown value into a message that is safe to show a user. */
export function friendlyError(err: unknown): string {
  if (err instanceof ZodError) {
    return 'The data sent or received was not in the expected format. Please try again later.'
  }
  if (err instanceof ApiError) return err.message
  if (err instanceof TypeError) return 'Network error. Check your connection and try again.'
  if (err instanceof Error) return err.message
  return 'Something went wrong. Please try again.'
}
