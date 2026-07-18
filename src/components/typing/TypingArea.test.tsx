import { render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it } from 'vitest'
import { TestSessionProvider, useTestSession } from '@/state'
import { useEffect, useRef } from 'react'
import { TypingArea } from './TypingArea'
import { Word } from './Word'
import { Caret } from './Caret'
import { LiveStats } from './LiveStats'

function renderTypingArea() {
  return render(
    <TestSessionProvider>
      <TypingArea />
    </TestSessionProvider>,
  )
}

describe('TypingArea', () => {
  it('renders live stats, passage chars, caret, and hidden typing input', async () => {
    renderTypingArea()

    expect(screen.getByLabelText('Live stats')).toBeInTheDocument()
    expect(screen.getByText('wpm')).toBeInTheDocument()
    expect(screen.getByText('raw')).toBeInTheDocument()
    expect(screen.getByText('acc')).toBeInTheDocument()
    expect(screen.getByText('time')).toBeInTheDocument()

    const input = screen.getByLabelText('Typing input')
    expect(input).toBeInTheDocument()
    expect(input).toHaveAttribute('autocomplete', 'off')
    expect(input).toHaveAttribute('autocapitalize', 'off')
    expect(input).toHaveAttribute('spellcheck', 'false')
    expect(input).not.toHaveAttribute('readonly')

    // Session starts with generated words → char spans present
    await waitFor(() => {
      const chars = document.querySelectorAll('.char')
      expect(chars.length).toBeGreaterThan(0)
    })

    // Active word has a caret sibling
    expect(document.querySelector('.caret')).toBeInTheDocument()
    expect(document.querySelector('.word--active')).toBeInTheDocument()
  })

  it('autofocuses the hidden input on mount (no blur overlay)', async () => {
    renderTypingArea()
    const input = screen.getByLabelText('Typing input')
    await waitFor(() => {
      expect(input).toHaveFocus()
    })
    expect(screen.queryByText('Click to focus')).not.toBeInTheDocument()
  })

  it('shows click-to-focus overlay after blur and recovers focus on click', async () => {
    const user = userEvent.setup()
    renderTypingArea()
    const input = screen.getByLabelText('Typing input')

    await waitFor(() => {
      expect(input).toHaveFocus()
    })

    input.blur()
    expect(await screen.findByText('Click to focus')).toBeInTheDocument()
    expect(
      document.querySelector('.typing-area__surface--blurred'),
    ).toBeInTheDocument()

    // Click the surface host (input sits on top and accepts the click)
    await user.click(input)
    await waitFor(() => {
      expect(input).toHaveFocus()
    })
    expect(screen.queryByText('Click to focus')).not.toBeInTheDocument()
  })

  it('prevents paste into the hidden input', async () => {
    const user = userEvent.setup()
    renderTypingArea()
    const input = screen.getByLabelText('Typing input') as HTMLInputElement

    await waitFor(() => {
      expect(input).toHaveFocus()
    })

    await user.paste('hello')
    expect(input.value).toBe('')
  })

  it('hides on-screen keyboard by default (coach opt-in)', () => {
    renderTypingArea()
    expect(screen.queryByTestId('on-screen-keyboard')).not.toBeInTheDocument()
  })

  it('shows on-screen keyboard when showKeyboard is enabled', async () => {
    function EnableKeyboard() {
      const { dispatch } = useTestSession()
      useEffect(() => {
        dispatch({ type: 'SET_CONFIG', config: { showKeyboard: true } })
      }, [dispatch])
      return null
    }

    render(
      <TestSessionProvider>
        <EnableKeyboard />
        <TypingArea />
      </TestSessionProvider>,
    )

    await waitFor(() => {
      expect(screen.getByTestId('on-screen-keyboard')).toBeInTheDocument()
    })
    // Hidden input remains the sole text-entry host
    expect(screen.getByLabelText('Typing input')).toBeInTheDocument()
  })
})

describe('Word', () => {
  it('classifies chars and places caret after last typed', () => {
    const { container } = render(
      <Word target="cat" typed="ca" showCaret />,
    )
    const statuses = [...container.querySelectorAll('.char')].map((el) =>
      el.getAttribute('data-status'),
    )
    expect(statuses).toEqual(['correct', 'correct', 'pending'])

    const active = container.querySelector('.word--active')
    expect(active).not.toBeNull()
    // DOM order: c, a, caret, t
    const nodes = [...(active?.childNodes ?? [])]
    const texts = nodes.map((n) => {
      if (n instanceof HTMLElement) {
        if (n.classList.contains('caret')) return 'CARET'
        return n.textContent
      }
      return n.textContent
    })
    // Fragment flattens: char, char, caret, char
    expect(texts.filter(Boolean)).toEqual(['c', 'a', 'CARET', 't'])
  })

  it('places caret at start when typed is empty', () => {
    const { container } = render(
      <Word target="hi" typed="" showCaret />,
    )
    const active = container.querySelector('.word--active')
    const first = active?.firstElementChild
    expect(first?.classList.contains('caret')).toBe(true)
  })

  it('renders extras past the target length', () => {
    const { container } = render(
      <Word target="ab" typed="abz" showCaret />,
    )
    const statuses = [...container.querySelectorAll('.char')].map((el) =>
      el.getAttribute('data-status'),
    )
    expect(statuses).toEqual(['correct', 'correct', 'extra'])
    // Caret after last extra
    const chars = container.querySelectorAll('.char')
    const last = chars[chars.length - 1]
    expect(last?.nextElementSibling?.classList.contains('caret')).toBe(true)
  })
})

