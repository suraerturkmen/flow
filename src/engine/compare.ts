import type { CharStatus } from './types'

/**
 * Normalize a single insertText character before applyChar.
 * Space → ' '; letters lowercased a–z only; else null.
 */
export function normalizeInsert(raw: string): string | null {
  if (raw.length !== 1) return null
  if (raw === ' ') return ' '
  const lower = raw.toLowerCase()
  if (lower < 'a' || lower > 'z') return null
  return lower
}

/** Classify each character position of typed vs target. */
export function classifyWord(target: string, typed: string): CharStatus[] {
  const len = Math.max(target.length, typed.length)
  const out: CharStatus[] = []
  for (let i = 0; i < len; i++) {
    if (i >= typed.length) {
      out.push('pending')
    } else if (i >= target.length) {
      out.push('extra')
    } else if (typed[i] === target[i]) {
      out.push('correct')
    } else {
      out.push('incorrect')
    }
  }
  return out
}
