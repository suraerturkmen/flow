import { render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it } from 'vitest'
import App from './App'

describe('App', () => {
  it('renders the Flow shell with ConfigBar and TypingArea', async () => {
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
})
