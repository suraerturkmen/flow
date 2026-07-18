import type { TestConfig, TestDurationSeconds } from '@/engine'
import { DEFAULT_CONFIG } from '@/engine'
import { loadJson, saveJson } from './storage'

export interface StoredSettingsV1 {
  version: 1
  durationSeconds: TestDurationSeconds
  caretStyle: TestConfig['caretStyle']
  showKeyboard: boolean
  showFingerHints: boolean
}

const SETTINGS_KEY = 'settings'

const VALID_DURATIONS: ReadonlySet<number> = new Set([15, 30, 60])
const VALID_CARET: ReadonlySet<string> = new Set(['bar', 'block', 'outline'])

export function defaultSettings(): StoredSettingsV1 {
  return {
    version: 1,
    durationSeconds: DEFAULT_CONFIG.durationSeconds,
    caretStyle: DEFAULT_CONFIG.caretStyle,
    showKeyboard: DEFAULT_CONFIG.showKeyboard,
    showFingerHints: DEFAULT_CONFIG.showFingerHints,
  }
}

function isDuration(v: unknown): v is TestDurationSeconds {
  return typeof v === 'number' && VALID_DURATIONS.has(v)
}

function isCaretStyle(v: unknown): v is TestConfig['caretStyle'] {
  return typeof v === 'string' && VALID_CARET.has(v)
}

/**
 * Validate raw storage payload into StoredSettingsV1.
 * Unknown/missing version or invalid fields → defaults (partial merge of valid fields).
 */
export function parseSettings(raw: unknown): StoredSettingsV1 {
  const defaults = defaultSettings()
  if (raw == null || typeof raw !== 'object') return defaults

  const obj = raw as Record<string, unknown>
  if (obj.version !== 1) return defaults

  return {
    version: 1,
    durationSeconds: isDuration(obj.durationSeconds)
      ? obj.durationSeconds
      : defaults.durationSeconds,
    caretStyle: isCaretStyle(obj.caretStyle) ? obj.caretStyle : defaults.caretStyle,
    showKeyboard:
      typeof obj.showKeyboard === 'boolean'
        ? obj.showKeyboard
        : defaults.showKeyboard,
    showFingerHints:
      typeof obj.showFingerHints === 'boolean'
        ? obj.showFingerHints
        : defaults.showFingerHints,
  }
}

export function loadSettings(): StoredSettingsV1 {
  const raw = loadJson<unknown>(SETTINGS_KEY)
  return parseSettings(raw)
}

export function saveSettings(settings: StoredSettingsV1): boolean {
  const payload: StoredSettingsV1 = {
    version: 1,
    durationSeconds: settings.durationSeconds,
    caretStyle: settings.caretStyle,
    showKeyboard: settings.showKeyboard,
    showFingerHints: settings.showFingerHints,
  }
  return saveJson(SETTINGS_KEY, payload)
}

/** Map stored settings onto a full TestConfig (mode/language from defaults). */
export function settingsToConfig(settings: StoredSettingsV1): TestConfig {
  return {
    ...DEFAULT_CONFIG,
    durationSeconds: settings.durationSeconds,
    caretStyle: settings.caretStyle,
    showKeyboard: settings.showKeyboard,
    showFingerHints: settings.showFingerHints,
  }
}

/** Extract persistable settings from live config. */
export function configToSettings(config: TestConfig): StoredSettingsV1 {
  return {
    version: 1,
    durationSeconds: config.durationSeconds,
    caretStyle: config.caretStyle,
    showKeyboard: config.showKeyboard,
    showFingerHints: config.showFingerHints,
  }
}
