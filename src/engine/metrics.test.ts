import { describe, expect, it } from 'vitest'
import { computeMetrics } from './metrics'
import type { WordAttempt } from './types'

function attemptsFrom(
  items: Array<{ target: string; typed: string; committed?: boolean }>,
): WordAttempt[] {
  return items.map((i) => ({
    target: i.target,
    typed: i.typed,
    committed: i.committed ?? false,
  }))
}

describe('computeMetrics', () => {
  it('60 correct chars / 60s → 12 WPM', () => {
    // 12 words of 5 correct chars each = 60 correct
    const attempts = attemptsFrom(
      Array.from({ length: 12 }, () => ({
        target: 'hello',
        typed: 'hello',
        committed: true,
      })),
    )
    const m = computeMetrics(attempts, 60_000, {
      finished: true,
      wordIndex: 11,
    })
    expect(m.correctChars).toBe(60)
    expect(m.wpm).toBe(12)
    expect(m.rawWpm).toBe(12)
    expect(m.accuracy).toBe(100)
  })

  it('elapsedMs < 100 → 0 wpm and rawWpm (accuracy still computed)', () => {
    const attempts = attemptsFrom([
      { target: 'hello', typed: 'hello', committed: true },
    ])
    const m = computeMetrics(attempts, 50, { finished: false, wordIndex: 0 })
    expect(m.wpm).toBe(0)
    expect(m.rawWpm).toBe(0)
    expect(m.correctChars).toBe(5)
    expect(m.accuracy).toBe(100)
  })

  it('extras count in raw WPM', () => {
    const attempts = attemptsFrom([
      { target: 'hi', typed: 'hixx', committed: true },
    ])
    const m = computeMetrics(attempts, 60_000, {
      finished: true,
      wordIndex: 0,
    })
    expect(m.correctChars).toBe(2)
    expect(m.extraChars).toBe(2)
    expect(m.charsTyped).toBe(4)
    // raw = (4/5)/1 = 0.8
    expect(m.rawWpm).toBeCloseTo(0.8)
    // wpm = (2/5)/1 = 0.4
    expect(m.wpm).toBeCloseTo(0.4)
  })

  it('many misses keep high accuracy (misses excluded from accuracy)', () => {
    const attempts = attemptsFrom([
      { target: 'abcdefghij', typed: 'ab', committed: true },
    ])
    const m = computeMetrics(attempts, 60_000, {
      finished: true,
      wordIndex: 0,
    })
    expect(m.correctChars).toBe(2)
    expect(m.missedChars).toBe(8)
    expect(m.accuracy).toBe(100)
  })

  it('finish mid-word counts remainder as missed', () => {
    const attempts = attemptsFrom([
      { target: 'hello', typed: 'hel', committed: false },
    ])
    const live = computeMetrics(attempts, 60_000, {
      finished: false,
      wordIndex: 0,
    })
    expect(live.missedChars).toBe(0)
    expect(live.correctChars).toBe(3)

    const done = computeMetrics(attempts, 60_000, {
      finished: true,
      wordIndex: 0,
    })
    expect(done.missedChars).toBe(2)
    expect(done.correctChars).toBe(3)
  })

  it('spaces are never counted as chars', () => {
    // Space is only a commit action — typed never includes spaces
    const attempts = attemptsFrom([
      { target: 'a', typed: 'a', committed: true },
      { target: 'b', typed: 'b', committed: true },
    ])
    const m = computeMetrics(attempts, 60_000, {
      finished: true,
      wordIndex: 1,
    })
    expect(m.correctChars).toBe(2)
    expect(m.charsTyped).toBe(2)
  })

  it('never-reached words are not missed', () => {
    const attempts = attemptsFrom([
      { target: 'one', typed: 'one', committed: true },
      { target: 'two', typed: 't', committed: false },
      { target: 'three', typed: '', committed: false },
    ])
    // wordIndex is 1 — word "three" never reached even if present in attempts
    const m = computeMetrics(attempts, 60_000, {
      finished: true,
      wordIndex: 1,
    })
    expect(m.correctChars).toBe(4) // one + t
    expect(m.missedChars).toBe(2) // wo from "two" only
  })

  it('incorrect chars counted separately', () => {
    const attempts = attemptsFrom([
      { target: 'cat', typed: 'cot', committed: true },
    ])
    const m = computeMetrics(attempts, 60_000, {
      finished: true,
      wordIndex: 0,
    })
    expect(m.correctChars).toBe(2)
    expect(m.incorrectChars).toBe(1)
    expect(m.accuracy).toBeCloseTo((2 / 3) * 100)
  })
})
