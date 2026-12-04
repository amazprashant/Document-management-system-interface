import { useEffect } from 'react'

export const MESSAGE_TIMEOUT_MS = 3000

/** Calls `clear` once `value` has been truthy for `ms` (default 3 s). */
export function useAutoClear(value: unknown, clear: () => void, ms = MESSAGE_TIMEOUT_MS) {
  useEffect(() => {
    if (!value) return
    const id = setTimeout(clear, ms)
    return () => clearTimeout(id)
  }, [value, clear, ms])
}
