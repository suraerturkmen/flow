/**
 * Standard QWERTY touch-typing finger map for Latin a–z and Space.
 * Phase 2 coach UI only — not used by the typing engine.
 */

export type FingerId =
  | 'LP' // left pinky
  | 'LR' // left ring
  | 'LM' // left middle
  | 'LI' // left index
  | 'TH' // thumbs (space)
  | 'RI' // right index
  | 'RM' // right middle
  | 'RR' // right ring
  | 'RP' // right pinky

/** Lowercase letter / space → recommended finger. */
export const KEY_TO_FINGER: Readonly<Record<string, FingerId>> = {
  q: 'LP',
  a: 'LP',
  z: 'LP',
  w: 'LR',
  s: 'LR',
  x: 'LR',
  e: 'LM',
  d: 'LM',
  c: 'LM',
  r: 'LI',
  f: 'LI',
  v: 'LI',
  t: 'LI',
  g: 'LI',
  b: 'LI',
  y: 'RI',
  h: 'RI',
  n: 'RI',
  u: 'RI',
  j: 'RI',
  m: 'RI',
  i: 'RM',
  k: 'RM',
  o: 'RR',
  l: 'RR',
  p: 'RP',
  ' ': 'TH',
}

export function fingerForKey(key: string): FingerId | null {
  if (key.length === 0) return null
  const normalized = key === ' ' ? ' ' : key.toLowerCase()
  return KEY_TO_FINGER[normalized] ?? null
}

/**
 * Next expected key for coach highlight:
 * - target[typed.length] while still inside the word
 * - space when typed has reached (or passed) the target length
 */
export function nextExpectedKey(target: string, typed: string): string {
  if (typed.length < target.length) {
    const ch = target[typed.length]
    return ch ?? ' '
  }
  return ' '
}
