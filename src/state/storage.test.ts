import { afterEach, describe, expect, it, vi } from 'vitest'
import {
  STORAGE_PREFIX,
  loadJson,
  removeJson,
  saveJson,
  storageKey,
} from './storage'
import { loadSettings, parseSettings, saveSettings, defaultSettings } from './settings'

describe('storage', () => {
  afterEach(() => {
    removeJson('test-key')
    removeJson('settings')
    vi.restoreAllMocks()
  })

  it('prefixes keys with flow:', () => {
    expect(STORAGE_PREFIX).toBe('flow:')
    expect(storageKey('settings')).toBe('flow:settings')
    expect(storageKey('pb:30')).toBe('flow:pb:30')
  })

  it('round-trips JSON', () => {
    expect(saveJson('test-key', { a: 1, b: 'x' })).toBe(true)
    expect(loadJson<{ a: number; b: string }>('test-key')).toEqual({
      a: 1,
      b: 'x',
    })
  })

  it('returns null for missing keys', () => {
    expect(loadJson('missing-never-set')).toBeNull()
  })

  it('returns null for corrupt JSON without throwing', () => {
    localStorage.setItem(storageKey('test-key'), '{not-json')
    expect(loadJson('test-key')).toBeNull()
  })

  it('returns null for empty string value', () => {
    localStorage.setItem(storageKey('test-key'), '')
    expect(loadJson('test-key')).toBeNull()
  })

  it('saveJson returns false when setItem throws', () => {
    vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => {
      throw new DOMException('QuotaExceededError')
    })
    expect(saveJson('test-key', { x: 1 })).toBe(false)
  })

  it('loadJson returns null when getItem throws', () => {
    vi.spyOn(Storage.prototype, 'getItem').mockImplementation(() => {
      throw new Error('denied')
    })
    expect(loadJson('test-key')).toBeNull()
  })
})

describe('settings', () => {
  afterEach(() => {
    removeJson('settings')
  })

  it('defaults match DEFAULT_CONFIG-derived values', () => {
    const d = defaultSettings()
    expect(d.version).toBe(1)
    expect(d.durationSeconds).toBe(30)
    expect(d.caretStyle).toBe('bar')
    expect(d.showKeyboard).toBe(false)
    expect(d.showFingerHints).toBe(false)
  })

  it('loadSettings returns defaults when empty', () => {
    expect(loadSettings()).toEqual(defaultSettings())
  })

  it('round-trips settings', () => {
    const s = {
      version: 1 as const,
      durationSeconds: 15 as const,
      caretStyle: 'block' as const,
      showKeyboard: true,
      showFingerHints: false,
    }
    expect(saveSettings(s)).toBe(true)
    expect(loadSettings()).toEqual(s)
  })

  it('parseSettings falls back on unknown version', () => {
    expect(parseSettings({ version: 99, durationSeconds: 15 })).toEqual(
      defaultSettings(),
    )
  })

  it('parseSettings falls back on corrupt payload', () => {
    expect(parseSettings(null)).toEqual(defaultSettings())
    expect(parseSettings('nope')).toEqual(defaultSettings())
  })

  it('parseSettings keeps valid fields, defaults invalid ones', () => {
    const parsed = parseSettings({
      version: 1,
      durationSeconds: 99,
      caretStyle: 'block',
      showKeyboard: true,
      showFingerHints: 'yes',
    })
    expect(parsed.durationSeconds).toBe(30) // invalid → default
    expect(parsed.caretStyle).toBe('block')
    expect(parsed.showKeyboard).toBe(true)
    expect(parsed.showFingerHints).toBe(false)
  })

  it('loadSettings recovers from corrupt stored JSON', () => {
    localStorage.setItem(storageKey('settings'), '!!!')
    expect(loadSettings()).toEqual(defaultSettings())
  })
})
