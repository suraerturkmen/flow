import { describe, expect, it, vi } from 'vitest'
import {
  applyBackspace,
  applyChar,
  applyTick,
  createInitialSession,
  finishSession,
  restartSession,
  setDuration,
  DEFAULT_CONFIG,
} from './session'
import { INITIAL_WORD_COUNT, EXTEND_CHUNK, EXTEND_THRESHOLD } from './wordGenerator'
import type { TestSessionState } from './types'

function session(overrides?: Partial<typeof DEFAULT_CONFIG>): TestSessionState {
  return createInitialSession({ ...DEFAULT_CONFIG, ...overrides })
}

/** Type a full string of letters (no spaces). */
function typeLetters(s: TestSessionState, text: string, now = 1000): TestSessionState {
  let state = s
  for (const ch of text) {
    state = applyChar(state, ch, now)
  }
  return state
}

describe('createInitialSession / restartSession / setDuration', () => {
  it('creates idle session with words and generation 1', () => {
    const s = session()
    expect(s.status).toBe('idle')
    expect(s.words).toHaveLength(INITIAL_WORD_COUNT)
    expect(s.wordIndex).toBe(0)
    expect(s.startedAt).toBeNull()
    expect(s.timerGeneration).toBe(1)
    expect(s.timeLeftMs).toBe(30_000)
    expect(s.result).toBeNull()
    expect(s.attempts).toHaveLength(1)
    expect(s.attempts[0]?.target).toBe(s.words[0])
  })

  it('restart bumps timerGeneration and resets', () => {
    let s = session()
    s = applyChar(s, 'a', 100)
    const gen = s.timerGeneration
    s = restartSession(s)
    expect(s.status).toBe('idle')
    expect(s.timerGeneration).toBe(gen + 1)
    expect(s.startedAt).toBeNull()
    expect(s.wordIndex).toBe(0)
    expect(s.attempts[0]?.typed).toBe('')
  })

  it('setDuration no-op if running', () => {
    let s = session()
    s = applyChar(s, 'a', 100)
    expect(s.status).toBe('running')
    const gen = s.timerGeneration
    const next = setDuration(s, 60)
    expect(next).toBe(s)
    expect(next.config.durationSeconds).toBe(30)
    expect(next.timerGeneration).toBe(gen)
  })

  it('setDuration when idle resyncs timeLeftMs and bumps generation', () => {
    const s = session()
    const gen = s.timerGeneration
    const next = setDuration(s, 15)
    expect(next.config.durationSeconds).toBe(15)
    expect(next.timeLeftMs).toBe(15_000)
    expect(next.timerGeneration).toBe(gen + 1)
    expect(next.startedAt).toBeNull()
  })

  it('setDuration from finished fully resets (no dirty typed buffer)', () => {
    let s = session()
    s = {
      ...s,
      words: ['cat', ...s.words.slice(1)],
      attempts: [{ target: 'cat', typed: '', committed: false }],
    }
    s = typeLetters(s, 'cat', 1000)
    s = { ...s, timeLeftMs: 0 }
    s = finishSession(s, s.timerGeneration)
    expect(s.status).toBe('finished')
    expect(s.attempts[0]?.typed).toBe('cat')

    const gen = s.timerGeneration
    const next = setDuration(s, 60)
    expect(next.status).toBe('idle')
    expect(next.config.durationSeconds).toBe(60)
    expect(next.timeLeftMs).toBe(60_000)
    expect(next.timerGeneration).toBe(gen + 1)
    expect(next.wordIndex).toBe(0)
    expect(next.attempts).toHaveLength(1)
    expect(next.attempts[0]?.typed).toBe('')
    expect(next.attempts[0]?.committed).toBe(false)
    expect(next.metrics.correctChars).toBe(0)
    expect(next.result).toBeNull()
    expect(next.startedAt).toBeNull()
    // New clean run does not append onto prior typed buffer
    const typed = applyChar(next, 'x', 2000)
    expect(typed.attempts[0]?.typed).toBe('x')
    expect(typed.status).toBe('running')
  })

  it('createInitialSession bumps from prevGeneration', () => {
    const s = createInitialSession(DEFAULT_CONFIG, 7)
    expect(s.timerGeneration).toBe(8)
  })
})

