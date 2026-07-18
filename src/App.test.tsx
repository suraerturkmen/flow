import { act, render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import App from './App'
import { removeJson } from '@/state'

/** Dispatch native beforeinput (React onBeforeInput does not bind this event). */
function dispatchInsertText(input: HTMLInputElement, data: string) {
  input.dispatchEvent(
    new InputEvent('beforeinput', {
      bubbles: true,
      cancelable: true,
      inputType: 'insertText',
      data,
    }),
  )
}

/** Active word target text from rendered char spans. */
function getActiveWordTarget(): string {
  const active = document.querySelector('.word--active')
  if (!active) return ''
  return [...active.querySelectorAll('.char')]
    .map((el) => el.textContent ?? '')
    .join('')
}

function clearStorage() {
  removeJson('pb:15')
  removeJson('pb:30')
  removeJson('pb:60')
  removeJson('settings')
}

describe('App', () => {
  beforeEach(() => {
    clearStorage()
  })

  afterEach(() => {
    clearStorage()
  })

  it('renders the Flow shell with ConfigBar, TypingArea, and footer help', async () => {
    render(<App />)
    expect(screen.getByRole('heading', { name: 'Flow' })).toBeInTheDocument()

    const version = import.meta.env.VITE_APP_VERSION
    expect(version).toBeTruthy()
    expect(screen.getByText(`v${version}`)).toBeInTheDocument()

    expect(screen.getByRole('group', { name: /test duration/i })).toBeInTheDocument()
    expect(screen.getByRole('button', { name: '15s' })).toBeInTheDocument()
    expect(screen.getByRole('button', { name: '30s' })).toBeInTheDocument()
    expect(screen.getByRole('button', { name: '60s' })).toBeInTheDocument()

    // Typing surface shell
    expect(screen.getByLabelText('Live stats')).toBeInTheDocument()
    expect(screen.getByLabelText('Typing input')).toBeInTheDocument()
    await waitFor(() => {
      expect(document.querySelectorAll('.char').length).toBeGreaterThan(0)
    })

    // Footer shortcut help (SR-friendly)
    expect(
      screen.getByLabelText(/keyboard shortcuts/i),
    ).toBeInTheDocument()
    expect(screen.getByText(/restart/i)).toBeInTheDocument()
    expect(screen.getByText(/duration/i)).toBeInTheDocument()
  })

  it('selects duration pill and marks it pressed', async () => {
    const user = userEvent.setup()
    render(<App />)

    const pill15 = screen.getByRole('button', { name: '15s' })
    const pill30 = screen.getByRole('button', { name: '30s' })

    // Default duration is 30
    expect(pill30).toHaveAttribute('aria-pressed', 'true')
    expect(pill15).toHaveAttribute('aria-pressed', 'false')

    await user.click(pill15)
    expect(pill15).toHaveAttribute('aria-pressed', 'true')
    expect(pill30).toHaveAttribute('aria-pressed', 'false')
  })

  it('duration hotkeys 1/2/3 work when idle via useHotkeys', async () => {
    const user = userEvent.setup()
    render(<App />)

    const pill15 = screen.getByRole('button', { name: '15s' })
    const pill30 = screen.getByRole('button', { name: '30s' })
    expect(pill30).toHaveAttribute('aria-pressed', 'true')

    // Focus is on typing input; digits are not valid chars — hotkeys still apply when idle
    await user.keyboard('1')
    await waitFor(() => {
      expect(pill15).toHaveAttribute('aria-pressed', 'true')
    })
  })
})

/**
 * Full-ish App integration: idle → type (beforeinput) → finish → results → restart → idle+focus.
 * Timer driven via injectable rAF + performance.now (same approach as useTestTimer tests).
 */
describe('App typing loop', () => {
  let rafCbs: FrameRequestCallback[]
  let now: number
  let origRaf: typeof requestAnimationFrame
  let origCaf: typeof cancelAnimationFrame
  let origPerfNow: typeof performance.now

  beforeEach(() => {
    clearStorage()
    rafCbs = []
    now = 0
    origRaf = globalThis.requestAnimationFrame
    origCaf = globalThis.cancelAnimationFrame
    origPerfNow = performance.now.bind(performance)

    globalThis.requestAnimationFrame = (cb: FrameRequestCallback) => {
      rafCbs.push(cb)
      return rafCbs.length
    }
    globalThis.cancelAnimationFrame = vi.fn()
    performance.now = () => now
  })

  afterEach(() => {
    globalThis.requestAnimationFrame = origRaf
    globalThis.cancelAnimationFrame = origCaf
    performance.now = origPerfNow
    clearStorage()
  })

  function flushFramesUntil(
    predicate: () => boolean,
    advanceTo: number,
    maxFrames = 40,
  ) {
    for (let i = 0; i < maxFrames && !predicate(); i++) {
      now = advanceTo
      const cb = rafCbs[rafCbs.length - 1]
      act(() => {
        cb?.(now)
      })
    }
  }

  it('types letters, finishes to results, and restarts to idle with focused input', async () => {
    const user = userEvent.setup()
    render(<App />)

    const input = screen.getByLabelText('Typing input') as HTMLInputElement
    await waitFor(() => {
      expect(input).toHaveFocus()
      expect(document.querySelectorAll('.char').length).toBeGreaterThan(0)
    })

    // Type the first word correctly via native beforeinput, then Space
    const firstWord = getActiveWordTarget()
    expect(firstWord.length).toBeGreaterThan(0)

    for (const ch of firstWord) {
      act(() => {
        dispatchInsertText(input, ch)
      })
    }
    // Commit word with space
    act(() => {
      dispatchInsertText(input, ' ')
    })

    // At least first word chars should show correct status
    await waitFor(() => {
      const correct = document.querySelectorAll('.char[data-status="correct"]')
      expect(correct.length).toBeGreaterThanOrEqual(firstWord.length)
    })
    expect(input.value).toBe('')

    // Type a few more arbitrary letters on the next word (may be wrong — fine)
    act(() => {
      dispatchInsertText(input, 'a')
      dispatchInsertText(input, 'b')
    })
    await waitFor(() => {
      expect(
        document.querySelectorAll(
          '.char[data-status="correct"], .char[data-status="incorrect"]',
        ).length,
      ).toBeGreaterThan(firstWord.length)
    })

    // Advance mocked clock past default 30s duration → FINISH via useTestTimer
    const durationMs = 30_000
    flushFramesUntil(
      () => screen.queryByRole('dialog', { name: /results/i }) != null,
      durationMs,
    )

    const dialog = await screen.findByRole('dialog', { name: /results/i })
    expect(dialog).toBeInTheDocument()
    expect(screen.getByLabelText('Final stats')).toBeInTheDocument()
    expect(
      screen.getByRole('button', { name: 'Next test' }),
    ).toBeInTheDocument()
    // Typing surface unmounted while finished
    expect(screen.queryByLabelText('Typing input')).not.toBeInTheDocument()

    // Next test → RESTART → idle + TypingArea remount autofocuses input
    await user.click(screen.getByRole('button', { name: 'Next test' }))

    await waitFor(() => {
      expect(
        screen.queryByRole('dialog', { name: /results/i }),
      ).not.toBeInTheDocument()
    })

    const inputAfter = screen.getByLabelText('Typing input') as HTMLInputElement
    await waitFor(() => {
      expect(inputAfter).toHaveFocus()
    })
    expect(inputAfter).not.toHaveAttribute('readonly')
    // Fresh passage present
    await waitFor(() => {
      expect(document.querySelectorAll('.char').length).toBeGreaterThan(0)
    })
  })

  it('Esc from finished restarts and focuses typing input', async () => {
    const user = userEvent.setup()
    render(<App />)

    const input = screen.getByLabelText('Typing input') as HTMLInputElement
    await waitFor(() => {
      expect(input).toHaveFocus()
    })

    // Start run + finish quickly
    act(() => {
      dispatchInsertText(input, 'x')
    })
    flushFramesUntil(
      () => screen.queryByRole('dialog', { name: /results/i }) != null,
      30_000,
    )
    expect(
      await screen.findByRole('dialog', { name: /results/i }),
    ).toBeInTheDocument()

    await user.keyboard('{Escape}')

    await waitFor(() => {
      expect(
        screen.queryByRole('dialog', { name: /results/i }),
      ).not.toBeInTheDocument()
    })

    const inputAfter = screen.getByLabelText('Typing input')
    await waitFor(() => {
      expect(inputAfter).toHaveFocus()
    })
  })

  it('Enter on results starts next test and focuses input', async () => {
    const user = userEvent.setup()
    render(<App />)

    const input = screen.getByLabelText('Typing input') as HTMLInputElement
    await waitFor(() => {
      expect(input).toHaveFocus()
    })

    act(() => {
      dispatchInsertText(input, 'z')
    })
    flushFramesUntil(
      () => screen.queryByRole('dialog', { name: /results/i }) != null,
      30_000,
    )
    const nextBtn = await screen.findByRole('button', { name: 'Next test' })
    await waitFor(() => {
      expect(nextBtn).toHaveFocus()
    })

    await user.keyboard('{Enter}')

    await waitFor(() => {
      expect(
        screen.queryByRole('dialog', { name: /results/i }),
      ).not.toBeInTheDocument()
    })
    await waitFor(() => {
      expect(screen.getByLabelText('Typing input')).toHaveFocus()
    })
  })
})
