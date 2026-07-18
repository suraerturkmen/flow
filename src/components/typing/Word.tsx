import { Fragment, type Ref } from 'react'
import { classifyWord } from '@/engine'
import { Caret } from './Caret'

export interface WordProps {
  target: string
  typed: string
  /** When true, insert caret after last typed char (or at word start if empty). */
  showCaret: boolean
  /** Forwarded to the word root for scroll-into-view of the active word. */
  wordRef?: Ref<HTMLSpanElement>
}

/**
 * Renders one word as per-char spans with data-status from classifyWord.
 * Active word optionally embeds the caret as an inline sibling.
 */
export function Word({ target, typed, showCaret, wordRef }: WordProps) {
  const statuses = classifyWord(target, typed)
  const caretAt = typed.length

  return (
    <span
      ref={wordRef}
      className={showCaret ? 'word word--active' : 'word'}
    >
      {showCaret && caretAt === 0 ? <Caret /> : null}
      {statuses.map((status, i) => {
        const ch =
          i < typed.length ? (typed[i] ?? '') : (target[i] ?? '')
        return (
          <Fragment key={i}>
            <span className="char" data-status={status}>
              {ch}
            </span>
            {showCaret && i === caretAt - 1 ? <Caret /> : null}
          </Fragment>
        )
      })}
    </span>
  )
}
