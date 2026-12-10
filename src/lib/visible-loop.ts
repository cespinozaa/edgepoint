/**
 * Runs `tick(dt)` every animation frame, but only while `el` is on screen
 * (with a 120px head start). Returns a cleanup function.
 */
export function runWhenVisible(el: Element, tick: (dt: number) => void): () => void {
  let raf = 0
  let last = 0
  let running = false

  const frame = (now: number) => {
    const dt = Math.min(0.05, (now - last) / 1000)
    last = now
    tick(dt)
    raf = requestAnimationFrame(frame)
  }

  const io = new IntersectionObserver(
    ([entry]) => {
      if (entry.isIntersecting && !running) {
        running = true
        last = performance.now()
        raf = requestAnimationFrame(frame)
      } else if (!entry.isIntersecting && running) {
        running = false
        cancelAnimationFrame(raf)
      }
    },
    { rootMargin: '120px' },
  )
  io.observe(el)

  return () => {
    io.disconnect()
    cancelAnimationFrame(raf)
  }
}
