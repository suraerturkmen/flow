import { EMPTY_METRICS, computeMetrics } from './metrics'
import type {
  LiveMetrics,
  TestConfig,
  TestDurationSeconds,
  TestResult,
  TestSessionState,
  WordAttempt,
} from './types'
import {
  INITIAL_WORD_COUNT,
  generateWords,
  maybeExtendWords,
} from './wordGenerator'

export const DEFAULT_CONFIG: TestConfig = {
  durationSeconds: 30,
  mode: 'time',
  language: 'en',
  showKeyboard: false,
  showFingerHints: false,
  caretStyle: 'bar',
}

function durationMs(config: TestConfig): number {
  return config.durationSeconds * 1000
}

function makeAttempt(target: string): WordAttempt {
  return { target, typed: '', committed: false }
}

function initialAttempts(words: string[]): WordAttempt[] {
  const first = words[0]
  if (first === undefined) {
    throw new Error('cannot start session with empty word list')
  }
  return [makeAttempt(first)]
}

function elapsedFromState(state: TestSessionState, now: number): number {
  if (state.startedAt === null) return 0
  return Math.max(0, now - state.startedAt)
}

function elapsedFromTimeLeft(state: TestSessionState): number {
  return Math.max(0, durationMs(state.config) - state.timeLeftMs)
}

function withMetrics(
  state: TestSessionState,
  elapsedMs: number,
  finished: boolean,
): LiveMetrics {
  return computeMetrics(state.attempts, elapsedMs, {
    finished,
    wordIndex: state.wordIndex,
  })
}

function ensureAttemptAt(
  attempts: WordAttempt[],
  words: string[],
  index: number,
): WordAttempt[] {
  if (index < attempts.length) return attempts
  const next = attempts.slice()
  while (next.length <= index) {
    const target = words[next.length]
    if (target === undefined) {
      throw new Error(`missing word at index ${next.length}`)
    }
    next.push(makeAttempt(target))
  }
  return next
}

function countWordsCorrect(
  attempts: WordAttempt[],
  wordIndex: number,
  finished: boolean,
): number {
  let n = 0
  for (let i = 0; i < attempts.length; i++) {
    const a = attempts[i]
    if (a === undefined) continue
    if (a.typed === a.target && (a.committed || (finished && i === wordIndex))) {
      n++
    }
  }
  return n
}

function countWordsAttempted(attempts: WordAttempt[]): number {
  let n = 0
  for (const a of attempts) {
    if (a.committed || a.typed.length > 0) n++
  }
  return n
}

/**
 * Create a fresh idle session.
 * timerGeneration = (prevGeneration ?? 0) + 1 so INIT can invalidate a prior rAF
 * that still holds generation 1 (belt-and-suspenders with cancel).
 * Only bump site (with restart / setDuration) for brand-new sessions.
 */
export function createInitialSession(
  config: TestConfig,
  prevGeneration: number = 0,
): TestSessionState {
  const words = generateWords(INITIAL_WORD_COUNT)
  return {
    status: 'idle',
    config,
    words,
    wordIndex: 0,
    attempts: initialAttempts(words),
    timeLeftMs: durationMs(config),
    startedAt: null,
    timerGeneration: prevGeneration + 1,
    metrics: { ...EMPTY_METRICS },
    result: null,
  }
}

/**
 * Restart with same config, new words. Bumps timerGeneration.
 */
export function restartSession(state: TestSessionState): TestSessionState {
  const words = generateWords(INITIAL_WORD_COUNT)
  return {
    status: 'idle',
    config: state.config,
    words,
    wordIndex: 0,
    attempts: initialAttempts(words),
    timeLeftMs: durationMs(state.config),
    startedAt: null,
    timerGeneration: state.timerGeneration + 1,
    metrics: { ...EMPTY_METRICS },
    result: null,
  }
}

/**
 * Change duration while idle. No-op if running.
 * Idle: resync timeLeftMs and bump timerGeneration.
 * Finished: full clean reset (new words/attempts/metrics) with the new duration —
 * same readiness as restartSession so results-screen duration changes cannot leave
 * a dirty typed buffer under status idle.
 */
export function setDuration(
  state: TestSessionState,
  d: TestDurationSeconds,
): TestSessionState {
  if (state.status === 'running') return state

  if (state.status === 'finished') {
    const words = generateWords(INITIAL_WORD_COUNT)
    return {
      status: 'idle',
      config: { ...state.config, durationSeconds: d },
      words,
      wordIndex: 0,
      attempts: initialAttempts(words),
      timeLeftMs: d * 1000,
      startedAt: null,
      timerGeneration: state.timerGeneration + 1,
      metrics: { ...EMPTY_METRICS },
      result: null,
    }
  }

  // idle: resync timeLeftMs and bump generation
  return {
    ...state,
    config: { ...state.config, durationSeconds: d },
    timeLeftMs: d * 1000,
    startedAt: null,
    timerGeneration: state.timerGeneration + 1,
  }
}

