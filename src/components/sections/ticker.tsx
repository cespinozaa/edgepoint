import { useEffect, useRef } from 'react'
import { TICKER_WORDS } from '@/content'
import { usePrefersReducedMotion } from '@/hooks/use-media-query'
import { clamp } from '@/lib/math'
import { runWhenVisible } from '@/lib/visible-loop'

/** Scrolling band of services under the hero. Speeds up as you scroll the page. */
export function Ticker() {
  const wrapRef = useRef<HTMLDivElement>(null)
  const trackRef = useRef<HTMLDivElement>(null)
  const reduced = usePrefersReducedMotion()

  useEffect(() => {
    const wrap = wrapRef.current
    const track = trackRef.current
    if (!wrap || !track || reduced) return

    let x = 0
    let velocity = 0
    let lastY = window.scrollY
    let lastT = performance.now()
    const onScroll = () => {
      const y = window.scrollY
      const now = performance.now()
      const instant = ((y - lastY) / Math.max(8, now - lastT)) * 1000
      velocity += (clamp(instant, -1600, 1600) - velocity) * 0.5
      lastY = y
      lastT = now
    }
    window.addEventListener('scroll', onScroll, { passive: true })

    const stop = runWhenVisible(wrap, (dt) => {
      const half = track.scrollWidth / 2
      velocity *= Math.pow(0.04, dt)
      x -= (46 + velocity * 0.35) * dt
      if (x <= -half) x += half
      if (x > 0) x -= half
      track.style.transform = `translate3d(${x.toFixed(1)}px,0,0)`
    })

    return () => {
      window.removeEventListener('scroll', onScroll)
      stop()
    }
  }, [reduced])

  return (
    <div
      ref={wrapRef}
      className="relative overflow-hidden border-t border-white/14 bg-ink-deep pt-[26px] pb-[calc(26px+var(--r))] whitespace-nowrap"
    >
      <p className="sr-only">Services: {TICKER_WORDS.join(', ')}</p>
      <div ref={trackRef} aria-hidden="true" className="inline-flex will-change-transform">
        {[...TICKER_WORDS, ...TICKER_WORDS].map((word, i) => (
          <span
            key={i}
            className="inline-flex items-center gap-7 pr-7 text-[clamp(22px,2.6vw,34px)] font-medium tracking-[-0.025em] text-white/90 even:text-white/36"
          >
            {word}
            <svg viewBox="0 0 14 14" className="size-3.5 fill-none stroke-brand-bright stroke-2">
              <path d="M2 12V2h10" />
            </svg>
          </span>
        ))}
      </div>
    </div>
  )
}
