import wordList from '@/data/words.en.json'

export const INITIAL_WORD_COUNT = 500
export const EXTEND_CHUNK = 200
export const EXTEND_THRESHOLD = 20

export function generateWords(
  count: number,
  rng: () => number = Math.random,
): string[] {
  if (wordList.length === 0) {
    throw new Error('words.en.json is empty')
  }
  const out: string[] = []
  let guard = 0
  while (out.length < count) {
    if (++guard > count * 50) {
      throw new Error('word generation failed')
    }
    const idx = Math.floor(rng() * wordList.length)
    const w = wordList[idx]
    if (w === undefined) continue
    if (out[out.length - 1] === w && wordList.length > 1) continue
    out.push(w)
  }
  return out
}

export function maybeExtendWords(
  words: string[],
  wordIndex: number,
  rng?: () => number,
): string[] {
  if (wordIndex < words.length - EXTEND_THRESHOLD) return words
  return words.concat(generateWords(EXTEND_CHUNK, rng))
}
