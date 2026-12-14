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
        <Terrain />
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

/** Contour lines of a site survey. They rise to meet the cursor. */
function Terrain() {
  const boxRef = useRef<HTMLElement>(null)
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const reduced = usePrefersReducedMotion()

  useEffect(() => {
    const box = boxRef.current
    const cv = canvasRef.current
    const g = cv?.getContext('2d')
    if (!box || !cv || !g) return

    let w = 0, h = 0, dpr = 1, t = 3, px = 0.5, py = 0.5, pa = 0, paTarget = 0
    let ys = new Float32Array(0)

    function draw() {
      if (!w || !g) return
      g.setTransform(dpr, 0, 0, dpr, 0, 0)
      g.clearRect(0, 0, w, h)
      const rows = 30
      const cols = Math.max(40, Math.round(w / 6))
      const t0 = h * 0.2
      const bottom = h - 70
      const span = bottom - t0
      if (ys.length !== cols + 1) ys = new Float32Array(cols + 1)
      for (let r = 0; r < rows; r++) {
        const v = r / (rows - 1)
        const base = t0 + v * span
        const amp = span * (0.18 + 0.3 * v)
        for (let c = 0; c <= cols; c++) {
          const x = c / cols
          const env = Math.exp(-(((x - 0.5) / 0.3) ** 2))
          const n =
            0.55 +
            (0.45 *
              (Math.sin(x * 7 + t * 0.5 + r * 0.42) * 0.5 +
                Math.sin(x * 15.3 - t * 0.37 + r * 0.19) * 0.22 +
                Math.sin(x * 3.3 + r * 0.31 + t * 0.21) * 0.6)) /
              1.32
          const bump = pa * Math.exp(-(((x - px) / 0.1) ** 2) - ((v - py) / 0.18) ** 2)
          ys[c] = base - amp * (env * n + bump * 0.9)
        }
        // fill below each line so nearer ridges hide the ones behind
        g.beginPath()
        g.moveTo(0, ys[0])
        for (let c = 1; c <= cols; c++) g.lineTo((c / cols) * w, ys[c])
        g.lineTo(w, bottom + 1)
        g.lineTo(0, bottom + 1)
        g.closePath()
        g.fillStyle = '#070708'
        g.fill()
        g.beginPath()
        g.moveTo(0, ys[0])
        for (let c = 1; c <= cols; c++) g.lineTo((c / cols) * w, ys[c])
        const near = pa * clamp(1 - Math.abs(v - py) / 0.12)
        g.lineWidth = near > 0.3 ? 1.4 : 1
        g.strokeStyle =
          near > 0.3 ? `rgba(110,148,255,${(0.5 + 0.5 * near).toFixed(3)})` : `rgba(255,255,255,${(0.16 + 0.6 * v).toFixed(3)})`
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
      px = (e.clientX - r.left) / r.width
      py = clamp(((e.clientY - r.top) / r.height - 0.12) / 0.72)
      paTarget = 1
      if (reduced) {
        pa = 1
        draw()
      }
    }
    const onLeave = () => {
      paTarget = 0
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
      <figcaption className="absolute inset-x-[22px] bottom-5 text-sm text-white/62">
        Every project starts with the ground it stands on.
      </figcaption>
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
