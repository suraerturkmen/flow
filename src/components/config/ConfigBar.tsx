import { useCallback, useEffect } from 'react'
import type { TestDurationSeconds } from '@/engine'
import {
  configToSettings,
  saveSettings,
  useTestSession,
} from '@/state'

const DURATIONS: readonly TestDurationSeconds[] = [15, 30, 60]

const HOTKEY_MAP: Readonly<Record<string, TestDurationSeconds>> = {
  '1': 15,
  '2': 30,
  '3': 60,
}

export function ConfigBar() {
  const { state, dispatch } = useTestSession()
  const { status, config } = state
  const running = status === 'running'
  const selected = config.durationSeconds

  const selectDuration = useCallback(
    (durationSeconds: TestDurationSeconds) => {
      if (status === 'running') return
      dispatch({ type: 'SET_DURATION', durationSeconds })
      saveSettings(configToSettings({ ...config, durationSeconds }))
    },
    [status, config, dispatch],
  )

  // Optional: 1/2/3 duration hotkeys when not running
  useEffect(() => {
    if (running) return

    function onKeyDown(e: KeyboardEvent) {
      if (e.metaKey || e.ctrlKey || e.altKey) return
      const target = e.target
      if (
        target instanceof HTMLElement &&
        (target.tagName === 'INPUT' ||
          target.tagName === 'TEXTAREA' ||
          target.isContentEditable)
      ) {
        return
      }
      const duration = HOTKEY_MAP[e.key]
      if (duration === undefined) return
      e.preventDefault()
      selectDuration(duration)
    }

    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [running, selectDuration])

  return (
    <div
      className="config-bar"
      role="group"
      aria-label="Test duration"
    >
      {DURATIONS.map((d) => {
        const isSelected = d === selected
        return (
          <button
            key={d}
            type="button"
            className={
              isSelected
                ? 'config-bar__pill config-bar__pill--active'
                : 'config-bar__pill'
            }
            aria-pressed={isSelected}
            disabled={running}
            onClick={() => selectDuration(d)}
          >
            {d}s
          </button>
        )
      })}
    </div>
  )
}
