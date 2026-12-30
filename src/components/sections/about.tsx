import { Fragment, useEffect, useRef, useState } from 'react'
import { motion } from 'motion/react'
import { Sheet, SheetTitle } from '@/components/sheet'
import { ABOUT_STATEMENT, PROCESS_STEPS, VALUES } from '@/content'
import { usePrefersReducedMotion } from '@/hooks/use-media-query'
import { clamp, easeInOut } from '@/lib/math'
import { reveal } from '@/lib/reveal'
import { runWhenVisible } from '@/lib/visible-loop'
import { cn } from '@/lib/utils'

export function About() {
  return (
    <Sheet id="about" tone="ink">
      <div className="grid gap-[clamp(32px,6vw,96px)] lg:grid-cols-[minmax(0,1.1fr)_minmax(0,1fr)]">
        <div>
          <SheetTitle>About Edgepoint</SheetTitle>
          <Statement text={ABOUT_STATEMENT} />
          <div className="mt-12 grid gap-6 border-t border-white/14 pt-7 md:grid-cols-3">
            {VALUES.map((v, i) => (
              <motion.div key={v.title} {...reveal(i)}>
                <h3 className="mb-2 text-lg tracking-[-0.015em]">{v.title}</h3>
                <p className="text-[15px] text-white/60">{v.text}</p>
              </motion.div>
            ))}
          </div>
        </div>
        <Tower />
      </div>
      <ProcessRoute />
    </Sheet>
  )
}

/** The about statement lights up word by word as you scroll through it. */
function Statement({ text }: { text: string }) {
  const ref = useRef<HTMLParagraphElement>(null)
  const reduced = usePrefersReducedMotion()
  const words = text.trim().split(/\s+/)
  const count = words.length
  const [lit, setLit] = useState(0)

  // 0 words lit when the paragraph's top reaches 85% down the screen,
  // all lit once its bottom passes the middle of the screen.
  useEffect(() => {
    const el = ref.current
    if (!el || reduced) return
    let raf = 0
    const update = () => {
      raf = 0
      const r = el.getBoundingClientRect()
      const vh = window.innerHeight
      const p = clamp((vh * 0.85 - r.top) / (r.height + vh * 0.35))
      setLit(Math.round(p * count))
    }
    const schedule = () => {
      if (!raf) raf = requestAnimationFrame(update)
    }
    schedule()
    window.addEventListener('scroll', schedule, { passive: true })
    window.addEventListener('resize', schedule)
    return () => {
      cancelAnimationFrame(raf)
      window.removeEventListener('scroll', schedule)
      window.removeEventListener('resize', schedule)
    }
  }, [reduced, count])

  const shown = reduced ? count : lit

  return (
    <p
      ref={ref}
      className="mt-7 text-[clamp(24px,2.5vw,34px)] leading-[1.24] font-medium tracking-[-0.025em]"
    >
      {words.map((w, i) => (
        <Fragment key={i}>
          <span className={cn('transition-opacity duration-400', i < shown ? 'opacity-100' : 'opacity-24')}>{w}</span>{' '}
        </Fragment>
      ))}
    </p>
  )
}

