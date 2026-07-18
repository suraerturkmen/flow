import {
  Fragment,
  useCallback,
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
  type ClipboardEvent,
  type KeyboardEvent,
} from 'react'
import { useTestTimer } from '@/hooks/useTestTimer'
import { useTestSession } from '@/state'
import {
  charFromBeforeInput,
  charFromInputEvent,
  detectSupportsBeforeInput,
  isBlockedBeforeInputType,
  isComposingEvent,
} from './inputRouting'
import { OnScreenKeyboard } from '@/components/keyboard/OnScreenKeyboard'
import { LiveStats } from './LiveStats'
import { Word } from './Word'

/**
 * Typing surface: words + caret, exclusive event routing → CHAR/BACKSPACE,
 * useTestTimer for generation-safe TICK/FINISH, live metrics.
 * Finished UI lives in ResultsScreen (App swaps this out when finished).
 *
 * Letters/Space use native `beforeinput` listeners (not React onBeforeInput —
 * React maps that prop to keypress/textInput, not the DOM beforeinput event).
 * Esc / Enter / duration hotkeys: see useHotkeys (document-level).
 */
export function TypingArea() {
  const { state, dispatch } = useTestSession()
  const { words, wordIndex, attempts, status, metrics, timeLeftMs, config } =
    state

  // Generation-safe rAF timer — starts on first letter (startedAt set)
  useTestTimer()

  const inputRef = useRef<HTMLInputElement>(null)
  const activeWordRef = useRef<HTMLSpanElement>(null)
  // Feature-detect once at mount: beforeinput XOR input fallback (no double CHAR)
  const supportsBeforeInputRef = useRef(detectSupportsBeforeInput())
  const [focused, setFocused] = useState(false)

  const finished = status === 'finished'
  const running = status === 'running'

  // Refs so native listeners always see latest without re-binding churn
  const finishedRef = useRef(finished)
  const dispatchRef = useRef(dispatch)

  useLayoutEffect(() => {
    finishedRef.current = finished
  }, [finished])

  useLayoutEffect(() => {
    dispatchRef.current = dispatch
  }, [dispatch])

  const focusInput = useCallback(() => {
    const el = inputRef.current
    if (!el || finishedRef.current) return
    el.focus()
  }, [])

  /** Clear residual value so soft-keyboards / IME cannot re-fire. */
  const clearInputValue = useCallback(() => {
    const el = inputRef.current
    if (el && el.value !== '') {
      el.value = ''
    }
  }, [])

  // Autofocus on mount; re-focus + clear after restart / idle
  useEffect(() => {
    if (finished) return
    clearInputValue()
    focusInput()
  }, [finished, words, clearInputValue, focusInput])

  // Scroll active word into view (center vertically).
  // Always `behavior: 'auto'` — never smooth (reduced-motion / design caret rules).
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

  /**
   * Native beforeinput / input listeners — exclusive letter+space routing.
   * React's onBeforeInput does not bind to DOM beforeinput (uses keypress/textInput).
   */
  useEffect(() => {
    const el = inputRef.current
    if (!el) return

    const supports = supportsBeforeInputRef.current

    const handleBeforeInput = (e: Event) => {
      if (!supports) return

      const ne = e as InputEvent

      if (finishedRef.current) {
        e.preventDefault()
        clearInputValue()
        return
      }

      if (isComposingEvent(ne)) {
        return
      }

      if (isBlockedBeforeInputType(ne.inputType)) {
        e.preventDefault()
        clearInputValue()
        return
      }

      if (ne.inputType === 'insertText') {
        e.preventDefault()
        const char = charFromBeforeInput(ne)
        if (char != null) {
          dispatchRef.current({
            type: 'CHAR',
            char,
            now: performance.now(),
          })
        }
        clearInputValue()
        return
      }

      if (ne.inputType?.startsWith('insert')) {
        e.preventDefault()
        clearInputValue()
      }
    }

    const handleInput = (e: Event) => {
      // When beforeinput is supported: hygiene only — never double-dispatch CHAR
      if (supports) {
        clearInputValue()
        return
      }

      if (finishedRef.current) {
        clearInputValue()
        return
      }

      const ne = e as InputEvent
      if (isComposingEvent(ne)) {
        clearInputValue()
        return
      }

      const value = el.value
      const char = charFromInputEvent(ne, value)
      if (char != null) {
        dispatchRef.current({
          type: 'CHAR',
          char,
          now: performance.now(),
        })
      }
      clearInputValue()
    }

    el.addEventListener('beforeinput', handleBeforeInput)
    el.addEventListener('input', handleInput)
    return () => {
      el.removeEventListener('beforeinput', handleBeforeInput)
      el.removeEventListener('input', handleInput)
    }
  }, [clearInputValue])

  const onFocus = useCallback(() => {
    setFocused(true)
    clearInputValue()
  }, [clearInputValue])

  const onBlur = useCallback(() => {
    setFocused(false)
  }, [])

  /**
   * Backspace / Tab: keydown only on the typing host.
   * Esc / Enter / duration: useHotkeys (document-level).
   * Never printables or Space → CHAR on keydown.
   */
  const onKeyDown = useCallback(
    (e: KeyboardEvent<HTMLInputElement>) => {
      // Modified chords: ignore typing actions; do not preventDefault (Ctrl+F etc.)
      if (e.ctrlKey || e.altKey || e.metaKey) {
        return
      }

      if (isComposingEvent(e.nativeEvent)) {
        return
      }

      if (finished) {
        return
      }

      if (e.key === 'Backspace') {
        e.preventDefault()
        dispatch({ type: 'BACKSPACE', now: performance.now() })
        return
      }

      // Tab during running: keep focus on host
      if (e.key === 'Tab' && running) {
        e.preventDefault()
        return
      }

      // Never handle printables / Space on keydown (beforeinput owns them).
      // Do not preventDefault on Space/letters — that can suppress beforeinput.
    },
    [finished, running, dispatch],
  )

  const onPaste = useCallback(
    (e: ClipboardEvent<HTMLInputElement>) => {
      e.preventDefault()
      clearInputValue()
    },
    [clearInputValue],
  )

  return (
    <div className="typing-area">
      <p className="visually-hidden">
        Type the words shown. Timer starts on first letter.
      </p>

      <LiveStats
        wpm={metrics.wpm}
        rawWpm={metrics.rawWpm}
        accuracy={metrics.accuracy}
        timeLeftMs={timeLeftMs}
      />

      <div className="typing-area__host">
        <div
          className={
            focused && !finished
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
        />
      </div>

      {config.showKeyboard ? (
        <OnScreenKeyboard
          target={words[wordIndex] ?? ''}
          typed={attempts[wordIndex]?.typed ?? ''}
          showFingerHints={config.showFingerHints}
        />
      ) : null}
    </div>
  )
}
