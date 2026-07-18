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

  const toggleShowKeyboard = useCallback(() => {
    const showKeyboard = !config.showKeyboard
    dispatch({ type: 'SET_CONFIG', config: { showKeyboard } })
    saveSettings(configToSettings({ ...config, showKeyboard }))
  }, [config, dispatch])

  const toggleShowFingerHints = useCallback(() => {
    const showFingerHints = !config.showFingerHints
    dispatch({ type: 'SET_CONFIG', config: { showFingerHints } })
    saveSettings(configToSettings({ ...config, showFingerHints }))
  }, [config, dispatch])

  return (
    <div className="config-bar">
      <div
        className="config-bar__group"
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

      <div
        className="config-bar__group"
        role="group"
        aria-label="Coach keyboard"
      >
        <button
          type="button"
          className={
            config.showKeyboard
              ? 'config-bar__pill config-bar__pill--active'
              : 'config-bar__pill'
          }
          aria-pressed={config.showKeyboard}
          onClick={toggleShowKeyboard}
        >
          Keyboard
        </button>
        <button
          type="button"
          className={
            config.showFingerHints
              ? 'config-bar__pill config-bar__pill--active'
              : 'config-bar__pill'
          }
          aria-pressed={config.showFingerHints}
          onClick={toggleShowFingerHints}
          title="Color keys by recommended finger (when keyboard is on)"
        >
          Fingers
        </button>
      </div>
    </div>
  )
}