/**
 * Apply a normalized character (' ' or a–z). No-op when finished.
 * First letter: idle→running, sets startedAt only (does NOT bump timerGeneration).
 * Space: commit + advance + maybeExtend (no-op if typed empty).
 */
export function applyChar(
  state: TestSessionState,
  char: string,
  now: number,
): TestSessionState {
  if (state.status === 'finished') return state
  if (char.length !== 1) return state

  if (char === ' ') {
    return applySpace(state, now)
  }

  // Reject non a–z (caller should normalize; defend here)
  if (char < 'a' || char > 'z') return state

  const idx = state.wordIndex
  let attempts = ensureAttemptAt(state.attempts, state.words, idx)
  const current = attempts[idx]
  if (current === undefined) return state

  attempts = attempts.map((a, i) =>
    i === idx ? { ...a, typed: a.typed + char } : a,
  )

  const startedAt = state.startedAt ?? now
  const status = state.status === 'idle' ? 'running' : state.status

  const next: TestSessionState = {
    ...state,
    status,
    startedAt,
    attempts,
    // timerGeneration intentionally unchanged on first letter
  }

  return {
    ...next,
    metrics: withMetrics(next, elapsedFromState(next, now), false),
  }
}

function applySpace(state: TestSessionState, now: number): TestSessionState {
  const idx = state.wordIndex
  const current = state.attempts[idx]
  if (current === undefined || current.typed === '') return state

  let attempts = state.attempts.map((a, i) =>
    i === idx ? { ...a, committed: true } : a,
  )
  const newWordIndex = idx + 1
  const words = maybeExtendWords(state.words, newWordIndex)
  attempts = ensureAttemptAt(attempts, words, newWordIndex)

  const next: TestSessionState = {
    ...state,
    words,
    wordIndex: newWordIndex,
    attempts,
  }

  return {
    ...next,
    metrics: withMetrics(next, elapsedFromState(next, now), false),
  }
}

/**
 * Backspace: always allow previous word when typed empty and wordIndex > 0.
 */
export function applyBackspace(
  state: TestSessionState,
  now: number,
): TestSessionState {
  if (state.status === 'finished') return state

  const idx = state.wordIndex
  const current = state.attempts[idx]
  if (current === undefined) return state

  let attempts: WordAttempt[]
  let wordIndex = idx

  if (current.typed.length > 0) {
    attempts = state.attempts.map((a, i) =>
      i === idx ? { ...a, typed: a.typed.slice(0, -1) } : a,
    )
  } else if (idx > 0) {
    wordIndex = idx - 1
    attempts = state.attempts.map((a, i) => {
      if (i !== wordIndex) return a
      return {
        ...a,
        committed: false,
        typed: a.typed.length > 0 ? a.typed.slice(0, -1) : a.typed,
      }
    })
  } else {
    return state
  }

  const next: TestSessionState = {
    ...state,
    wordIndex,
    attempts,
  }

  return {
    ...next,
    metrics: withMetrics(next, elapsedFromState(next, now), false),
  }
}

/**
 * Timer tick. No-op if generation is stale.
 */
export function applyTick(
  state: TestSessionState,
  timeLeftMs: number,
  generation: number,
): TestSessionState {
  if (generation !== state.timerGeneration) return state
  if (state.status === 'finished') return state

  const clamped = Math.max(0, timeLeftMs)
  const next: TestSessionState = {
    ...state,
    timeLeftMs: clamped,
  }

  if (state.status !== 'running') {
    return next
  }

  return {
    ...next,
    metrics: withMetrics(next, elapsedFromTimeLeft(next), false),
  }
}

/**
 * Finish session from running only. Generation check; builds result with wordsCorrect rule.
 * Idle / finished / stale generation → no-op.
 */
export function finishSession(
  state: TestSessionState,
  generation: number,
): TestSessionState {
  if (generation !== state.timerGeneration) return state
  if (state.status !== 'running') return state

  const finalElapsed = elapsedFromTimeLeft({
    ...state,
    timeLeftMs: Math.max(0, state.timeLeftMs),
  })

  const metrics = computeMetrics(state.attempts, finalElapsed, {
    finished: true,
    wordIndex: state.wordIndex,
  })

  const wordsCorrect = countWordsCorrect(
    state.attempts,
    state.wordIndex,
    true,
  )
  const wordsAttempted = countWordsAttempted(state.attempts)

  const result: TestResult = {
    ...metrics,
    durationSeconds: state.config.durationSeconds,
    elapsedMs: finalElapsed,
    timestamp: Date.now(),
    wordsCorrect,
    wordsAttempted,
  }

  return {
    ...state,
    status: 'finished',
    timeLeftMs: 0,
    metrics,
    result,
  }
}
