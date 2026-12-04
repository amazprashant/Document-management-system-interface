import type { ZodType } from 'zod'

const BASE_URL = '/api/documentManagement'
export const TOKEN_KEY = 'dms_token'

export class ApiError extends Error {
  status: number
  data: unknown

  constructor(message: string, status: number, data?: unknown) {
    super(message)
    this.name = 'ApiError'
    this.status = status
    this.data = data
  }
}

export const tokenStorage = {
  get: () => localStorage.getItem(TOKEN_KEY),
  set: (token: string) => localStorage.setItem(TOKEN_KEY, token),
  clear: () => localStorage.removeItem(TOKEN_KEY),
}

export const USER_KEY = 'dms_user'
export const userStorage = {
  get: () => localStorage.getItem(USER_KEY),
  set: (id: string) => localStorage.setItem(USER_KEY, id),
  clear: () => localStorage.removeItem(USER_KEY),
}

interface PostOptions<T> {
  /** Send the stored token in the `token` header. Default: true. */
  auth?: boolean
  signal?: AbortSignal
  /** Validate the response at runtime; throws ZodError on mismatch. */
  schema?: ZodType<T>
}

/**
 * POST to the DMS API. Accepts a plain object (sent as JSON) or FormData
 * (sent as multipart; the browser sets the boundary, so no Content-Type).
 */
export async function post<T = unknown>(
  path: string,
  body: unknown,
  { auth = true, signal, schema }: PostOptions<T> = {},
): Promise<T> {
  const headers: Record<string, string> = {}
  const isForm = body instanceof FormData

  if (!isForm) headers['Content-Type'] = 'application/json'

  if (auth) {
    const token = tokenStorage.get()
    if (token) headers.token = token
  }

  const res = await fetch(`${BASE_URL}/${path}`, {
    method: 'POST',
    headers,
    body: isForm ? body : JSON.stringify(body),
    signal,
  })

  const text = await res.text()
  let data: unknown = null
  try {
    data = text ? JSON.parse(text) : null
  } catch {
    data = text
  }

  if (!res.ok) {
    const message =
      (data && typeof data === 'object' && 'message' in data
        ? String((data as { message: unknown }).message)
        : null) ?? `Request failed: ${res.status}`
    throw new ApiError(message, res.status, data)
  }

  return schema ? schema.parse(data) : (data as T)
}
