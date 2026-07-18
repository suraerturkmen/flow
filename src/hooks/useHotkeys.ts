import { useEffect, useLayoutEffect, useRef } from 'react'
import type { TestDurationSeconds } from '@/engine'
import {
  configToSettings,
  saveSettings,
  useTestSession,
} from '@/state'

const DURATION_HOTKEYS: Readonly<Record<string, TestDurationSeconds>> = {
  '1': 15,
  '2': 30,
  '3': 60,
}

/**
 * Global keyboard shortcuts:
 * - Esc → RESTART when running or finished
 * - Enter → next test (RESTART) when finished
 * - 1 / 2 / 3 → set duration 15 / 30 / 60 when idle only
 *
 * preventDefault only for keys we handle (not a global capture of all keys).
 * Modified chords (Ctrl/Meta/Alt) are ignored so browser chrome stays available.
 */
export function useHotkeys(): void {
  const { state, dispatch } = useTestSession()
  const stateRef = useRef(state)
  const dispatchRef = useRef(dispatch)

  useLayoutEffect(() => {
    stateRef.current = state
  }, [state])

  useLayoutEffect(() => {
    dispatchRef.current = dispatch
  }, [dispatch])

  useEffect(() => {
    function onKeyDown(e: KeyboardEvent) {
      if (e.metaKey || e.ctrlKey || e.altKey) return
      if (e.isComposing || e.keyCode === 229) return

      const { status, config } = stateRef.current
      const dispatchNow = dispatchRef.current

      if (e.key === 'Escape') {
        if (status === 'running' || status === 'finished') {
          e.preventDefault()
          dispatchNow({ type: 'RESTART' })
        }
        return
      }

      if (e.key === 'Enter') {
        if (status === 'finished') {
          e.preventDefault()
          dispatchNow({ type: 'RESTART' })
        }
        return
      }

      if (status !== 'idle') return

      const duration = DURATION_HOTKEYS[e.key]
      if (duration === undefined) return

      e.preventDefault()
      dispatchNow({ type: 'SET_DURATION', durationSeconds: duration })
      saveSettings(
        configToSettings({ ...config, durationSeconds: duration }),
      )
    }

    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [])
}