/** A tower of floor plates on twisting columns. Floors near the cursor lift apart and light up. */
function Tower() {
  const boxRef = useRef<HTMLElement>(null)
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const reduced = usePrefersReducedMotion()

  useEffect(() => {
    const box = boxRef.current
    const cv = canvasRef.current
    const g = cv?.getContext('2d')
    if (!box || !cv || !g) return

    const FLOORS = 20
    const SIDES = 48
    const COLUMNS = [0, 6, 12, 18, 24, 30, 36, 42] // outline points at the corners and mid-sides
    // one floor plate: a square with rounded corners (a superellipse), 1 unit from centre to side
    const px = new Float32Array(SIDES)
    const pz = new Float32Array(SIDES)
    for (let k = 0; k < SIDES; k++) {
      const a = (k / SIDES) * Math.PI * 2
      const c = Math.cos(a), s = Math.sin(a)
      px[k] = Math.sign(c) * Math.abs(c) ** 0.3
      pz[k] = Math.sign(s) * Math.abs(s) ** 0.3
    }
    const xs = Array.from({ length: FLOORS }, () => new Float32Array(SIDES))
    const ys = Array.from({ length: FLOORS }, () => new Float32Array(SIDES))
    const lift = new Float32Array(FLOORS)

    let w = 0, h = 0, dpr = 1, t = 4, top = 0, bottom = 0, py = 0.5, pa = 0, paTarget = 0

    function draw() {
      if (!w || !g) return
      g.setTransform(dpr, 0, 0, dpr, 0, 0)
      g.clearRect(0, 0, w, h)
      const half = Math.min(w * 0.19, h * 0.21)
      const tilt = 0.34 // how far we look down onto the plates
      const slab = Math.max(2.5, h * 0.006) // thickness of a floor slab
      const cx = w / 2
      top = h * 0.08 + half * tilt
      bottom = h * 0.92 - half * tilt - slab
      // floors sit evenly apart, except around the cursor where they open up
      let total = 0
      for (let i = 0; i < FLOORS; i++) {
        lift[i] = 1 + 1.5 * pa * Math.exp(-(((i / (FLOORS - 1) - py) / 0.09) ** 2))
        if (i > 0) total += (lift[i] + lift[i - 1]) / 2
      }
      const unit = (bottom - top) / total
      const twist = 1.25 + 0.5 * Math.sin(t * 0.3)
      let level = bottom
      for (let i = 0; i < FLOORS; i++) {
        const v = i / (FLOORS - 1)
        if (i > 0) level -= ((lift[i] + lift[i - 1]) / 2) * unit
        const turn = t * 0.12 + v * twist
        const size = half * (1 - 0.14 * v) * (1 + 0.035 * Math.sin(t * 0.7 - v * 6))
        const cos = Math.cos(turn), sin = Math.sin(turn)
        for (let k = 0; k < SIDES; k++) {
          xs[i][k] = cx + (px[k] * cos - pz[k] * sin) * size
          ys[i][k] = level + (px[k] * sin + pz[k] * cos) * size * tilt
        }
      }
      // bottom floor first: each plate hides what is behind it, like the terrain lines did
      for (let i = 0; i < FLOORS; i++) {
        const v = i / (FLOORS - 1)
        const near = pa * clamp(1 - Math.abs(v - py) / 0.1)
        const lit = near > 0.3
        const alpha = 0.18 + 0.6 * v
        const color = lit ? `rgba(110,148,255,${(0.5 + 0.5 * near).toFixed(3)})` : `rgba(255,255,255,${alpha.toFixed(3)})`
        // the slab's underside, then its top: only the front edge of the underside stays in view
        for (const dy of [slab, 0]) {
          g.beginPath()
          g.moveTo(xs[i][0], ys[i][0] + dy)
          for (let k = 1; k < SIDES; k++) g.lineTo(xs[i][k], ys[i][k] + dy)
          g.closePath()
          g.fillStyle = '#070708'
          g.fill()
          g.lineWidth = lit ? 1.4 : 1
          g.strokeStyle = color
          g.stroke()
        }
        if (i === FLOORS - 1) break
        // columns up to the next floor; the next plate covers the ones at the back
        g.beginPath()
        for (const k of COLUMNS) {
          g.moveTo(xs[i][k], ys[i][k])
          g.lineTo(xs[i + 1][k], ys[i + 1][k])
        }
        g.lineWidth = 1
        g.strokeStyle = lit ? `rgba(110,148,255,${(0.35 * near + 0.2).toFixed(3)})` : `rgba(255,255,255,${(alpha * 0.5).toFixed(3)})`
        g.stroke()
      }
    }
    function fit() {
      if (!cv) return
      const r = cv.getBoundingClientRect()
      dpr = Math.min(2, window.devicePixelRatio || 1)
      w = r.width
      h = r.height
      cv.width = Math.round(w * dpr)
      cv.height = Math.round(h * dpr)
      draw()
    }

    const resize = new ResizeObserver(fit)
    resize.observe(cv)
    const onMove = (e: PointerEvent) => {
      const r = cv.getBoundingClientRect()
      py = clamp((bottom - (e.clientY - r.top)) / (bottom - top))
      paTarget = 1
      if (reduced) {
        pa = 1
        draw()
      }
    }
    const onLeave = () => {
      paTarget = 0
      if (reduced) {
        pa = 0
        draw()
      }
    }
    box.addEventListener('pointermove', onMove)
    box.addEventListener('pointerleave', onLeave)
    const stop = reduced
      ? () => {}
      : runWhenVisible(box, (dt) => {
          t += dt
          pa += (paTarget - pa) * Math.min(1, dt * 3)
          draw()
        })

    return () => {
      stop()
      resize.disconnect()
      box.removeEventListener('pointermove', onMove)
      box.removeEventListener('pointerleave', onLeave)
    }
  }, [reduced])

  return (
    <motion.figure
      ref={boxRef}
      {...reveal(1)}
      className="relative m-0 min-h-[340px] overflow-hidden rounded-3xl border border-white/14 bg-[#070708] lg:min-h-[460px]"
    >
      <canvas ref={canvasRef} aria-hidden="true" className="absolute inset-0 size-full" />
    </motion.figure>
  )
}

