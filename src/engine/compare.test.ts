import { describe, expect, it } from 'vitest'
import { classifyWord, normalizeInsert } from './compare'

describe('normalizeInsert', () => {
  it('lowercases A → a', () => {
    expect(normalizeInsert('A')).toBe('a')
  })

  it('returns digit as null', () => {
    expect(normalizeInsert('5')).toBeNull()
  })

  it('returns space as space', () => {
    expect(normalizeInsert(' ')).toBe(' ')
  })

  it('returns emoji as null', () => {
    expect(normalizeInsert('😀')).toBeNull()
  })

  it('rejects multi-char and empty', () => {
    expect(normalizeInsert('')).toBeNull()
    expect(normalizeInsert('ab')).toBeNull()
  })

  it('accepts lowercase letters', () => {
    expect(normalizeInsert('z')).toBe('z')
  })

  it('rejects punctuation', () => {
    expect(normalizeInsert('.')).toBeNull()
    expect(normalizeInsert('-')).toBeNull()
  })
})

describe('classifyWord', () => {
  it('empty typed → all pending', () => {
    expect(classifyWord('hello', '')).toEqual([
      'pending',
      'pending',
      'pending',
      'pending',
      'pending',
    ])
  })

  it('partial correct', () => {
    expect(classifyWord('hello', 'he')).toEqual([
      'correct',
      'correct',
      'pending',
      'pending',
      'pending',
    ])
  })

  it('incorrect chars', () => {
    expect(classifyWord('cat', 'cot')).toEqual([
      'correct',
      'incorrect',
      'correct',
    ])
  })

  it('extras beyond target', () => {
    expect(classifyWord('hi', 'hill')).toEqual([
      'correct',
      'correct',
      'extra',
      'extra',
    ])
  })

  it('empty target with typed → extras', () => {
    expect(classifyWord('', 'ab')).toEqual(['extra', 'extra'])
  })
})
