import { render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import { useEffect } from 'react'
import {
  loadSettings,
  removeJson,
  TestSessionProvider,
  useTestSession,
} from '@/state'
import { ConfigBar } from './ConfigBar'

/** Dispatches CHAR once on mount so session status becomes `running`. */
function StartRun() {
  const { dispatch } = useTestSession()
  useEffect(() => {
    dispatch({ type: 'CHAR', char: 'a', now: 1000 })
  }, [dispatch])
  return null
}

function renderConfigBar(startRunning = false) {
  return render(
    <TestSessionProvider>
      {startRunning ? <StartRun /> : null}
      <ConfigBar />
    </TestSessionProvider>,
  )
}

async function expectPillsDisabled() {
  const pill15 = screen.getByRole('button', { name: '15s' })
  const pill30 = screen.getByRole('button', { name: '30s' })
  const pill60 = screen.getByRole('button', { name: '60s' })
  await waitFor(() => {
    expect(pill15).toBeDisabled()
    expect(pill30).toBeDisabled()
    expect(pill60).toBeDisabled()
  })
  return { pill15, pill30, pill60 }
}

describe('ConfigBar', () => {
  beforeEach(() => {
    removeJson('settings')
  })

  afterEach(() => {
    removeJson('settings')
  })

  it('disables duration pills while running and ignores clicks', async () => {
    const user = userEvent.setup()
    renderConfigBar(true)

    const { pill15, pill30 } = await expectPillsDisabled()

    // Default duration 30 remains selected
    expect(pill30).toHaveAttribute('aria-pressed', 'true')
    expect(pill15).toHaveAttribute('aria-pressed', 'false')

    // Click must not change selection while running (disabled buttons)
    await user.click(pill15)
    expect(pill15).toHaveAttribute('aria-pressed', 'false')
    expect(pill30).toHaveAttribute('aria-pressed', 'true')
  })

  it('does not change duration from keyboard without useHotkeys (pills stay)', async () => {
    // Duration hotkeys live in useHotkeys (App); ConfigBar is click-only.
    const user = userEvent.setup()
    renderConfigBar(true)

    const { pill15, pill30 } = await expectPillsDisabled()

    await user.keyboard('1')
    expect(pill15).toHaveAttribute('aria-pressed', 'false')
    expect(pill30).toHaveAttribute('aria-pressed', 'true')
  })

  it('allows duration change while idle', async () => {
    const user = userEvent.setup()
    renderConfigBar(false)

    const pill15 = screen.getByRole('button', { name: '15s' })
    const pill30 = screen.getByRole('button', { name: '30s' })
    expect(pill15).not.toBeDisabled()
    expect(pill30).toHaveAttribute('aria-pressed', 'true')

    await user.click(pill15)
    expect(pill15).toHaveAttribute('aria-pressed', 'true')
    expect(pill30).toHaveAttribute('aria-pressed', 'false')
  })

  it('defaults Keyboard and Fingers toggles off', () => {
    renderConfigBar(false)
    const keyboard = screen.getByRole('button', { name: 'Keyboard' })
    const fingers = screen.getByRole('button', { name: 'Fingers' })
    expect(keyboard).toHaveAttribute('aria-pressed', 'false')
    expect(fingers).toHaveAttribute('aria-pressed', 'false')
  })

  it('toggles showKeyboard and persists settings', async () => {
    const user = userEvent.setup()
    renderConfigBar(false)

    const keyboard = screen.getByRole('button', { name: 'Keyboard' })
    expect(keyboard).toHaveAttribute('aria-pressed', 'false')

    await user.click(keyboard)
    expect(keyboard).toHaveAttribute('aria-pressed', 'true')
    expect(loadSettings().showKeyboard).toBe(true)

    await user.click(keyboard)
    expect(keyboard).toHaveAttribute('aria-pressed', 'false')
    expect(loadSettings().showKeyboard).toBe(false)
  })

  it('toggles showFingerHints and persists settings', async () => {
    const user = userEvent.setup()
    renderConfigBar(false)

    const fingers = screen.getByRole('button', { name: 'Fingers' })
    await user.click(fingers)
    expect(fingers).toHaveAttribute('aria-pressed', 'true')
    expect(loadSettings().showFingerHints).toBe(true)
  })

  it('allows coach toggles while running (duration still disabled)', async () => {
    const user = userEvent.setup()
    renderConfigBar(true)

    await expectPillsDisabled()

    const keyboard = screen.getByRole('button', { name: 'Keyboard' })
    expect(keyboard).not.toBeDisabled()
    await user.click(keyboard)
    expect(keyboard).toHaveAttribute('aria-pressed', 'true')
  })
})
