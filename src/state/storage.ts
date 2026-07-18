/** localStorage key prefix for all Flow persistence. */
export const STORAGE_PREFIX = 'flow:'

export function storageKey(suffix: string): string {
  return `${STORAGE_PREFIX}${suffix}`
}

/**
 * Safe JSON parse: returns null on missing key, quota errors, or corrupt JSON.
 * Does not throw.
 */
export function loadJson<T>(suffix: string): T | null {
  try {
    const raw = localStorage.getItem(storageKey(suffix))
    if (raw == null || raw === '') return null
    return JSON.parse(raw) as T
  } catch {
    return null
  }
}

/**
 * Safe JSON stringify + setItem. Returns false on failure (quota / private mode).
 * Does not throw.
 */
export function saveJson(suffix: string, value: unknown): boolean {
  try {
    localStorage.setItem(storageKey(suffix), JSON.stringify(value))
    return true
  } catch {
    return false
  }
}

/**
 * Safe removeItem. Returns false on failure.
 */
export function removeJson(suffix: string): boolean {
  try {
    localStorage.removeItem(storageKey(suffix))
    return true
  } catch {
    return false
  }
}
