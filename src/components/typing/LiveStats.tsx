import { useEffect, useRef, useState } from 'react'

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
 * Read-only live stats strip.
 *
 * SR policy (design a11y):
 * - Timer: `role="timer"` + `aria-live="polite"`, ≤1 update/s (throttled)
 * - WPM: finish-only via ResultsScreen dialog — no live region here (avoids noise)
 * Visual values update every render for sighted users.
 */
export function LiveStats({
  wpm,
  rawWpm,
  accuracy,
  timeLeftMs,
}: LiveStatsProps) {
  const visualSeconds = formatTimeLeft(timeLeftMs)

  // SR announcement — max 1 update per second even if props jump around.
  const [liveSeconds, setLiveSeconds] = useState(visualSeconds)
  const liveSecondsRef = useRef(visualSeconds)
  const lastAnnounceAtRef = useRef(0)
  const pendingRef = useRef<string | null>(null)
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null)

  useEffect(() => {
    liveSecondsRef.current = liveSeconds
  }, [liveSeconds])

  useEffect(() => {
    if (visualSeconds === liveSecondsRef.current && pendingRef.current === null) {
      return
    }

    const schedule = (value: string, delay: number) => {
      if (timerRef.current != null) {
        clearTimeout(timerRef.current)
      }
      timerRef.current = setTimeout(() => {
        timerRef.current = null
        const next = pendingRef.current ?? value
        pendingRef.current = null
        lastAnnounceAtRef.current =
          typeof performance !== 'undefined' ? performance.now() : Date.now()
        liveSecondsRef.current = next
        setLiveSeconds(next)
      }, delay)
    }

    const now =
      typeof performance !== 'undefined' ? performance.now() : Date.now()
    const sinceLast = now - lastAnnounceAtRef.current
    const canAnnounceNow =
      lastAnnounceAtRef.current === 0 || sinceLast >= 1000

    if (canAnnounceNow) {
      // Defer setState to macrotask so we are not sync-in-effect (lint).
      pendingRef.current = visualSeconds
      schedule(visualSeconds, 0)
      return
    }

    pendingRef.current = visualSeconds
    if (timerRef.current == null) {
      schedule(visualSeconds, Math.max(0, 1000 - sinceLast))
    }

    return () => {
      // Timer cleared only on unmount; keep across prop churn mid-window
    }
  }, [visualSeconds])

  useEffect(() => {
    return () => {
      if (timerRef.current != null) {
        clearTimeout(timerRef.current)
      }
    }
  }, [])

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
        {/* Sighted countdown — immediate whole-second display */}
        <span className="live-stats__value" aria-hidden="true">
          {visualSeconds}
        </span>
        {/*
          SR timer: polite live region, throttled ≤1/s.
          Distinct copy so visual "16" queries stay unique.
        */}
        <span
          className="visually-hidden"
          role="timer"
          aria-live="polite"
          aria-atomic="true"
        >
          {liveSeconds} seconds remaining
        </span>
      </div>
    </div>
  )
}