describe('applyChar', () => {
  it('idle→running without bumping timerGeneration', () => {
    const s = session()
    const gen = s.timerGeneration
    const next = applyChar(s, 'a', 500)
    expect(next.status).toBe('running')
    expect(next.startedAt).toBe(500)
    expect(next.timerGeneration).toBe(gen)
    expect(next.attempts[0]?.typed).toBe('a')
  })

  it('Space no-op when typed empty', () => {
    const s = session()
    const next = applyChar(s, ' ', 100)
    expect(next).toEqual(s)
  })

  it('Space commits and advances', () => {
    let s = session()
    // force known target
    s = {
      ...s,
      words: ['hi', 'yo', ...s.words.slice(2)],
      attempts: [{ target: 'hi', typed: '', committed: false }],
    }
    s = typeLetters(s, 'hi', 100)
    s = applyChar(s, ' ', 200)
    expect(s.wordIndex).toBe(1)
    expect(s.attempts[0]?.committed).toBe(true)
    expect(s.attempts[1]?.target).toBe('yo')
    expect(s.attempts[1]?.typed).toBe('')
  })

  it('ignores input when finished', () => {
    let s = session()
    s = applyChar(s, 'a', 100)
    s = finishSession(s, s.timerGeneration)
    expect(s.status).toBe('finished')
    const next = applyChar(s, 'b', 200)
    expect(next).toBe(s)
  })

  it('auto-extends when near end of word list', () => {
    let s = session()
    // shrink words so we're near end
    const short = s.words.slice(0, EXTEND_THRESHOLD + 5)
    s = {
      ...s,
      words: short,
      wordIndex: short.length - EXTEND_THRESHOLD,
      attempts: short.map((w, i) => ({
        target: w,
        typed: i < short.length - EXTEND_THRESHOLD ? w : '',
        committed: i < short.length - EXTEND_THRESHOLD,
      })),
    }
    // type something on current and space to advance
    const idx = s.wordIndex
    const target = s.attempts[idx]?.target ?? 'a'
    s = typeLetters(s, target, 1000)
    const lenBefore = s.words.length
    s = applyChar(s, ' ', 1100)
    expect(s.words.length).toBe(lenBefore + EXTEND_CHUNK)
  })
})

describe('applyBackspace', () => {
  it('removes last char within word', () => {
    let s = session()
    s = typeLetters(s, 'ab', 100)
    s = applyBackspace(s, 200)
    expect(s.attempts[0]?.typed).toBe('a')
  })

  it('backspace across words when typed empty', () => {
    let s = session()
    s = {
      ...s,
      words: ['hi', 'yo', ...s.words.slice(2)],
      attempts: [{ target: 'hi', typed: '', committed: false }],
    }
    s = typeLetters(s, 'hi', 100)
    s = applyChar(s, ' ', 150)
    expect(s.wordIndex).toBe(1)
    s = applyBackspace(s, 200)
    expect(s.wordIndex).toBe(0)
    expect(s.attempts[0]?.committed).toBe(false)
    expect(s.attempts[0]?.typed).toBe('h')
  })

  it('no-op at start with empty typed', () => {
    const s = session()
    expect(applyBackspace(s, 100)).toEqual(s)
  })

  it('no-op when finished', () => {
    let s = session()
    s = applyChar(s, 'a', 100)
    s = finishSession(s, s.timerGeneration)
    expect(applyBackspace(s, 200)).toBe(s)
  })
})

describe('finishSession', () => {
  it('finish mid-word marks remainder missed and freezes', () => {
    let s = session()
    s = {
      ...s,
      words: ['hello', ...s.words.slice(1)],
      attempts: [{ target: 'hello', typed: '', committed: false }],
    }
    s = typeLetters(s, 'hel', 1000)
    s = applyTick(s, 0, s.timerGeneration)
    s = finishSession(s, s.timerGeneration)
    expect(s.status).toBe('finished')
    expect(s.metrics.correctChars).toBe(3)
    expect(s.metrics.missedChars).toBe(2)
    expect(s.result).not.toBeNull()
    expect(applyChar(s, 'x', 2000)).toBe(s)
  })

  it('exact full word no Space finish → wordsCorrect includes it', () => {
    let s = session()
    s = {
      ...s,
      words: ['cat', ...s.words.slice(1)],
      attempts: [{ target: 'cat', typed: '', committed: false }],
    }
    s = typeLetters(s, 'cat', 1000)
    // drain timer
    s = { ...s, timeLeftMs: 0 }
    s = finishSession(s, s.timerGeneration)
    expect(s.result?.wordsCorrect).toBe(1)
    expect(s.attempts[0]?.committed).toBe(false)
  })

  it('stale generation no-ops', () => {
    let s = session()
    s = applyChar(s, 'a', 100)
    const next = finishSession(s, s.timerGeneration + 99)
    expect(next).toBe(s)
  })

  it('idle + matching generation is a no-op', () => {
    const s = session()
    expect(s.status).toBe('idle')
    const next = finishSession(s, s.timerGeneration)
    expect(next).toBe(s)
    expect(next.status).toBe('idle')
    expect(next.result).toBeNull()
  })
})

describe('applyTick', () => {
  it('updates timeLeftMs when generation matches', () => {
    let s = session()
    s = applyChar(s, 'a', 0)
    s = applyTick(s, 25_000, s.timerGeneration)
    expect(s.timeLeftMs).toBe(25_000)
  })

  it('stale generation no-ops', () => {
    let s = session()
    s = applyChar(s, 'a', 0)
    const next = applyTick(s, 1, s.timerGeneration + 1)
    expect(next).toBe(s)
  })
})

describe('timestamp on result', () => {
  it('sets timestamp via Date.now', () => {
    vi.spyOn(Date, 'now').mockReturnValue(1_700_000_000_000)
    let s = session()
    s = applyChar(s, 'a', 100)
    s = finishSession(s, s.timerGeneration)
    expect(s.result?.timestamp).toBe(1_700_000_000_000)
    vi.restoreAllMocks()
  })
})
