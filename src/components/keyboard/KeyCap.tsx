import type { FingerId } from '@/engine/fingerMap'

export interface KeyCapProps {
  /** Display / match key: lowercase letter or space. */
  keyId: string
  label: string
  isNext: boolean
  finger: FingerId | null
  showFingerHints: boolean
  wide?: boolean
}

/**
 * Single decorative key cap for the coach on-screen keyboard.
 * Not focusable — does not participate in text entry.
 */
export function KeyCap({
  keyId,
  label,
  isNext,
  finger,
  showFingerHints,
  wide = false,
}: KeyCapProps) {
  const classes = ['key-cap']
  if (wide) classes.push('key-cap--wide')
  if (isNext) classes.push('key-cap--next')
  if (showFingerHints && finger) {
    classes.push(`key-cap--finger-${finger.toLowerCase()}`)
  }

  return (
    <span
      className={classes.join(' ')}
      data-key={keyId}
      data-finger={finger ?? undefined}
      data-next={isNext ? 'true' : undefined}
      aria-hidden="true"
    >
      {label}
    </span>
  )
}
