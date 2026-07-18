export type Clock = () => number

export function createTimer(options: {
  durationMs: number
  generation: number
  isCurrentGeneration: (g: number) => boolean
  onTick: (leftMs: number) => void
  onDone: () => void
  clock?: Clock
  raf?: typeof requestAnimationFrame
  caf?: typeof cancelAnimationFrame
}): () => void {
  const clock = options.clock ?? (() => performance.now())
  const raf =
    options.raf ??
    ((cb: FrameRequestCallback) =>
      requestAnimationFrame(cb))
  const caf =
    options.caf ??
    ((id: number) => {
      cancelAnimationFrame(id)
    })
  const start = clock()
  let handle = 0

  const tick = (): void => {
    if (!options.isCurrentGeneration(options.generation)) {
      return
    }
    const left = Math.max(0, options.durationMs - (clock() - start))
    options.onTick(left)
    if (left <= 0) {
      options.onDone()
      return
    }
    handle = raf(tick)
  }

  handle = raf(tick)
  return () => {
    caf(handle)
  }
}
