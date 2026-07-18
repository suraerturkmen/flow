import { describe, expect, it } from 'vitest'
import {
  charFromBeforeInput,
  charFromInputEvent,
  isBlockedBeforeInputType,
  isComposingEvent,
  normalizeInsertText,
} from './inputRouting'

describe('normalizeInsertText', () => {
  it('lowercases letters, keeps space, rejects junk', () => {
    expect(normalizeInsertText('A')).toBe('a')
    expect(normalizeInsertText('z')).toBe('z')
    expect(normalizeInsertText(' ')).toBe(' ')
    expect(normalizeInsertText('1')).toBeNull()
    expect(normalizeInsertText('ab')).toBeNull()
    expect(normalizeInsertText(null)).toBeNull()
    expect(normalizeInsertText(undefined)).toBeNull()
  })
})

describe('charFromBeforeInput', () => {
  it('handles insertText letters and space', () => {
    expect(charFromBeforeInput({ inputType: 'insertText', data: 'A' })).toBe(
      'a',
    )
    expect(charFromBeforeInput({ inputType: 'insertText', data: ' ' })).toBe(
      ' ',
    )
  })

  it('ignores non-insertText and rejected data', () => {
    expect(
      charFromBeforeInput({ inputType: 'deleteContentBackward', data: null }),
    ).toBeNull()
    expect(charFromBeforeInput({ inputType: 'insertText', data: '9' })).toBeNull()
    expect(charFromBeforeInput({ inputType: 'insertFromPaste', data: 'x' })).toBeNull()
  })
})

describe('charFromInputEvent', () => {
  it('prefers event.data then value delta', () => {
    expect(charFromInputEvent({ data: 'B' }, '')).toBe('b')
    expect(charFromInputEvent({ data: null }, 'x')).toBe('x')
    expect(charFromInputEvent({ data: null }, '')).toBeNull()
  })
})

describe('isBlockedBeforeInputType', () => {
  it('blocks paste/drop/delete', () => {
    expect(isBlockedBeforeInputType('insertFromPaste')).toBe(true)
    expect(isBlockedBeforeInputType('insertFromDrop')).toBe(true)
    expect(isBlockedBeforeInputType('deleteContentBackward')).toBe(true)
    expect(isBlockedBeforeInputType('insertText')).toBe(false)
  })
})

describe('isComposingEvent', () => {
  it('detects IME composition', () => {
    expect(isComposingEvent({ isComposing: true })).toBe(true)
    expect(isComposingEvent({ keyCode: 229 })).toBe(true)
    expect(isComposingEvent({ isComposing: false, keyCode: 65 })).toBe(false)
  })
})
