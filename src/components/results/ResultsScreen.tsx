import { useEffect, useRef, useState } from 'react'
import type { PersonalBest, TestResult } from '@/engine'
import {
  loadPersonalBest,
  maybeUpdatePersonalBest,
  useTestSession,
} from '@/state'
import { ResultsChart } from './ResultsChart'

function formatWpm(n: number): string {
  if (!Number.isFinite(n) || n <= 0) return '0'
  return String(Math.round(n))
}

function formatAccuracy(n: number): string {
  if (!Number.isFinite(n) || n <= 0) return '0%'
  return `${Math.round(n)}%`
}

interface PbState {
  best: PersonalBest | null
  isNew: boolean
}

/**
 * Finished-run dialog: final WPM/Raw/acc, char breakdown, personal best,
 * and primary “Next test” (RESTART + refocus handled by TypingArea remount).
 */
export function ResultsScreen() {
  const { state, dispatch } = useTestSession()
  const { status, result } = state
  const nextBtnRef = useRef<HTMLButtonElement>(null)
  const appliedTsRef = useRef<number | null>(null)
  const [pb, setPb] = useState<PbState>({ best: null, isNew: false })

  // Load prior PB, maybe update, then surface comparison once per finished result.
  useEffect(() => {
    if (status !== 'finished' || result == null) return
    if (appliedTsRef.current === result.timestamp) return
    appliedTsRef.current = result.timestamp

    const previous = loadPersonalBest(result.durationSeconds)
    const stored = maybeUpdatePersonalBest(result)
    const isNew =
      stored != null &&
      (previous == null || result.wpm > previous.wpm) &&
      stored.wpm === result.wpm &&
      stored.timestamp === result.timestamp

    setPb({ best: stored, isNew })
  }, [status, result])

  // Initial focus on primary action (a11y focus trap polish is PR 6).
  useEffect(() => {
    if (status !== 'finished' || result == null) return
    nextBtnRef.current?.focus()
  }, [status, result])

  if (status !== 'finished' || result == null) {
    return null
  }

  const onNext = () => {
    dispatch({ type: 'RESTART' })
  }

  return (
    <div
      className="results-screen"
      role="dialog"
      aria-modal="true"
      aria-labelledby="results-title"
    >
      <h2 id="results-title" className="results-screen__title">
        Results
      </h2>

      <div className="results-screen__primary" aria-label="Final stats">
        <Stat label="wpm" value={formatWpm(result.wpm)} emphasize />
        <Stat label="raw" value={formatWpm(result.rawWpm)} />
        <Stat label="acc" value={formatAccuracy(result.accuracy)} />
      </div>

      <ResultsChart metrics={result} />

      <div className="results-screen__detail" aria-label="Character counts">
        <Detail label="missed" value={result.missedChars} />
        <Detail label="correct" value={result.correctChars} />
        <Detail label="incorrect" value={result.incorrectChars} />
        <Detail label="extra" value={result.extraChars} />
      </div>

      <PersonalBestBlock
        result={result}
        best={pb.best}
        isNew={pb.isNew}
      />

      <button
        ref={nextBtnRef}
        type="button"
        className="results-screen__next"
        onClick={onNext}
      >
        Next test
      </button>

      <p className="results-screen__help">
        Accuracy is based on characters you typed. Skipped letters are counted
        as Missed separately. Esc restarts.
      </p>
    </div>
  )
}

function Stat({
  label,
  value,
  emphasize = false,
}: {
  label: string
  value: string
  emphasize?: boolean
}) {
  return (
    <div
      className={
        emphasize
          ? 'results-screen__stat results-screen__stat--emphasize'
          : 'results-screen__stat'
      }
    >
      <span className="results-screen__stat-label">{label}</span>
      <span className="results-screen__stat-value">{value}</span>
    </div>
  )
}

function Detail({ label, value }: { label: string; value: number }) {
  return (
    <div className="results-screen__detail-item">
      <span className="results-screen__detail-label">{label}</span>
      <span className="results-screen__detail-value">{value}</span>
    </div>
  )
}

function PersonalBestBlock({
  result,
  best,
  isNew,
}: {
  result: TestResult
  best: PersonalBest | null
  isNew: boolean
}) {
  const duration = result.durationSeconds

  if (best == null) {
    return (
      <div className="results-screen__pb" aria-label="Personal best">
        <span className="results-screen__pb-label">
          personal best ({duration}s)
        </span>
        <span className="results-screen__pb-value">—</span>
      </div>
    )
  }

  return (
    <div className="results-screen__pb" aria-label="Personal best">
      <span className="results-screen__pb-label">
        personal best ({duration}s)
        {isNew ? (
          <span className="results-screen__pb-badge"> new!</span>
        ) : null}
      </span>
      <span className="results-screen__pb-value">
        {formatWpm(best.wpm)} wpm · {formatAccuracy(best.accuracy)}
      </span>
    </div>
  )
}
