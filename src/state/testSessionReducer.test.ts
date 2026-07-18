import { describe, expect, it, vi } from 'vitest'
import {
  createInitialSession,
  DEFAULT_CONFIG,
  type TestSessionState,
} from '@/engine'
import { testSessionReducer, type TestSessionAction } from './testSessionReducer'

function idle(overrides?: Partial<typeof DEFAULT_CONFIG>): TestSessionState {
  return createInitialSession({ ...DEFAULT_CONFIG, ...overrides })
}

function reduce(
  state: TestSessionState,
  action: TestSessionAction,
): TestSessionState {
  return testSessionReducer(state, action)
}

describe('testSessionReducer — thin delegation', () => {
  it('INIT creates a fresh idle session and bumps generation', () => {
    const s = idle()
    const gen = s.timerGeneration
    const next = reduce(s, { type: 'INIT' })
    expect(next.status).toBe('idle')
    expect(next.timerGeneration).toBe(gen + 1)
    expect(next.wordIndex).toBe(0)
    expect(next.result).toBeNull()
    expect(next.startedAt).toBeNull()
  })

  it('INIT merges partial config', () => {
    const s = idle()
    const next = reduce(s, {
      type: 'INIT',
      config: { caretStyle: 'block', showKeyboard: true },
    })
    expect(next.config.caretStyle).toBe('block')
    expect(next.config.showKeyboard).toBe(true)
    expect(next.config.durationSeconds).toBe(s.config.durationSeconds)
  })

  it('RESTART resets and bumps generation', () => {
    let s = idle()
    s = reduce(s, { type: 'CHAR', char: 'a', now: 100 })
    expect(s.status).toBe('running')
    const gen = s.timerGeneration
    const next = reduce(s, { type: 'RESTART' })
    expect(next.status).toBe('idle')
    expect(next.timerGeneration).toBe(gen + 1)
    expect(next.attempts[0]?.typed).toBe('')
  })

  it('SET_DURATION while idle resyncs timeLeftMs', () => {
    const s = idle()
    const next = reduce(s, { type: 'SET_DURATION', durationSeconds: 15 })
    expect(next.config.durationSeconds).toBe(15)
    expect(next.timeLeftMs).toBe(15_000)
  })

  it('SET_DURATION is no-op while running', () => {
    let s = idle()
    s = reduce(s, { type: 'CHAR', char: 'a', now: 50 })
    expect(s.status).toBe('running')
    const next = reduce(s, { type: 'SET_DURATION', durationSeconds: 60 })
    expect(next).toBe(s)
    expect(next.config.durationSeconds).toBe(30)
  })

  it('CHAR / BACKSPACE / TICK / FINISH delegate to engine', () => {
    let s = idle({ durationSeconds: 30 })
    s = {
      ...s,
      words: ['hi', ...s.words.slice(1)],
      attempts: [{ target: 'hi', typed: '', committed: false }],
    }

    s = reduce(s, { type: 'CHAR', char: 'h', now: 1000 })
    expect(s.status).toBe('running')
    expect(s.attempts[0]?.typed).toBe('h')

    s = reduce(s, { type: 'CHAR', char: 'i', now: 1100 })
    expect(s.attempts[0]?.typed).toBe('hi')

    s = reduce(s, { type: 'BACKSPACE', now: 1200 })
    expect(s.attempts[0]?.typed).toBe('h')

    s = reduce(s, { type: 'CHAR', char: 'i', now: 1300 })
    s = reduce(s, { type: 'TICK', timeLeftMs: 0, generation: s.timerGeneration })
    expect(s.timeLeftMs).toBe(0)

    s = reduce(s, { type: 'FINISH', generation: s.timerGeneration })
    expect(s.status).toBe('finished')
    expect(s.result).not.toBeNull()
  })

  it('SET_CONFIG routes durationSeconds through setDuration', () => {
    const s = idle()
    const gen = s.timerGeneration
    const next = reduce(s, {
      type: 'SET_CONFIG',
      config: { durationSeconds: 60, caretStyle: 'outline' },
    })
    expect(next.config.durationSeconds).toBe(60)
    expect(next.timeLeftMs).toBe(60_000)
    expect(next.timerGeneration).toBe(gen + 1)
    expect(next.config.caretStyle).toBe('outline')
  })

  it('SET_CONFIG duration is no-op while running (other keys still apply)', () => {
    let s = idle()
    s = reduce(s, { type: 'CHAR', char: 'a', now: 10 })
    expect(s.status).toBe('running')
    const gen = s.timerGeneration

    const next = reduce(s, {
      type: 'SET_CONFIG',
      config: { durationSeconds: 15, caretStyle: 'block' },
    })
    // duration unchanged / no generation bump from setDuration no-op
    expect(next.config.durationSeconds).toBe(30)
    expect(next.timerGeneration).toBe(gen)
    // non-duration keys still apply while running
    expect(next.config.caretStyle).toBe('block')
    expect(next.status).toBe('running')
  })

  it('SET_CONFIG without duration only patches rest', () => {
    const s = idle()
    const gen = s.timerGeneration
    const next = reduce(s, {
      type: 'SET_CONFIG',
      config: { showFingerHints: true },
    })
    expect(next.config.showFingerHints).toBe(true)
    expect(next.config.durationSeconds).toBe(s.config.durationSeconds)
    expect(next.timerGeneration).toBe(gen)
  })

  it('FINISH with stale generation is a no-op', () => {
    let s = idle()
    s = reduce(s, { type: 'CHAR', char: 'a', now: 1 })
    const next = reduce(s, { type: 'FINISH', generation: s.timerGeneration + 9 })
    expect(next).toBe(s)
  })

  it('does not reimplement typed-buffer logic (space empty no-op)', () => {
    const s = idle()
    const next = reduce(s, { type: 'CHAR', char: ' ', now: 1 })
    expect(next).toEqual(s)
  })
})

describe('testSessionReducer — FINISH timestamp via engine', () => {
  it('uses Date.now for result timestamp', () => {
    vi.spyOn(Date, 'now').mockReturnValue(1_700_000_000_111)
    let s = idle()
    s = reduce(s, { type: 'CHAR', char: 'a', now: 100 })
    s = reduce(s, { type: 'FINISH', generation: s.timerGeneration })
    expect(s.result?.timestamp).toBe(1_700_000_000_111)
    vi.restoreAllMocks()
  })
})
