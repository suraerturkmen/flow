import { useCallback } from 'react'
import type { TestDurationSeconds } from '@/engine'
import {
  configToSettings,
  saveSettings,
  useTestSession,
} from '@/state'

const DURATIONS: readonly TestDurationSeconds[] = [15, 30, 60]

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
