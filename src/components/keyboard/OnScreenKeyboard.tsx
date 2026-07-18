import { KEY_TO_FINGER, nextExpectedKey } from '@/engine/fingerMap'
import { KeyCap } from './KeyCap'

/** QWERTY letter rows + space bar (coach UI only). */
const ROWS: readonly (readonly string[])[] = [
  ['q', 'w', 'e', 'r', 't', 'y', 'u', 'i', 'o', 'p'],
  ['a', 's', 'd', 'f', 'g', 'h', 'j', 'k', 'l'],
  ['z', 'x', 'c', 'v', 'b', 'n', 'm'],
  [' '],
]

export interface OnScreenKeyboardProps {
  /** Current word target string. */
  target: string
  /** Typed buffer for the current word. */
  typed: string
  /** When true, tint keys by recommended finger. */
  showFingerHints: boolean
}

/**
 * Decorative ten-finger coaching keyboard.
 * Highlights the next expected key from target[typed.length] (or Space).
 * Does NOT replace the hidden typing input and never steals focus.
 */
export function OnScreenKeyboard({
  target,
  typed,
  showFingerHints,
}: OnScreenKeyboardProps) {
  const nextKey = nextExpectedKey(target, typed)

  return (
    <div
      className="osk"
      aria-hidden="true"
      data-testid="on-screen-keyboard"
    >
      {ROWS.map((row, rowIndex) => (
        <div key={rowIndex} className="osk__row">
          {row.map((keyId) => {
            const isSpace = keyId === ' '
            const finger = KEY_TO_FINGER[keyId] ?? null
            return (
              <KeyCap
                key={isSpace ? 'space' : keyId}
                keyId={keyId}
                label={isSpace ? 'space' : keyId}
                isNext={nextKey === keyId}
                finger={finger}
                showFingerHints={showFingerHints}
                wide={isSpace}
              />
            )
          })}
        </div>
      ))}
    </div>
  )
}
