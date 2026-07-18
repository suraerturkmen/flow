import { render, screen } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import App from './App'

describe('App', () => {
  it('renders the Flow shell', () => {
    render(<App />)
    expect(screen.getByRole('heading', { name: 'Flow' })).toBeInTheDocument()
    expect(screen.getByText(/typing session placeholder/i)).toBeInTheDocument()
    expect(screen.getByText(/^v/)).toBeInTheDocument()
  })
})
