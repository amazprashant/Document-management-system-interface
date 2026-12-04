import { act, renderHook } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { useAutoClear } from './useAutoClear'

beforeEach(() => vi.useFakeTimers())
afterEach(() => vi.useRealTimers())

describe('useAutoClear', () => {
  it('clears after 3 seconds, not before', () => {
    const clear = vi.fn()
    renderHook(() => useAutoClear('Saved', clear))
    act(() => vi.advanceTimersByTime(2999))
    expect(clear).not.toHaveBeenCalled()
    act(() => vi.advanceTimersByTime(1))
    expect(clear).toHaveBeenCalledTimes(1)
  })

  it('does nothing when there is no message', () => {
    const clear = vi.fn()
    renderHook(() => useAutoClear(null, clear))
    act(() => vi.advanceTimersByTime(10_000))
    expect(clear).not.toHaveBeenCalled()
  })

  it('restarts the timer when the message changes', () => {
    const clear = vi.fn()
    const { rerender } = renderHook(({ v }) => useAutoClear(v, clear), { initialProps: { v: 'a' } })
    act(() => vi.advanceTimersByTime(2000))
    rerender({ v: 'b' })
    act(() => vi.advanceTimersByTime(2000))
    expect(clear).not.toHaveBeenCalled()
    act(() => vi.advanceTimersByTime(1000))
    expect(clear).toHaveBeenCalledTimes(1)
  })
})
