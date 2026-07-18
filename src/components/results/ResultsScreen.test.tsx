import { render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { useEffect, useRef } from 'react'
import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import type { TestResult } from '@/engine'
import {
  loadPersonalBest,
  maybeUpdatePersonalBest,
  removeJson,
  TestSessionProvider,
  useTestSession,
} from '@/state'
import { ResultsScreen } from './ResultsScreen'
import { ResultsChart } from './ResultsChart'

function seedResult(overrides: Partial<TestResult> = {}): TestResult {
  return {
    correctChars: 50,
    incorrectChars: 2,
    extraChars: 1,
    missedChars: 3,
    wpm: 60,
    rawWpm: 63.6,
    accuracy: 94.3,
    charsTyped: 53,
    durationSeconds: 30,
    elapsedMs: 30_000,
    timestamp: 1_700_000_000_000,
    wordsCorrect: 10,
    wordsAttempted: 11,
    ...overrides,
  }
}

/** Drive session to finished with a fixed result by finishing after one CHAR. */
function FinishOnce() {
  const { state, dispatch } = useTestSession()
  const done = useRef(false)
  useEffect(() => {
    if (done.current) return
    done.current = true
    dispatch({ type: 'CHAR', char: 'a', now: 1000 })
    dispatch({ type: 'FINISH', generation: state.timerGeneration })
  }, [dispatch, state.timerGeneration])
  return null
}

function renderResults() {
  return render(
    <TestSessionProvider>
      <FinishOnce />
      <ResultsScreen />
    </TestSessionProvider>,
  )
}

describe('ResultsScreen', () => {
  beforeEach(() => {
    removeJson('pb:15')
    removeJson('pb:30')
    removeJson('pb:60')
  })

  afterEach(() => {
    removeJson('pb:15')
    removeJson('pb:30')
    removeJson('pb:60')
  })

  it('renders final stats, missed breakdown, and Next test', async () => {
    renderResults()

    expect(
      await screen.findByRole('dialog', { name: /results/i }),
    ).toBeInTheDocument()
    expect(screen.getByLabelText('Final stats')).toBeInTheDocument()
    expect(screen.getByLabelText('Character breakdown')).toBeInTheDocument()
    expect(screen.getByLabelText('Character counts')).toBeInTheDocument()
    // Labels appear in both the chart and the detail row
    expect(screen.getAllByText('missed').length).toBeGreaterThanOrEqual(1)
    expect(screen.getAllByText('correct').length).toBeGreaterThanOrEqual(1)
    expect(screen.getAllByText('incorrect').length).toBeGreaterThanOrEqual(1)
    expect(screen.getAllByText('extra').length).toBeGreaterThanOrEqual(1)
    expect(
      screen.getByText(/Accuracy is based on characters you typed/i),
    ).toBeInTheDocument()
    expect(
      screen.getByRole('button', { name: 'Next test' }),
    ).toBeInTheDocument()
  })

  it('focuses the Next test button when opened', async () => {
    renderResults()
    const btn = await screen.findByRole('button', { name: 'Next test' })
    await waitFor(() => {
      expect(btn).toHaveFocus()
    })
  })

  it('has aria-modal dialog labelled by Results title', async () => {
    renderResults()
    const dialog = await screen.findByRole('dialog', { name: /results/i })
    expect(dialog).toHaveAttribute('aria-modal', 'true')
    expect(dialog).toHaveAttribute('aria-labelledby', 'results-title')
    expect(screen.getByRole('heading', { name: /results/i })).toHaveAttribute(
      'id',
      'results-title',
    )
  })

  it('cycles Tab within the dialog (focus trap-ish)', async () => {
    const user = userEvent.setup()
    renderResults()
    const btn = await screen.findByRole('button', { name: 'Next test' })
    await waitFor(() => {
      expect(btn).toHaveFocus()
    })

    // Only one focusable control — Tab should keep focus on it
    await user.keyboard('{Tab}')
    expect(btn).toHaveFocus()

    await user.keyboard('{Shift>}{Tab}{/Shift}')
    expect(btn).toHaveFocus()
  })

  it('Next test dispatches RESTART and unmounts results', async () => {
    const user = userEvent.setup()
    renderResults()

    const btn = await screen.findByRole('button', { name: 'Next test' })
    await user.click(btn)

    await waitFor(() => {
      expect(
        screen.queryByRole('dialog', { name: /results/i }),
      ).not.toBeInTheDocument()
    })
  })

  it('records a personal best on finish and shows new badge', async () => {
    renderResults()

    expect(await screen.findByLabelText('Personal best')).toBeInTheDocument()

    await waitFor(() => {
      const stored = loadPersonalBest(30)
      expect(stored).not.toBeNull()
      expect(stored?.durationSeconds).toBe(30)
    })

    // First PB for duration is always a new best
    expect(screen.getByText(/new!/i)).toBeInTheDocument()
  })

  it('does not mark new when existing PB has higher WPM', async () => {
    maybeUpdatePersonalBest(
      seedResult({ wpm: 999, accuracy: 100, timestamp: 1 }),
    )

    renderResults()

    expect(await screen.findByLabelText('Personal best')).toBeInTheDocument()

    await waitFor(() => {
      expect(loadPersonalBest(30)?.wpm).toBe(999)
    })
    expect(screen.queryByText(/new!/i)).not.toBeInTheDocument()
    expect(screen.getByText(/999 wpm/i)).toBeInTheDocument()
  })
})

describe('ResultsChart', () => {
  it('renders labels and values for the four char buckets', () => {
    render(
      <ResultsChart
        metrics={{
          correctChars: 40,
          incorrectChars: 5,
          extraChars: 2,
          missedChars: 8,
        }}
      />,
    )
    expect(screen.getByLabelText('Character breakdown')).toBeInTheDocument()
    expect(screen.getByText('correct')).toBeInTheDocument()
    expect(screen.getByText('40')).toBeInTheDocument()
    expect(screen.getByText('incorrect')).toBeInTheDocument()
    expect(screen.getByText('5')).toBeInTheDocument()
    expect(screen.getByText('extra')).toBeInTheDocument()
    expect(screen.getByText('2')).toBeInTheDocument()
    expect(screen.getByText('missed')).toBeInTheDocument()
    expect(screen.getByText('8')).toBeInTheDocument()
  })
})
