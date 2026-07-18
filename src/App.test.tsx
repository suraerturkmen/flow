import { render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import App from './App'
import { removeJson } from '@/state'

describe('App', () => {
  beforeEach(() => {
    removeJson('pb:15')
    removeJson('pb:30')
    removeJson('pb:60')
    removeJson('settings')
  })

  afterEach(() => {
    removeJson('pb:15')
    removeJson('pb:30')
    removeJson('pb:60')
    removeJson('settings')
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
