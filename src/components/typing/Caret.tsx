/**
 * Inline caret sibling — placed after the last typed char of the active word
 * (including extras), or at the start of the word when typed is empty.
 * Positioning is pure DOM flow; no canvas / getBoundingClientRect measurement.
 */
export function Caret() {
  return <span className="caret" aria-hidden="true" />
}