/** Estimate → Coordinate → Install → Close out, with a light travelling along the line. */
function ProcessRoute() {
  const wrapRef = useRef<HTMLDivElement>(null)
  const tokenRef = useRef<HTMLSpanElement>(null)
  const nodeRefs = useRef<(HTMLSpanElement | null)[]>([])
  const reduced = usePrefersReducedMotion()

  useEffect(() => {
    const wrap = wrapRef.current
    const token = tokenRef.current
    const nodes = nodeRefs.current.filter((n): n is HTMLSpanElement => n !== null)
    if (!wrap || !token || nodes.length < 2 || reduced) return

    let t = 0
    return runWhenVisible(wrap, (dt) => {
      const wr = wrap.getBoundingClientRect()
      const points = nodes.map((n) => {
        const b = n.getBoundingClientRect()
        return [b.left - wr.left + b.width / 2, b.top - wr.top + b.height / 2]
      })
      t = (t + dt) % 6
      const progress = easeInOut(clamp(t / 4.4))
      const seg = progress * (points.length - 1)
      const i = Math.min(points.length - 2, Math.floor(seg))
      const f = seg - i
      const x = points[i][0] + (points[i + 1][0] - points[i][0]) * f
      const y = points[i][1] + (points[i + 1][1] - points[i][1]) * f
      token.style.transform = `translate(${(x - 4.5).toFixed(1)}px,${(y - 4.5).toFixed(1)}px)`
      token.style.opacity = String(t < 0.25 ? t / 0.25 : t > 5.3 ? Math.max(0, (5.8 - t) / 0.5) : 1)
      nodes.forEach((n, j) => {
        n.dataset.on = String(seg >= j - 0.05 && t < 5.5)
      })
    })
  }, [reduced])

  return (
    <div ref={wrapRef} className="relative mt-[clamp(56px,8vw,104px)]">
      <ol
        className={cn(
          'relative m-0 grid list-none gap-7 p-0 pl-9 sm:grid-cols-4 sm:gap-6 sm:pl-0',
          // the line that joins the steps: vertical on phones, horizontal from 640px
          'before:absolute before:top-2 before:bottom-2 before:left-2 before:w-px before:bg-white/22',
          'sm:before:right-[calc(25%-27px)] sm:before:bottom-auto sm:before:h-px sm:before:w-auto',
        )}
      >
        {PROCESS_STEPS.map((s, i) => (
          <motion.li key={s.title} {...reveal(i)} className="relative grid content-start gap-2">
            <span
              ref={(el) => {
                nodeRefs.current[i] = el
              }}
              data-on={reduced ? 'true' : undefined}
              className="absolute top-0 -left-9 z-1 size-[17px] rounded-full border border-white/50 bg-ink transition-[background-color,border-color,box-shadow] duration-400 data-[on=true]:border-brand-bright data-[on=true]:bg-brand-bright data-[on=true]:shadow-[0_0_0_6px_rgba(61,107,255,.16)] sm:relative sm:left-0 sm:mb-2.5"
            />
            <h3 className="text-xl tracking-[-0.02em]">{s.title}</h3>
            <p className="text-[15px] text-white/60">{s.text}</p>
          </motion.li>
        ))}
      </ol>
      <span
        ref={tokenRef}
        aria-hidden="true"
        className="pointer-events-none absolute top-0 left-0 z-2 size-[9px] rounded-full bg-white opacity-0 shadow-[0_0_16px_4px_rgba(61,107,255,.75)]"
      />
    </div>
  )
}
