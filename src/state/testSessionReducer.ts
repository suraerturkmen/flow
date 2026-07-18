import type { TestConfig, TestDurationSeconds, TestSessionState } from '@/engine'
import {
  applyBackspace,
  applyChar,
  applyTick,
  createInitialSession,
  finishSession,
  restartSession,
  setDuration,
} from '@/engine'

export type TestSessionAction =
  | { type: 'INIT'; config?: Partial<TestConfig> }
  | { type: 'RESTART' }
  | { type: 'SET_DURATION'; durationSeconds: TestDurationSeconds }
  | { type: 'CHAR'; char: string; now: number }
  | { type: 'BACKSPACE'; now: number }
  | { type: 'TICK'; timeLeftMs: number; generation: number }
  | { type: 'FINISH'; generation: number }
  | { type: 'SET_CONFIG'; config: Partial<TestConfig> }

/**
 * Thin reducer: pure switch that delegates to engine mutators.
 * No word-index / typed-buffer logic lives here.
 */
export function testSessionReducer(
  state: TestSessionState,
  action: TestSessionAction,
): TestSessionState {
  switch (action.type) {
    case 'INIT':
      return createInitialSession(
        { ...state.config, ...action.config },
        state.timerGeneration,
      )
    case 'RESTART':
      return restartSession(state)
    case 'SET_DURATION':
      return setDuration(state, action.durationSeconds)
    case 'CHAR':
      return applyChar(state, action.char, action.now)
    case 'BACKSPACE':
      return applyBackspace(state, action.now)
    case 'TICK':
      return applyTick(state, action.timeLeftMs, action.generation)
    case 'FINISH':
      return finishSession(state, action.generation)
    case 'SET_CONFIG': {
      // Key Decision #24: never bypass setDuration guards for durationSeconds
      const { durationSeconds, ...rest } = action.config
      let next = state
      if (durationSeconds !== undefined) {
        next = setDuration(next, durationSeconds)
      }
      // Non-duration config (caret, Phase 2 flags) may apply even while running
      if (Object.keys(rest).length > 0) {
        next = { ...next, config: { ...next.config, ...rest } }
      }
      return next
    }
    default: {
      // Exhaustiveness: unknown actions are no-ops
      const _exhaustive: never = action
      void _exhaustive
      return state
    }
  }
}
