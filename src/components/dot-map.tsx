import { useEffect, useRef } from 'react'
import { useInView } from 'motion/react'
import { usePrefersReducedMotion } from '@/hooks/use-media-query'
import { clamp } from '@/lib/math'
import { NC_HEIGHT, NC_OUTLINE, projectNC } from '@/lib/nc-map'
import { runWhenVisible } from '@/lib/visible-loop'
import { cn } from '@/lib/utils'

const GAP = 2.5 // CSS pixels between stipple dots
const DOT = 0.75 // dot radius, CSS pixels
const BRAND = '#17357f'
const INTRO = 1.6 // seconds for the state to fill in, west to east
const PULSE = 2.4 // seconds per pulse ring

/** Repeatable 0 to 1 noise for a grid cell, so the stipple is the same on every load. */
function hash(x: number, y: number, k: number) {
  const s = Math.sin(x * 127.1 + y * 311.7 + k * 74.7) * 43758.5453
  return s - Math.floor(s)
}

/**
 * North Carolina in fine stipple, densest in the mountains and lighter toward
 * the coast. It fills in from west to east when it scrolls into view, and a
 * pulse marks home base.
 */
export function ServiceAreaMap({
  base,
  label = 'Home base',
  className,
}: {
  base: { lat: number; lon: number }
  label?: string
  className?: string
}) {
  const boxRef = useRef<HTMLDivElement>(null)
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const reduced = usePrefersReducedMotion()
  const inView = useInView(boxRef, { once: true, margin: '0px 0px -8% 0px' })
  const startedRef = useRef(false)

  useEffect(() => {
    startedRef.current = inView
  }, [inView])

  useEffect(() => {
    const box = boxRef.current
    const cv = canvasRef.current
    const g = cv?.getContext('2d')
    const mask = document.createElement('canvas')
    const mg = mask.getContext('2d', { willReadFrequently: true })
    const layer = document.createElement('canvas')
    const lg = layer.getContext('2d')
    if (!box || !cv || !g || !mg || !lg) return

    let w = 0, h = 0, dpr = 1, scale = 0, ox = 0, oy = 0
    let xs = new Float32Array(0), ys = new Float32Array(0), rs = new Float32Array(0), at = new Float32Array(0)
    let t = 0, intro = reduced ? INTRO : 0, baked = false

    /** Lay out the stipple: dots on a jittered grid inside the state, thinning out toward the coast. */
    function build() {
      if (!cv || !mg) return
      const r = cv.getBoundingClientRect()
      dpr = Math.min(2, window.devicePixelRatio || 1)
      w = r.width
      h = r.height
      cv.width = layer.width = Math.max(1, Math.round(w * dpr))
      cv.height = layer.height = Math.max(1, Math.round(h * dpr))
      // fit the state, leaving room above and to the right for the home base label
      scale = Math.min(w * 0.97, (h * 0.94) / NC_HEIGHT)
      ox = (w - scale) / 2
      oy = (h - scale * NC_HEIGHT) / 2

      const mw = Math.ceil(w), mh = Math.ceil(h)
      mask.width = mw
      mask.height = mh
      mg.clearRect(0, 0, mw, mh)
      mg.beginPath()
      for (const ring of NC_OUTLINE) {
        mg.moveTo(ox + ring[0][0] * scale, oy + ring[0][1] * scale)
        for (const [x, y] of ring) mg.lineTo(ox + x * scale, oy + y * scale)
        mg.closePath()
      }
      mg.fill()
      const inside = mg.getImageData(0, 0, mw, mh).data

      const px: number[] = [], py: number[] = [], pr: number[] = [], pa: number[] = []
      const cols = Math.ceil(w / GAP), rows = Math.ceil(h / GAP)
      for (let j = 0; j < rows; j++) {
        for (let i = 0; i < cols; i++) {
          const x = (i + 0.5 + (hash(i, j, 1) - 0.5) * 0.8) * GAP
          const y = (j + 0.5 + (hash(i, j, 2) - 0.5) * 0.8) * GAP
          const mx = Math.floor(x), my = Math.floor(y)
          if (mx < 0 || my < 0 || mx >= mw || my >= mh || inside[(my * mw + mx) * 4 + 3] < 128) continue
          const east = clamp((x - ox) / scale)
          if (hash(i, j, 3) > 0.97 - 0.4 * Math.pow(east, 1.4)) continue
          px.push(x)
          py.push(y)
          pr.push(DOT * (0.75 + 0.5 * hash(i, j, 4)))
          pa.push(east * 0.8 + hash(i, j, 5) * 0.2)
        }
      }
      xs = Float32Array.from(px)
      ys = Float32Array.from(py)
      rs = Float32Array.from(pr)
      at = Float32Array.from(pa)
      baked = false
      draw()
    }

    /** Draw the dots shown so far into the layer canvas; once all are in, keep it as is. */
    function paintDots() {
      if (!lg) return
      const k = clamp(intro / INTRO)
      const shown = (1 - (1 - k) * (1 - k)) * 1.001
      lg.setTransform(dpr, 0, 0, dpr, 0, 0)
      lg.clearRect(0, 0, w, h)
      const dots = new Path2D()
      for (let i = 0; i < xs.length; i++) {
        if (at[i] > shown) continue
        dots.moveTo(xs[i] + rs[i], ys[i])
        dots.arc(xs[i], ys[i], rs[i], 0, Math.PI * 2)
      }
      lg.fillStyle = BRAND
      lg.fill(dots)
      baked = k >= 1
    }

    function draw() {
      if (!g || !w) return
      if (!baked) paintDots()
      g.setTransform(1, 0, 0, 1, 0, 0)
      g.clearRect(0, 0, g.canvas.width, g.canvas.height)
      g.drawImage(layer, 0, 0)
      g.setTransform(dpr, 0, 0, dpr, 0, 0)

      // home base: a solid dot with rings spreading out from it
      const [bx, by] = projectNC(base.lat, base.lon)
      const x = ox + bx * scale, y = oy + by * scale
      const show = clamp((intro - INTRO * 0.6) / 0.4)
      if (show <= 0) return
      g.lineWidth = 1.25
      for (let n = 0; n < 2; n++) {
        const p = reduced ? 0.45 : ((t / PULSE + n / 2) % 1 + 1) % 1
        g.strokeStyle = `rgba(61,107,255,${((1 - p) * 0.9 * show).toFixed(3)})`
        g.beginPath()
        g.arc(x, y, 5 + p * 22, 0, Math.PI * 2)
        g.stroke()
      }
      g.fillStyle = `rgba(242,242,240,${show})`
      g.beginPath()
      g.arc(x, y, 6.5, 0, Math.PI * 2)
      g.fill()
      g.fillStyle = `rgba(61,107,255,${show})`
      g.beginPath()
      g.arc(x, y, 4.5, 0, Math.PI * 2)
      g.fill()
      if (label) {
        g.font = '500 12px ui-monospace, "SF Mono", Menlo, Consolas, monospace'
        g.textBaseline = 'middle'
        g.lineJoin = 'round'
        g.lineWidth = 5
        g.strokeStyle = `rgba(242,242,240,${show})`
        g.strokeText(label, x + 14, y - 14)
        g.fillStyle = `rgba(10,10,11,${0.7 * show})`
        g.fillText(label, x + 14, y - 14)
      }
    }

    const resize = new ResizeObserver(build)
    resize.observe(cv)
    const stop = reduced
      ? () => {}
      : runWhenVisible(box, (dt) => {
          t += dt
          if (startedRef.current && intro < INTRO) intro += dt
          draw()
        })

    return () => {
      stop()
      resize.disconnect()
    }
  }, [base.lat, base.lon, label, reduced])

  return (
    <div ref={boxRef} className={cn('relative', className)}>
      <canvas ref={canvasRef} aria-hidden="true" className="absolute inset-0 size-full" />
    </div>
  )
}
