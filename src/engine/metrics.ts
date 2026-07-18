import type { LiveMetrics, WordAttempt } from './types'

/** Below this elapsed time, WPM and Raw WPM are forced to 0. */
export const WPM_FLOOR_MS = 100

export const EMPTY_METRICS: LiveMetrics = {
  correctChars: 0,
  incorrectChars: 0,
  extraChars: 0,
  missedChars: 0,
  wpm: 0,
  rawWpm: 0,
  accuracy: 0,
  charsTyped: 0,
}

/**
 * Aggregate live/finish metrics from attempts.
 * ctx is required — live path always passes finished: false.
 * Spaces are never counted as characters.
 */
export function computeMetrics(
  attempts: WordAttempt[],
  elapsedMs: number,
  ctx: { finished: boolean; wordIndex: number },
): LiveMetrics {
  let correctChars = 0
  let incorrectChars = 0
  let extraChars = 0
  let missedChars = 0

  const limit = Math.min(attempts.length - 1, ctx.wordIndex)

  for (let i = 0; i <= limit; i++) {
    const attempt = attempts[i]
    if (attempt === undefined) continue

    const { target, typed, committed } = attempt

    for (let c = 0; c < typed.length; c++) {
      if (c >= target.length) {
        extraChars++
      } else if (typed[c] === target[c]) {
        correctChars++
      } else {
        incorrectChars++
      }
    }

    const untypedRemainder = Math.max(0, target.length - typed.length)
    if (committed || (ctx.finished && i === ctx.wordIndex)) {
      missedChars += untypedRemainder
    }
  }

  const charsTyped = correctChars + incorrectChars + extraChars
  const accuracy = (correctChars / Math.max(1, charsTyped)) * 100

  if (elapsedMs < WPM_FLOOR_MS) {
    return {
      correctChars,
      incorrectChars,
      extraChars,
      missedChars,
      wpm: 0,
      rawWpm: 0,
      accuracy,
      charsTyped,
    }
  }

  const t = elapsedMs / 60_000
  const wpm = correctChars / 5 / t
  const rawWpm = charsTyped / 5 / t

  return {
    correctChars,
    incorrectChars,
    extraChars,
    missedChars,
    wpm,
    rawWpm,
    accuracy,
    charsTyped,
  }
}
