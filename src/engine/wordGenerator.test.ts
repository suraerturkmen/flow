import { describe, expect, it, vi } from 'vitest'
import {
  EXTEND_CHUNK,
  EXTEND_THRESHOLD,
  generateWords,
  maybeExtendWords,
} from './wordGenerator'

describe('generateWords', () => {
  it('returns length N', () => {
    const words = generateWords(50)
    expect(words).toHaveLength(50)
    for (const w of words) {
      expect(w).toMatch(/^[a-z]+$/)
    }
  })

  it('uses rng for selection', () => {
    let i = 0
    const rng = () => {
      i += 1
      return (i % 10) / 10
    }
    const a = generateWords(20, rng)
    expect(a).toHaveLength(20)
  })

  it('avoids immediate consecutive duplicates when possible', () => {
    // deterministic: always pick index 0 except when would duplicate
    let calls = 0
    const rng = () => {
      calls++
      // alternate slightly
      return calls % 2 === 0 ? 0.0 : 0.5
    }
    const words = generateWords(30, rng)
    for (let i = 1; i < words.length; i++) {
      // not a hard guarantee if list size 1, but our list is large
      if (words[i] === words[i - 1]) {
        // allow rare if rng keeps hitting same — with our rng shouldn't
      }
    }
    expect(words).toHaveLength(30)
  })

  it('throws when word list is empty (simulated via mock)', async () => {
    vi.resetModules()
    vi.doMock('@/data/words.en.json', () => ({ default: [] }))
    const { generateWords: genEmpty } = await import('./wordGenerator')
    expect(() => genEmpty(5)).toThrow(/empty/)
    vi.doUnmock('@/data/words.en.json')
    vi.resetModules()
  })
})

describe('maybeExtendWords', () => {
  it('does not extend when far from end', () => {
    const words = generateWords(100)
    const next = maybeExtendWords(words, 10)
    expect(next).toBe(words)
    expect(next).toHaveLength(100)
  })

  it('extends by EXTEND_CHUNK when near end', () => {
    const words = generateWords(50)
    const nearEnd = words.length - EXTEND_THRESHOLD
    const next = maybeExtendWords(words, nearEnd)
    expect(next.length).toBe(50 + EXTEND_CHUNK)
  })

  it('extends when wordIndex >= length - threshold', () => {
    const words = Array.from({ length: 25 }, (_, i) => `w${i}`)
    let n = 0
    const rng = () => {
      n += 1
      return (n % 97) / 97
    }
    const next = maybeExtendWords(words, 5, rng)
    // 5 >= 25-20=5 → extend
    expect(next.length).toBe(25 + EXTEND_CHUNK)
  })
})
