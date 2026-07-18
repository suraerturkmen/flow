/**
 * Vitest global setup for RTL + jsdom.
 * - jest-dom matchers
 * - RTL cleanup after each test (globals: false)
 * - matchMedia default (prefers-reduced-motion: false)
 * - scrollIntoView no-op (jsdom lacks layout)
 * - Element.focus() tracks document.activeElement more reliably in jsdom
 */
import '@testing-library/jest-dom/vitest'
import { cleanup } from '@testing-library/react'
import { afterEach, vi } from 'vitest'

afterEach(() => {
  cleanup()
})

// jsdom does not implement matchMedia; Caret / usePrefersReducedMotion depend on it.
if (typeof window.matchMedia !== 'function') {
  Object.defineProperty(window, 'matchMedia', {
    writable: true,
    configurable: true,
    value: vi.fn().mockImplementation((query: string) => ({
      matches: false,
      media: query,
      onchange: null,
      addListener: vi.fn(), // deprecated
      removeListener: vi.fn(),
      addEventListener: vi.fn(),
      removeEventListener: vi.fn(),
      dispatchEvent: vi.fn(),
    })),
  })
}

// jsdom has no layout; TypingArea calls scrollIntoView on the active word.
if (typeof Element !== 'undefined' && !Element.prototype.scrollIntoView) {
  Element.prototype.scrollIntoView = vi.fn()
}
