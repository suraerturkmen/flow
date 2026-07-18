import { render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { useEffect, useRef } from 'react'
import { describe, expect, it } from 'vitest'
import { TestSessionProvider, useTestSession } from '@/state'
import { useHotkeys } from './useHotkeys'

function HotkeysHost() {
  useHotkeys()
  const { state } = useTestSession()
  return (
    <div>
      <span data-testid="status">{state.status}</span>
      <span data-testid="duration">{state.config.durationSeconds}</span>
      <span data-testid="generation">{state.timerGeneration}</span>
    </div>
  )
}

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

function StartRun() {
  const { dispatch } = useTestSession()
  useEffect(() => {
    dispatch({ type: 'CHAR', char: 'a', now: 1000 })
  }, [dispatch])
  return null
}

describe('useHotkeys', () => {
  it('1/2/3 set duration when idle', async () => {
    const user = userEvent.setup()
    render(
      <TestSessionProvider>
        <HotkeysHost />
      </TestSessionProvider>,
    )

    expect(screen.getByTestId('status')).toHaveTextContent('idle')
    expect(screen.getByTestId('duration')).toHaveTextContent('30')

    await user.keyboard('1')
    expect(screen.getByTestId('duration')).toHaveTextContent('15')

    await user.keyboard('3')
    expect(screen.getByTestId('duration')).toHaveTextContent('60')

    await user.keyboard('2')
    expect(screen.getByTestId('duration')).toHaveTextContent('30')
  })

  it('1/2/3 are ignored while running', async () => {
    const user = userEvent.setup()
    render(
      <TestSessionProvider>
        <StartRun />
        <HotkeysHost />
      </TestSessionProvider>,
    )

    await waitFor(() => {
      expect(screen.getByTestId('status')).toHaveTextContent('running')
    })

    await user.keyboard('1')
    expect(screen.getByTestId('duration')).toHaveTextContent('30')
  })

  it('Esc restarts from running', async () => {
    const user = userEvent.setup()
    render(
      <TestSessionProvider>
        <StartRun />
        <HotkeysHost />
      </TestSessionProvider>,
    )

    await waitFor(() => {
      expect(screen.getByTestId('status')).toHaveTextContent('running')
    })
    const genBefore = Number(screen.getByTestId('generation').textContent)

    await user.keyboard('{Escape}')

    await waitFor(() => {
      expect(screen.getByTestId('status')).toHaveTextContent('idle')
    })
    expect(Number(screen.getByTestId('generation').textContent)).toBeGreaterThan(
      genBefore,
    )
  })

  it('Esc and Enter restart from finished', async () => {
    const user = userEvent.setup()
    const { unmount } = render(
      <TestSessionProvider>
        <FinishOnce />
        <HotkeysHost />
      </TestSessionProvider>,
    )

    await waitFor(() => {
      expect(screen.getByTestId('status')).toHaveTextContent('finished')
    })

    await user.keyboard('{Escape}')
    await waitFor(() => {
      expect(screen.getByTestId('status')).toHaveTextContent('idle')
    })

    unmount()

    render(
      <TestSessionProvider>
        <FinishOnce />
        <HotkeysHost />
      </TestSessionProvider>,
    )
    await waitFor(() => {
      expect(screen.getByTestId('status')).toHaveTextContent('finished')
    })

    await user.keyboard('{Enter}')
    await waitFor(() => {
      expect(screen.getByTestId('status')).toHaveTextContent('idle')
    })
  })

  it('Enter is a no-op while running', async () => {
    const user = userEvent.setup()
    render(
      <TestSessionProvider>
        <StartRun />
        <HotkeysHost />
      </TestSessionProvider>,
    )

    await waitFor(() => {
      expect(screen.getByTestId('status')).toHaveTextContent('running')
    })

    await user.keyboard('{Enter}')
    expect(screen.getByTestId('status')).toHaveTextContent('running')
  })
})
