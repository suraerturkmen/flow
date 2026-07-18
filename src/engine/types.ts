export type CharStatus = 'pending' | 'correct' | 'incorrect' | 'extra'

export interface WordAttempt {
  target: string
  typed: string
  /** true after Space advanced past this word */
  committed: boolean
}

export type TestDurationSeconds = 15 | 30 | 60
export type TestStatus = 'idle' | 'running' | 'finished'

export interface TestConfig {
  durationSeconds: TestDurationSeconds
  mode: 'time'
  language: 'en'
  showKeyboard: boolean
  showFingerHints: boolean
  caretStyle: 'bar' | 'block' | 'outline'
}

export interface LiveMetrics {
  correctChars: number
  incorrectChars: number
  extraChars: number
  missedChars: number
  /** Primary: (correctChars / 5) / minutes */
  wpm: number
  /** ((correct + incorrect + extra) / 5) / minutes */
  rawWpm: number
  /** correct / (correct + incorrect + extra) * 100; misses excluded */
  accuracy: number
  charsTyped: number
}

export interface TestResult extends LiveMetrics {
  durationSeconds: TestDurationSeconds
  elapsedMs: number
  timestamp: number
  wordsCorrect: number
  wordsAttempted: number
}

export interface PersonalBest {
  durationSeconds: TestDurationSeconds
  wpm: number
  accuracy: number
  timestamp: number
}

export interface TestSessionState {
  status: TestStatus
  config: TestConfig
  words: string[]
  wordIndex: number
  attempts: WordAttempt[]
  timeLeftMs: number
  /** performance.now() (or injected clock) when run started; null if idle */
  startedAt: number | null
  /**
   * Monotonic generation id bumped on INIT/RESTART/setDuration.
   * Timer callbacks must no-op if their captured generation !== state.timerGeneration.
   */
  timerGeneration: number
  metrics: LiveMetrics
  result: TestResult | null
}
