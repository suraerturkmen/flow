import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import type { TestResult } from '@/engine'
import {
  isValidPersonalBestMetrics,
  loadPersonalBest,
  maybeUpdatePersonalBest,
  parsePersonalBest,
  savePersonalBest,
} from './personalBests'
import { removeJson } from './storage'

function result(overrides: Partial<TestResult> = {}): TestResult {
  return {
    correctChars: 50,
    incorrectChars: 0,
    extraChars: 0,
    missedChars: 0,
    wpm: 60,
    rawWpm: 60,
    accuracy: 100,
    charsTyped: 50,
    durationSeconds: 30,
    elapsedMs: 30_000,
    timestamp: 1_700_000_000_000,
    wordsCorrect: 10,
    wordsAttempted: 10,
    ...overrides,
  }
}

describe('isValidPersonalBestMetrics', () => {
  it('accepts finite non-negative wpm and accuracy 0–100', () => {
    expect(isValidPersonalBestMetrics(0, 0)).toBe(true)
    expect(isValidPersonalBestMetrics(120.5, 100)).toBe(true)
    expect(isValidPersonalBestMetrics(1, 50.5)).toBe(true)
  })

  it('rejects non-finite or out-of-range', () => {
    expect(isValidPersonalBestMetrics(Number.NaN, 100)).toBe(false)
    expect(isValidPersonalBestMetrics(Number.POSITIVE_INFINITY, 100)).toBe(
      false,
    )
    expect(isValidPersonalBestMetrics(-1, 100)).toBe(false)
    expect(isValidPersonalBestMetrics(50, -0.1)).toBe(false)
    expect(isValidPersonalBestMetrics(50, 100.1)).toBe(false)
    expect(isValidPersonalBestMetrics(50, Number.NaN)).toBe(false)
  })
})

describe('parsePersonalBest', () => {
  it('accepts valid StoredPersonalBestV1', () => {
    expect(
      parsePersonalBest({
        version: 1,
        durationSeconds: 15,
        wpm: 80,
        accuracy: 97.5,
        timestamp: 123,
      }),
    ).toEqual({
      durationSeconds: 15,
      wpm: 80,
      accuracy: 97.5,
      timestamp: 123,
    })
  })

  it('rejects missing version, bad duration, bad metrics', () => {
    expect(parsePersonalBest(null)).toBeNull()
    expect(parsePersonalBest({ version: 2, durationSeconds: 30, wpm: 1, accuracy: 1, timestamp: 1 })).toBeNull()
    expect(parsePersonalBest({ version: 1, durationSeconds: 45, wpm: 1, accuracy: 1, timestamp: 1 })).toBeNull()
    expect(parsePersonalBest({ version: 1, durationSeconds: 30, wpm: NaN, accuracy: 1, timestamp: 1 })).toBeNull()
    expect(parsePersonalBest({ version: 1, durationSeconds: 30, wpm: 1, accuracy: 101, timestamp: 1 })).toBeNull()
  })
})

describe('maybeUpdatePersonalBest', () => {
  beforeEach(() => {
    removeJson('pb:15')
    removeJson('pb:30')
    removeJson('pb:60')
  })

  afterEach(() => {
    removeJson('pb:15')
    removeJson('pb:30')
    removeJson('pb:60')
  })

  it('writes first PB for a duration', () => {
    const stored = maybeUpdatePersonalBest(result({ wpm: 70, accuracy: 98 }))
    expect(stored).toEqual({
      durationSeconds: 30,
      wpm: 70,
      accuracy: 98,
      timestamp: 1_700_000_000_000,
    })
    expect(loadPersonalBest(30)).toEqual(stored)
  })

  it('higher WPM wins', () => {
    maybeUpdatePersonalBest(result({ wpm: 50, accuracy: 100, timestamp: 1 }))
    const stored = maybeUpdatePersonalBest(
      result({ wpm: 55, accuracy: 90, timestamp: 2 }),
    )
    expect(stored?.wpm).toBe(55)
    expect(stored?.accuracy).toBe(90)
    expect(stored?.timestamp).toBe(2)
  })

  it('ties keep existing (no accuracy tie-break)', () => {
    maybeUpdatePersonalBest(
      result({ wpm: 80, accuracy: 90, timestamp: 1 }),
    )
    const stored = maybeUpdatePersonalBest(
      result({ wpm: 80, accuracy: 99, timestamp: 2 }),
    )
    expect(stored?.wpm).toBe(80)
    expect(stored?.accuracy).toBe(90)
    expect(stored?.timestamp).toBe(1)
  })

  it('rejects non-finite wpm without throwing', () => {
    expect(maybeUpdatePersonalBest(result({ wpm: Number.NaN }))).toBeNull()
    expect(loadPersonalBest(30)).toBeNull()
  })

  it('rejects accuracy out of range without throwing', () => {
    expect(maybeUpdatePersonalBest(result({ accuracy: 101 }))).toBeNull()
    expect(maybeUpdatePersonalBest(result({ accuracy: -1 }))).toBeNull()
    expect(loadPersonalBest(30)).toBeNull()
  })

  it('stores per duration independently', () => {
    maybeUpdatePersonalBest(result({ durationSeconds: 15, wpm: 100 }))
    maybeUpdatePersonalBest(result({ durationSeconds: 60, wpm: 40 }))
    expect(loadPersonalBest(15)?.wpm).toBe(100)
    expect(loadPersonalBest(30)).toBeNull()
    expect(loadPersonalBest(60)?.wpm).toBe(40)
  })

  it('savePersonalBest rejects invalid metrics', () => {
    expect(
      savePersonalBest({
        durationSeconds: 30,
        wpm: Number.NaN,
        accuracy: 50,
        timestamp: 1,
      }),
    ).toBe(false)
  })
})

describe('maybeUpdatePersonalBest — storage failure', () => {
  afterEach(() => {
    vi.restoreAllMocks()
    removeJson('pb:30')
  })

  it('does not throw when localStorage setItem fails', () => {
    vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => {
      throw new Error('quota')
    })
    expect(() =>
      maybeUpdatePersonalBest(result({ wpm: 10 })),
    ).not.toThrow()
  })

  it('returns null when save fails and no existing PB', () => {
    vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => {
      throw new Error('quota')
    })
    expect(maybeUpdatePersonalBest(result({ wpm: 10 }))).toBeNull()
    vi.restoreAllMocks()
    expect(loadPersonalBest(30)).toBeNull()
  })

  it('returns existing when save fails after a prior best', () => {
    // Persist a real best first
    expect(maybeUpdatePersonalBest(result({ wpm: 40, timestamp: 1 }))).toMatchObject({
      wpm: 40,
    })
    vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => {
      throw new Error('quota')
    })
    const stored = maybeUpdatePersonalBest(
      result({ wpm: 90, accuracy: 99, timestamp: 2 }),
    )
    expect(stored).toEqual({
      durationSeconds: 30,
      wpm: 40,
      accuracy: 100,
      timestamp: 1,
    })
  })
})