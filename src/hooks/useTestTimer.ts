import { useEffect, useLayoutEffect, useRef } from 'react'
import { createTimer } from '@/engine'
import { useTestSession } from '@/state'

/**
 * Starts a generation-safe rAF timer when the session transitions to running
 * (startedAt set). Dispatches TICK / FINISH with the captured generation.
 *
 * Critical: uses existing state.timerGeneration — never bumps on first letter.
 * Cancels on RESTART / SET_DURATION (generation change), unmount, or status leave.
 */
export function useTestTimer(): void {
  const { state, dispatch } = useTestSession()
  const genRef = useRef(state.timerGeneration)

  // Layout: sync gen before paint/rAF so stale ticks no-op immediately
  useLayoutEffect(() => {
    genRef.current = state.timerGeneration
  }, [state.timerGeneration])

  useEffect(() => {
    if (state.status !== 'running' || state.startedAt === null) {
      return
    }

    const generation = state.timerGeneration
    const durationMs = state.config.durationSeconds * 1000

    const cancel = createTimer({
      durationMs,
      generation,
      isCurrentGeneration: (g) => g === genRef.current,
      onTick: (timeLeftMs) => {
        dispatch({ type: 'TICK', timeLeftMs, generation })
      },
      onDone: () => {
        dispatch({ type: 'FINISH', generation })
      },
    })

    return () => {
      cancel()
    }
  }, [
    state.status,
    state.startedAt,
    state.timerGeneration,
    state.config.durationSeconds,
    dispatch,
  ])
}
