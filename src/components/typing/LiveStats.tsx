export interface LiveStatsProps {
  wpm: number
  rawWpm: number
  accuracy: number
  /** Remaining time in ms (countdown). */
  timeLeftMs: number
}

function formatWpm(n: number): string {
  if (!Number.isFinite(n) || n <= 0) return '0'
  return String(Math.round(n))
}

function formatAccuracy(n: number): string {
  if (!Number.isFinite(n) || n <= 0) return '0%'
  return `${Math.round(n)}%`
}

function formatTimeLeft(ms: number): string {
  if (!Number.isFinite(ms) || ms <= 0) return '0'
  return String(Math.ceil(ms / 1000))
}

/**
 * Read-only live stats strip. Values are driven by props (session metrics /
 * timeLeft). Live wiring of timer + input is PR 4b; SR throttling is PR 6.
 */
export function LiveStats({
  wpm,
  rawWpm,
  accuracy,
  timeLeftMs,
}: LiveStatsProps) {
  return (
    <div className="live-stats" aria-label="Live stats">
      <div className="live-stats__item">
        <span className="live-stats__label">wpm</span>
        <span className="live-stats__value">{formatWpm(wpm)}</span>
      </div>
      <div className="live-stats__item">
        <span className="live-stats__label">raw</span>
        <span className="live-stats__value">{formatWpm(rawWpm)}</span>
      </div>
      <div className="live-stats__item">
        <span className="live-stats__label">acc</span>
        <span className="live-stats__value">{formatAccuracy(accuracy)}</span>
      </div>
      <div className="live-stats__item">
        <span className="live-stats__label">time</span>
        <span className="live-stats__value">{formatTimeLeft(timeLeftMs)}</span>
      </div>
    </div>
  )
}
