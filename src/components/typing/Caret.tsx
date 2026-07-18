import { usePrefersReducedMotion } from '@/hooks/usePrefersReducedMotion'

/**
 * Inline caret sibling — placed after the last typed char of the active word
 * (including extras), or at the start of the word when typed is empty.
 * Positioning is pure DOM flow; no canvas / getBoundingClientRect measurement.
 * Blink is disabled when the user prefers reduced motion.
 */
export function Caret() {
  const reducedMotion = usePrefersReducedMotion()
  const className = reducedMotion ? 'caret caret--static' : 'caret'
  return <span className={className} aria-hidden="true" />
}
