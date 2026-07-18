export type {
  CharStatus,
  WordAttempt,
  TestDurationSeconds,
  TestStatus,
  TestConfig,
  LiveMetrics,
  TestResult,
  PersonalBest,
  TestSessionState,
} from './types'

export { normalizeInsert, classifyWord } from './compare'
export { computeMetrics, WPM_FLOOR_MS, EMPTY_METRICS } from './metrics'
export {
  generateWords,
  maybeExtendWords,
  INITIAL_WORD_COUNT,
  EXTEND_CHUNK,
  EXTEND_THRESHOLD,
} from './wordGenerator'
export { createTimer } from './timer'
export type { Clock } from './timer'
export {
  createInitialSession,
  restartSession,
  setDuration,
  applyChar,
  applyBackspace,
  applyTick,
  finishSession,
  DEFAULT_CONFIG,
} from './session'
export {
  KEY_TO_FINGER,
  fingerForKey,
  nextExpectedKey,
  type FingerId,
} from './fingerMap'
