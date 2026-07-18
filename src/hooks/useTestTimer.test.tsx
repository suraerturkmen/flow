import { act, renderHook } from '@testing-library/react'
import { type ReactNode } from 'react'
import { describe, expect, it, vi, beforeEach, afterEach } from 'vitest'
import { useTestSession, TestSessionProvider } from '@/state'
import { useTestTimer } from './useTestTimer'

function Wrapper({ children }: { children: ReactNode }) {
  return <TestSessionProvider>{children}</TestSessionProvider>
}

describe('useTestTimer', () => {
  let rafCbs: FrameRequestCallback[]
  let now: number
  let origRaf: typeof requestAnimationFrame
  let origCaf: typeof cancelAnimationFrame
  let origPerfNow: typeof performance.now

  beforeEach(() => {
    rafCbs = []
    now = 0
    origRaf = globalThis.requestAnimationFrame
    origCaf = globalThis.cancelAnimationFrame
    origPerfNow = performance.now.bind(performance)

    globalThis.requestAnimationFrame = (cb: FrameRequestCallback) => {
      rafCbs.push(cb)
      return rafCbs.length
    }
    globalThis.cancelAnimationFrame = vi.fn()
    performance.now = () => now
  })

  afterEach(() => {
    globalThis.requestAnimationFrame = origRaf
    globalThis.cancelAnimationFrame = origCaf
    performance.now = origPerfNow
  })

  it('starts timer on first CHAR without bumping timerGeneration, ticks and finishes', () => {
    const { result } = renderHook(
      () => {
        const ctx = useTestSession()
        useTestTimer()
        return ctx
      },
      { wrapper: Wrapper },
    )

    const genBefore = result.current.state.timerGeneration
    expect(result.current.state.status).toBe('idle')
    expect(result.current.state.startedAt).toBeNull()

    act(() => {
      result.current.dispatch({ type: 'CHAR', char: 'a', now: 0 })
    })

    expect(result.current.state.status).toBe('running')
    expect(result.current.state.startedAt).toBe(0)
    // Critical: generation unchanged on first letter
    expect(result.current.state.timerGeneration).toBe(genBefore)

    // Timer should have scheduled a frame
    expect(rafCbs.length).toBeGreaterThan(0)

    const durationMs = result.current.state.config.durationSeconds * 1000
    now = 500
    act(() => {
      rafCbs[0]?.(now)
    })
    expect(result.current.state.timeLeftMs).toBe(durationMs - 500)
    expect(result.current.state.status).toBe('running')

    // Drain frames until finished (or safety cap)
    for (let i = 0; i < 20 && result.current.state.status === 'running'; i++) {
      now = durationMs
      const cb = rafCbs[rafCbs.length - 1]
      act(() => {
        cb?.(now)
      })
    }

    expect(result.current.state.status).toBe('finished')
    expect(result.current.state.timeLeftMs).toBe(0)
  })

  it('cancels stale timer on RESTART (no FINISH on old generation)', () => {
    const { result } = renderHook(
      () => {
        const ctx = useTestSession()
        useTestTimer()
        return ctx
      },
      { wrapper: Wrapper },
    )

    act(() => {
      result.current.dispatch({ type: 'CHAR', char: 'a', now: 0 })
    })
    const genRun = result.current.state.timerGeneration
    expect(rafCbs.length).toBeGreaterThan(0)
    const staleCb = rafCbs[0]

    act(() => {
      result.current.dispatch({ type: 'RESTART' })
    })
    expect(result.current.state.status).toBe('idle')
    expect(result.current.state.timerGeneration).toBe(genRun + 1)
    expect(result.current.state.startedAt).toBeNull()

    // Fire stale frame — must not finish the restarted session
    now = 60_000
    act(() => {
      staleCb?.(now)
    })
    expect(result.current.state.status).toBe('idle')
  })
})
