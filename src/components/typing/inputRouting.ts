import { normalizeInsert } from '@/engine'

/**
 * Feature-detect beforeinput support once (InputEvent.inputType).
 * Used for exclusive beforeinput XOR input fallback routing.
 */
export function detectSupportsBeforeInput(): boolean {
  return (
    typeof InputEvent !== 'undefined' && 'inputType' in InputEvent.prototype
  )
}

/** True while IME composition is active (or legacy keyCode 229). */
export function isComposingEvent(e: {
  isComposing?: boolean
  keyCode?: number
}): boolean {
  return e.isComposing === true || e.keyCode === 229
}

/**
 * Normalize insertText data for CHAR dispatch.
 * Re-exports engine normalizeInsert for a single import surface in UI.
 */
export function normalizeInsertText(raw: string | null | undefined): string | null {
  if (raw == null) return null
  return normalizeInsert(raw)
}

/**
 * Decide whether a beforeinput InputEvent should be handled as letter/space insert.
 * Returns normalized char or null (not an insert we own).
 */
export function charFromBeforeInput(e: {
  inputType?: string
  data?: string | null
}): string | null {
  if (e.inputType !== 'insertText') return null
  return normalizeInsertText(e.data)
}

/**
 * Fallback path when beforeinput is unsupported: derive one char from input event.
 */
export function charFromInputEvent(
  e: { data?: string | null },
  value: string,
): string | null {
  if (e.data != null && e.data.length > 0) {
    // Prefer last char if multi-char paste leaked through
    const last = e.data[e.data.length - 1]
    return last != null ? normalizeInsertText(last) : null
  }
  if (value.length > 0) {
    const last = value[value.length - 1]
    return last != null ? normalizeInsertText(last) : null
  }
  return null
}

/** beforeinput types that must be blocked (paste/drop/etc.) without CHAR dispatch. */
export function isBlockedBeforeInputType(inputType: string | undefined): boolean {
  if (inputType == null) return false
  if (inputType === 'insertFromPaste' || inputType === 'insertFromDrop') {
    return true
  }
  if (inputType.startsWith('insertFrom')) return true
  // Delete is owned by keydown Backspace — block default, do not dispatch here
  if (inputType.startsWith('delete')) return true
  return false
}
