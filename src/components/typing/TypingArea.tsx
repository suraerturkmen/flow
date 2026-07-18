import {
  Fragment,
  useCallback,
  useEffect,
  useRef,
  useState,
  type ClipboardEvent,
  type KeyboardEvent,
  type SyntheticEvent,
} from 'react'
import { useTestSession } from '@/state'
import { LiveStats } from './LiveStats'
import { Word } from './Word'

/**
 * Static typing surface: words + caret from session context, hidden input
 * focus shell, click-to-focus / blur overlay.
 *
 * PR 4a: NO full beforeinput CHAR dispatch / useTestTimer (PR 4b).
 * Handlers only prevent paste and keep value hygiene stubs.
 */
export function TypingArea() {
  const { state } = useTestSession()
  const { words, wordIndex, attempts, status, metrics, timeLeftMs } = state

  const inputRef = useRef<HTMLInputElement>(null)
  const activeWordRef = useRef<HTMLSpanElement>(null)
  const [focused, setFocused] = useState(false)

  const finished = status === 'finished'

  const focusInput = useCallback(() => {
    const el = inputRef.current
    if (!el || finished) return
    el.focus()
  }, [finished])

  /** Clear residual value so soft-keyboards / IME cannot re-fire. */
  const clearInputValue = useCallback(() => {
    const el = inputRef.current
    if (el && el.value !== '') {
      el.value = ''
    }
  }, [])

  // Autofocus on mount
  useEffect(() => {
    focusInput()
  }, [focusInput])

  // Scroll active word into view (center vertically); always behavior: 'auto'
  useEffect(() => {
    const el = activeWordRef.current
    // jsdom does not implement scrollIntoView
    if (!el || typeof el.scrollIntoView !== 'function') return
    el.scrollIntoView({
      block: 'center',
      inline: 'nearest',
      behavior: 'auto',
    })
  }, [wordIndex])

  const onFocus = useCallback(() => {
    setFocused(true)
    clearInputValue()
  }, [clearInputValue])

  const onBlur = useCallback(() => {
    setFocused(false)
  }, [])

  // Stub handlers — full CHAR/BACKSPACE path is PR 4b
  const onKeyDown = useCallback((e: KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Tab') return
    if (e.key === 'Backspace' || e.key === ' ') {
      e.preventDefault()
    }
  }, [])

  const onPaste = useCallback(
    (e: ClipboardEvent<HTMLInputElement>) => {
      e.preventDefault()
      clearInputValue()
    },
    [clearInputValue],
  )

  const onBeforeInput = useCallback(
    (e: SyntheticEvent<HTMLInputElement>) => {
      // Stub: block default insert so the static shell stays pure for PR 4a.
      // PR 4b will normalize + dispatch CHAR / BACKSPACE here.
      e.preventDefault()
      clearInputValue()
    },
    [clearInputValue],
  )

  const onInput = useCallback(() => {
    // Hygiene stub: always clear residual value (fallback path for PR 4b).
    clearInputValue()
  }, [clearInputValue])

  return (
    <div className="typing-area">
      <LiveStats
        wpm={metrics.wpm}
        rawWpm={metrics.rawWpm}
        accuracy={metrics.accuracy}
        timeLeftMs={timeLeftMs}
      />

      <div className="typing-area__host">
        <div
          className={
            focused
              ? 'typing-area__surface'
              : 'typing-area__surface typing-area__surface--blurred'
          }
          onClick={focusInput}
        >
          <div className="typing-area__words" aria-hidden="true">
            {words.map((target, i) => {
              const attempt = attempts[i]
              const typed = attempt?.typed ?? ''
              const isActive = i === wordIndex && !finished
              return (
                <Fragment key={i}>
                  {i > 0 ? (
                    <span className="word-separator" aria-hidden="true">
                      {' '}
                    </span>
                  ) : null}
                  <Word
                    target={target}
                    typed={typed}
                    showCaret={isActive}
                    wordRef={isActive ? activeWordRef : undefined}
                  />
                </Fragment>
              )
            })}
          </div>

          {!focused && !finished ? (
            <div className="typing-area__blur-overlay">
              <span className="typing-area__blur-label">Click to focus</span>
            </div>
          ) : null}
        </div>

        <input
          ref={inputRef}
          className="typing-input"
          type="text"
          autoComplete="off"
          autoCapitalize="off"
          autoCorrect="off"
          spellCheck={false}
          aria-label="Typing input"
          readOnly={finished}
          onFocus={onFocus}
          onBlur={onBlur}
          onKeyDown={onKeyDown}
          onPaste={onPaste}
          onBeforeInput={onBeforeInput}
          onInput={onInput}
        />
      </div>
    </div>
  )
}