describe('Caret', () => {
  it('renders an aria-hidden caret element', () => {
    const { container } = render(<Caret />)
    const el = container.querySelector('.caret')
    expect(el).toBeInTheDocument()
    expect(el).toHaveAttribute('aria-hidden', 'true')
  })
})

describe('LiveStats', () => {
  it('formats wpm/raw/acc/time from props', () => {
    render(
      <LiveStats wpm={42.6} rawWpm={50.1} accuracy={97.4} timeLeftMs={15500} />,
    )
    expect(screen.getByText('43')).toBeInTheDocument()
    expect(screen.getByText('50')).toBeInTheDocument()
    expect(screen.getByText('97%')).toBeInTheDocument()
    expect(screen.getByText('16')).toBeInTheDocument()
  })

  it('exposes a polite timer live region (WPM has no live region)', () => {
    render(
      <LiveStats wpm={42.6} rawWpm={50.1} accuracy={97.4} timeLeftMs={15500} />,
    )
    const timer = screen.getByRole('timer')
    expect(timer).toHaveAttribute('aria-live', 'polite')
    expect(timer).toHaveAttribute('aria-atomic', 'true')
    expect(timer).toHaveTextContent(/16 seconds remaining/)
    // No polite live region on WPM — finish-only via ResultsScreen
    expect(screen.getByText('43').closest('[aria-live]')).toBeNull()
  })
})

/** Helper: finish once (must not re-run after RESTART bumps generation). */
function FinishSessionOnce() {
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

describe('TypingArea finished', () => {
  it('sets the hidden input readOnly when finished', async () => {
    render(
      <TestSessionProvider>
        <FinishSessionOnce />
        <TypingArea />
      </TestSessionProvider>,
    )
    const input = screen.getByLabelText('Typing input')
    await waitFor(() => {
      expect(input).toHaveAttribute('readonly')
    })
  })

  it('keeps input readOnly when finished (results UI lives in ResultsScreen)', async () => {
    render(
      <TestSessionProvider>
        <FinishSessionOnce />
        <TypingArea />
      </TestSessionProvider>,
    )
    // No placeholder "Test complete" — App swaps to ResultsScreen when finished.
    expect(screen.queryByText('Test complete')).not.toBeInTheDocument()
    const input = screen.getByLabelText('Typing input')
    await waitFor(() => {
      expect(input).toHaveAttribute('readonly')
    })
  })
})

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

describe('TypingArea a11y', () => {
  it('exposes SR instructions for the typing surface', () => {
    renderTypingArea()
    expect(
      screen.getByText(/Type the words shown\. Timer starts on first letter\./i),
    ).toBeInTheDocument()
  })

  it('prevents Tab from moving focus while running', async () => {
    const user = userEvent.setup()
    renderTypingArea()
    const input = screen.getByLabelText('Typing input') as HTMLInputElement

    await waitFor(() => {
      expect(input).toHaveFocus()
    })

    // Start the run with a letter
    dispatchInsertText(input, 'a')
    await waitFor(() => {
      expect(
        document.querySelectorAll(
          '.char[data-status="correct"], .char[data-status="incorrect"]',
        ).length,
      ).toBeGreaterThan(0)
    })

    await user.keyboard('{Tab}')
    // Tab is preventDefault'd while running — focus stays on typing host
    expect(input).toHaveFocus()
  })
})

describe('TypingArea live input', () => {
  it('dispatches letter via native beforeinput insertText', async () => {
    renderTypingArea()
    const input = screen.getByLabelText('Typing input') as HTMLInputElement

    await waitFor(() => {
      expect(input).toHaveFocus()
    })

    dispatchInsertText(input, 'a')

    await waitFor(() => {
      // Either correct or incorrect depending on first target letter
      const typed = document.querySelectorAll(
        '.char[data-status="correct"], .char[data-status="incorrect"]',
      )
      expect(typed.length).toBeGreaterThan(0)
    })
    // Value hygiene
    expect(input.value).toBe('')
  })

  it('handles Backspace on keydown', async () => {
    const user = userEvent.setup()
    renderTypingArea()
    const input = screen.getByLabelText('Typing input') as HTMLInputElement

    await waitFor(() => {
      expect(input).toHaveFocus()
    })

    dispatchInsertText(input, 'a')

    await waitFor(() => {
      expect(
        document.querySelectorAll(
          '.char[data-status="correct"], .char[data-status="incorrect"]',
        ).length,
      ).toBeGreaterThan(0)
    })

    await user.keyboard('{Backspace}')

    await waitFor(() => {
      expect(
        document.querySelectorAll(
          '.char[data-status="correct"], .char[data-status="incorrect"]',
        ).length,
      ).toBe(0)
    })
  })
})
