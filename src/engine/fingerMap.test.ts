import { describe, expect, it } from 'vitest'
import {
  KEY_TO_FINGER,
  fingerForKey,
  nextExpectedKey,
  type FingerId,
} from './fingerMap'

describe('KEY_TO_FINGER', () => {
  it('maps all a–z letters', () => {
    for (let i = 0; i < 26; i++) {
      const ch = String.fromCharCode(97 + i)
      expect(KEY_TO_FINGER[ch]).toBeDefined()
    }
  })

  it('maps space to thumbs', () => {
    expect(KEY_TO_FINGER[' ']).toBe('TH')
  })

  it('uses standard home-row fingers for asdf jkl', () => {
    expect(KEY_TO_FINGER.a).toBe('LP')
    expect(KEY_TO_FINGER.s).toBe('LR')
    expect(KEY_TO_FINGER.d).toBe('LM')
    expect(KEY_TO_FINGER.f).toBe('LI')
    expect(KEY_TO_FINGER.j).toBe('RI')
    expect(KEY_TO_FINGER.k).toBe('RM')
    expect(KEY_TO_FINGER.l).toBe('RR')
  })
})

describe('fingerForKey', () => {
  it('normalizes uppercase letters', () => {
    expect(fingerForKey('A')).toBe('LP')
    expect(fingerForKey('J')).toBe('RI')
  })

  it('returns null for unknown keys', () => {
    expect(fingerForKey('1')).toBeNull()
    expect(fingerForKey('')).toBeNull()
    expect(fingerForKey(';')).toBeNull()
  })

  it('returns FingerId for space', () => {
    const f: FingerId | null = fingerForKey(' ')
    expect(f).toBe('TH')
  })
})

describe('nextExpectedKey', () => {
  it('returns char at typed.length while inside word', () => {
    expect(nextExpectedKey('hello', '')).toBe('h')
    expect(nextExpectedKey('hello', 'he')).toBe('l')
    expect(nextExpectedKey('hello', 'hell')).toBe('o')
  })

  it('returns space when typed reaches or exceeds target length', () => {
    expect(nextExpectedKey('hi', 'hi')).toBe(' ')
    expect(nextExpectedKey('hi', 'hip')).toBe(' ')
  })
})
