import type { PersonalBest, TestDurationSeconds, TestResult } from '@/engine'
import { loadJson, saveJson } from './storage'

export interface StoredPersonalBestV1 {
  version: 1
  durationSeconds: TestDurationSeconds
  wpm: number
  accuracy: number
  timestamp: number
}

const VALID_DURATIONS: ReadonlySet<number> = new Set([15, 30, 60])

function pbKey(durationSeconds: TestDurationSeconds): string {
  return `pb:${durationSeconds}`
}

function isDuration(v: unknown): v is TestDurationSeconds {
  return typeof v === 'number' && VALID_DURATIONS.has(v)
}

/**
 * Validate metrics before accepting a personal best.
 * Requires finite non-negative WPM and accuracy in [0, 100].
 */
export function isValidPersonalBestMetrics(
  wpm: number,
  accuracy: number,
): boolean {
  return (
    Number.isFinite(wpm) &&
    wpm >= 0 &&
    Number.isFinite(accuracy) &&
    accuracy >= 0 &&
    accuracy <= 100
  )
}

export function parsePersonalBest(raw: unknown): PersonalBest | null {
  if (raw == null || typeof raw !== 'object') return null
  const obj = raw as Record<string, unknown>
  if (obj.version !== 1) return null
  if (!isDuration(obj.durationSeconds)) return null
  if (typeof obj.wpm !== 'number' || typeof obj.accuracy !== 'number') return null
  if (typeof obj.timestamp !== 'number' || !Number.isFinite(obj.timestamp)) {
    return null
  }
  if (!isValidPersonalBestMetrics(obj.wpm, obj.accuracy)) return null

  return {
    durationSeconds: obj.durationSeconds,
    wpm: obj.wpm,
    accuracy: obj.accuracy,
    timestamp: obj.timestamp,
  }
}

export function loadPersonalBest(
  durationSeconds: TestDurationSeconds,
): PersonalBest | null {
  const raw = loadJson<unknown>(pbKey(durationSeconds))
  return parsePersonalBest(raw)
}

export function savePersonalBest(pb: PersonalBest): boolean {
  if (!isValidPersonalBestMetrics(pb.wpm, pb.accuracy)) return false
  if (!isDuration(pb.durationSeconds)) return false

  const payload: StoredPersonalBestV1 = {
    version: 1,
    durationSeconds: pb.durationSeconds,
    wpm: pb.wpm,
    accuracy: pb.accuracy,
    timestamp: pb.timestamp,
  }
  return saveJson(pbKey(pb.durationSeconds), payload)
}

/**
 * Record a personal best from a finished timed run.
 *
 * Rules:
 * - Only call with a full finished result (caller responsibility).
 * - Reject non-finite / out-of-range metrics without throwing.
 * - Higher WPM wins; ties keep the existing record (no accuracy tie-break).
 *
 * @returns the stored best after the attempt (existing or newly written), or null
 *   if metrics were rejected or the write failed with no prior best. Non-null
 *   always reflects durable storage (or the unchanged prior best).
 */
export function maybeUpdatePersonalBest(result: TestResult): PersonalBest | null {
  if (!isValidPersonalBestMetrics(result.wpm, result.accuracy)) {
    return null
  }
  if (!isDuration(result.durationSeconds)) {
    return null
  }

  const existing = loadPersonalBest(result.durationSeconds)
  // Ties keep existing; only strict greater WPM updates.
  if (existing != null && !(result.wpm > existing.wpm)) {
    return existing
  }

  const next: PersonalBest = {
    durationSeconds: result.durationSeconds,
    wpm: result.wpm,
    accuracy: result.accuracy,
    timestamp: result.timestamp,
  }

  if (!savePersonalBest(next)) {
    // Save failed (quota/private mode) — return only what is still stored.
    // Do not surface an in-memory candidate as if it were a recorded PB.
    return existing
  }
  return next
}
