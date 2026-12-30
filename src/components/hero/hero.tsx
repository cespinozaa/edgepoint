import { useEffect, useRef, type RefObject } from 'react'
import { motion } from 'motion/react'
import { PillButton } from '@/components/pill-button'
import { HERO } from '@/content'
import { useFinePointer, usePrefersReducedMotion } from '@/hooks/use-media-query'
import { clamp } from '@/lib/math'
import { EASE } from '@/lib/reveal'
import { runWhenVisible } from '@/lib/visible-loop'
import { createInteriorBuild } from './interior-build'

export function Hero() {
  const sectionRef = useRef<HTMLElement>(null)

  return (
    <section
      id="top"
      ref={sectionRef}
      className="dark hero-bg relative flex flex-col justify-start overflow-hidden px-(--pad) pt-[76px] pb-[clamp(40px,7vh,80px)] lg:min-h-[max(100svh,680px)] lg:justify-end lg:pt-24"
    >
      <BuildFigure trackRef={sectionRef} />

      <div className="relative z-2 lg:max-w-[min(620px,42vw)]">
        <h1 className="text-[clamp(46px,6.4vw,100px)] leading-[0.95] tracking-[-0.05em]">
          {HERO.lines.map((line, i) => (
            <span key={line} className="block overflow-hidden pb-[0.07em]">
              <motion.span
                className="block"
                initial={{ y: '105%' }}
                animate={{ y: 0 }}
                transition={{ duration: 1.2, ease: EASE, delay: i * 0.12 }}
              >
                {line}
              </motion.span>
            </span>
          ))}
        </h1>
        <motion.p
          className="mt-6 max-w-[34em] text-[17px] text-white/72"
          initial={{ opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 1, ease: EASE, delay: 0.35 }}
        >
          {HERO.lede}
        </motion.p>
        <motion.div
          className="mt-8 flex flex-wrap gap-3"
          initial={{ opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 1, ease: EASE, delay: 0.5 }}
        >
          <PillButton href="#contact" arrow magnetic>
            Start a project
          </PillButton>
          <PillButton href="#services" variant="ghost">
            Explore services
          </PillButton>
        </motion.div>
      </div>
    </section>
  )
}

/** Corner tick marks around the drawing, like a viewfinder. */
const CORNERS = [
  'top-0 left-0 border-t border-l',
  'top-0 right-0 border-t border-r',
  'bottom-0 left-0 border-b border-l',
  'bottom-0 right-0 border-b border-r',
]

function BuildFigure({ trackRef }: { trackRef: RefObject<HTMLElement | null> }) {
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const reduced = usePrefersReducedMotion()
  const fine = useFinePointer()

  useEffect(() => {
    const canvas = canvasRef.current
    const track = trackRef.current
    if (!canvas || !track) return

    const orbit = fine && !reduced
    const build = createInteriorBuild(canvas, reduced, orbit)
    const resize = new ResizeObserver(() => build.fit())
    resize.observe(canvas)

    // the camera orbits as the cursor moves over the hero: a full turn across its width
    const onMove = (e: PointerEvent) => {
      const r = track.getBoundingClientRect()
      build.pointer(clamp((e.clientX - r.left) / r.width), clamp((e.clientY - r.top) / r.height))
    }
    const onLeave = () => build.pointer(0.5, 0.5)
    if (orbit) {
      track.addEventListener('pointermove', onMove)
      track.addEventListener('pointerleave', onLeave)
    }

    const stop = reduced ? () => {} : runWhenVisible(track, (dt) => build.step(dt))

    return () => {
      stop()
      resize.disconnect()
      if (orbit) {
        track.removeEventListener('pointermove', onMove)
        track.removeEventListener('pointerleave', onLeave)
      }
    }
  }, [trackRef, reduced, fine])

  return (
    <div
      className="relative mb-8 h-[clamp(300px,50svh,540px)] lg:absolute lg:top-[84px] lg:right-(--pad) lg:bottom-6 lg:left-[44%] lg:mb-0 lg:h-auto"
    >
      <canvas
        ref={canvasRef}
        role="img"
        aria-label="Line drawing of a room being built out (metal stud framing, drywall, taping and an acoustical ceiling), then the rest of the building and its offices rising around it"
        className="absolute inset-0 size-full"
      />
      {CORNERS.map((c) => (
        <i key={c} className={`absolute size-3.5 border-white/38 ${c}`} />
      ))}
    </div>
  )
}
