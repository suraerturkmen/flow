import { describe, expect, it, vi } from 'vitest'
import { createTimer } from './timer'

describe('createTimer', () => {
  it('calls onTick with decreasing left and onDone at zero', () => {
    let now = 0
    const clock = () => now
    const callbacks: FrameRequestCallback[] = []
    const raf = (cb: FrameRequestCallback) => {
      callbacks.push(cb)
      return callbacks.length
    }
    const caf = vi.fn()
    const onTick = vi.fn()
    const onDone = vi.fn()
    const generation = 1

    const cancel = createTimer({
      durationMs: 1000,
      generation: 1,
      isCurrentGeneration: (g) => g === generation,
      onTick,
      onDone,
      clock,
      raf,
      caf,
    })

    // first raf scheduled
    expect(callbacks).toHaveLength(1)
    now = 400
    callbacks[0]?.(now)
    expect(onTick).toHaveBeenLastCalledWith(600)
    expect(onDone).not.toHaveBeenCalled()

    now = 1000
    // second frame was scheduled
    expect(callbacks).toHaveLength(2)
    callbacks[1]?.(now)
    expect(onTick).toHaveBeenLastCalledWith(0)
    expect(onDone).toHaveBeenCalledTimes(1)

    cancel()
    expect(caf).toHaveBeenCalled()
  })

  it('stale generation no-ops (no onTick/onDone FINISH)', () => {
    let now = 0
    const clock = () => now
    const callbacks: FrameRequestCallback[] = []
    const raf = (cb: FrameRequestCallback) => {
      callbacks.push(cb)
      return callbacks.length
    }
    const onTick = vi.fn()
    const onDone = vi.fn()
    let currentGen = 1

    createTimer({
      durationMs: 500,
      generation: 1,
      isCurrentGeneration: (g) => g === currentGen,
      onTick,
      onDone,
      clock,
      raf,
      caf: () => {},
    })

    // bump generation (restart)
    currentGen = 2
    now = 500
    callbacks[0]?.(now)

    expect(onTick).not.toHaveBeenCalled()
    expect(onDone).not.toHaveBeenCalled()
  })

  it('supports injectable clock', () => {
    let now = 1000
    const ticks: number[] = []
    const callbacks: FrameRequestCallback[] = []
    createTimer({
      durationMs: 200,
      generation: 0,
      isCurrentGeneration: () => true,
      onTick: (left) => ticks.push(left),
      onDone: () => {},
      clock: () => now,
      raf: (cb) => {
        callbacks.push(cb)
        return 1
      },
      caf: () => {},
    })
    now = 1100
    callbacks[0]?.(now)
    expect(ticks[0]).toBe(100)
  })
})
