import { render, screen } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { OnScreenKeyboard } from './OnScreenKeyboard'

describe('OnScreenKeyboard', () => {
  it('renders letter keys and space bar', () => {
    render(
      <OnScreenKeyboard target="hi" typed="" showFingerHints={false} />,
    )
    const root = screen.getByTestId('on-screen-keyboard')
    expect(root).toBeInTheDocument()
    expect(root.querySelectorAll('.key-cap').length).toBe(27) // 26 letters + space
    expect(root.querySelector('[data-key="a"]')).toBeInTheDocument()
    expect(root.querySelector('[data-key=" "]')).toBeInTheDocument()
  })

  it('highlights next expected character at typed.length', () => {
    const { rerender } = render(
      <OnScreenKeyboard target="hi" typed="" showFingerHints={false} />,
    )
    expect(
      document.querySelector('.key-cap--next[data-key="h"]'),
    ).toBeInTheDocument()

    rerender(
      <OnScreenKeyboard target="hi" typed="h" showFingerHints={false} />,
    )
    expect(
      document.querySelector('.key-cap--next[data-key="i"]'),
    ).toBeInTheDocument()
    expect(
      document.querySelector('.key-cap--next[data-key="h"]'),
    ).not.toBeInTheDocument()
  })

  it('highlights space when word is fully typed', () => {
    render(
      <OnScreenKeyboard target="hi" typed="hi" showFingerHints={false} />,
    )
    expect(
      document.querySelector('.key-cap--next[data-key=" "]'),
    ).toBeInTheDocument()
  })

  it('applies finger classes when showFingerHints is true', () => {
    render(
      <OnScreenKeyboard target="a" typed="" showFingerHints={true} />,
    )
    const a = document.querySelector('[data-key="a"]')
    expect(a).toHaveClass('key-cap--finger-lp')
    expect(a).toHaveAttribute('data-finger', 'LP')
  })

  it('does not apply finger classes when showFingerHints is false', () => {
    render(
      <OnScreenKeyboard target="a" typed="" showFingerHints={false} />,
    )
    const a = document.querySelector('[data-key="a"]')
    expect(a).not.toHaveClass('key-cap--finger-lp')
  })

  it('is decorative (aria-hidden, pointer-events via class)', () => {
    render(
      <OnScreenKeyboard target="x" typed="" showFingerHints={false} />,
    )
    const root = screen.getByTestId('on-screen-keyboard')
    expect(root).toHaveAttribute('aria-hidden', 'true')
    expect(root).toHaveClass('osk')
  })
})
