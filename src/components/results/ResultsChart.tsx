import type { LiveMetrics } from '@/engine'

export interface ResultsChartProps {
  metrics: Pick<
    LiveMetrics,
    'correctChars' | 'incorrectChars' | 'extraChars' | 'missedChars'
  >
}

interface BarItem {
  key: string
  label: string
  value: number
  className: string
}

/**
 * Simple horizontal stats grid / bar breakdown for finished metrics.
 * No chart library — proportional bars from char counts.
 */
export function ResultsChart({ metrics }: ResultsChartProps) {
  const items: BarItem[] = [
    {
      key: 'correct',
      label: 'correct',
      value: metrics.correctChars,
      className: 'results-chart__bar--correct',
    },
    {
      key: 'incorrect',
      label: 'incorrect',
      value: metrics.incorrectChars,
      className: 'results-chart__bar--incorrect',
    },
    {
      key: 'extra',
      label: 'extra',
      value: metrics.extraChars,
      className: 'results-chart__bar--extra',
    },
    {
      key: 'missed',
      label: 'missed',
      value: metrics.missedChars,
      className: 'results-chart__bar--missed',
    },
  ]

  const max = Math.max(1, ...items.map((i) => i.value))

  return (
    <div className="results-chart" aria-label="Character breakdown">
      {items.map((item) => {
        const pct = Math.round((item.value / max) * 100)
        return (
          <div key={item.key} className="results-chart__row">
            <span className="results-chart__label">{item.label}</span>
            <div className="results-chart__track" aria-hidden="true">
              <div
                className={`results-chart__bar ${item.className}`}
                style={{ width: `${pct}%` }}
              />
            </div>
            <span className="results-chart__value">{item.value}</span>
          </div>
        )
      })}
    </div>
  )
}
