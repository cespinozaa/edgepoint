import { useEffect, useRef, type RefObject } from 'react'
import { motion } from 'motion/react'
import { RotateCw } from 'lucide-react'
import { PillButton } from '@/components/pill-button'
import { HERO } from '@/content'
import { useFinePointer, usePrefersReducedMotion } from '@/hooks/use-media-query'
import { clamp } from '@/lib/math'
import { EASE } from '@/lib/reveal'
import { runWhenVisible } from '@/lib/visible-loop'
import { createInteriorBuild, PHASES, STUD_COUNT, type InteriorBuild } from './interior-build'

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
  const phaseRef = useRef<HTMLSpanElement>(null)
  const countLabelRef = useRef<HTMLSpanElement>(null)
  const countRef = useRef<HTMLElement>(null)
  const stageRef = useRef<HTMLDivElement>(null)
  const barRef = useRef<HTMLElement>(null)
  const panelRef = useRef<HTMLDivElement>(null)
  const buildRef = useRef<InteriorBuild | null>(null)
  const reduced = usePrefersReducedMotion()
  const fine = useFinePointer()

  useEffect(() => {
    const canvas = canvasRef.current
    const track = trackRef.current
    const phase = phaseRef.current
    const countLabel = countLabelRef.current
    const count = countRef.current
    const stage = stageRef.current
    const bar = barRef.current
    const panel = panelRef.current
    if (!canvas || !track || !phase || !countLabel || !count || !stage || !bar || !panel) return

    const orbit = fine && !reduced
    const build = createInteriorBuild(canvas, { phase, countLabel, count, stage, bar, panel }, reduced, orbit)
    buildRef.current = build
    const resize = new ResizeObserver(() => build.fit())
    resize.observe(canvas)
    resize.observe(panel)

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
      buildRef.current = null
    }
  }, [trackRef, reduced, fine])

  return (
    <div
      className="relative mb-8 h-[clamp(380px,60svh,620px)] lg:absolute lg:top-[84px] lg:right-(--pad) lg:bottom-6 lg:left-[44%] lg:mb-0 lg:h-auto"
    >
      <canvas
        ref={canvasRef}
        role="img"
        aria-label="Line drawing of a room being built out (metal stud framing, drywall, taping and an acoustical ceiling), then the rest of the building and its offices rising around it"
        className="absolute inset-0 h-[calc(100%-84px)] w-full lg:h-full"
      />
      {CORNERS.map((c) => (
        <i key={c} className={`absolute size-3.5 border-white/38 ${c}`} />
      ))}

      <div
        ref={panelRef}
        className="absolute inset-x-0 bottom-0 grid grid-cols-[auto_minmax(0,1fr)_auto] items-center gap-x-3.5 gap-y-1 rounded-[14px] border border-white/14 bg-[rgba(10,10,12,.6)] px-4 py-3.5 font-mono text-[13px] leading-normal text-white/55 backdrop-blur-[8px] lg:inset-auto lg:top-3 lg:right-3 lg:w-[168px] lg:grid-cols-[minmax(0,1fr)_auto] lg:gap-x-2 lg:gap-y-0.5 lg:rounded-[10px] lg:px-3 lg:py-2.5 lg:text-[11px]"
      >
        <div className="flex justify-between gap-3 lg:col-span-2">
          <span>Phase</span>
          <b className="font-medium whitespace-nowrap text-white">
            <span ref={phaseRef}>01</span> / {String(PHASES).padStart(2, '0')}
          </b>
        </div>
        <div className="hidden justify-between gap-3 lg:col-span-2 lg:flex">
          <span ref={countLabelRef}>Studs</span>
          <b ref={countRef} className="font-medium whitespace-nowrap text-white">
            00 / {STUD_COUNT}
          </b>
        </div>
        <div ref={stageRef} className="font-sans text-sm leading-[1.3] font-medium text-white lg:col-start-1 lg:row-start-3 lg:mt-1 lg:text-xs">
          Laying out the walls
        </div>
        <div className="col-span-full row-start-2 h-0.5 bg-white/12 lg:row-start-4 lg:mt-1.5">
          <i ref={barRef} className="block h-full origin-left bg-brand-bright" style={{ transform: 'scaleX(0)' }} />
        </div>
        {!reduced && (
          <button
            type="button"
            title="Replay build"
            onClick={() => buildRef.current?.replay()}
            className="col-start-3 row-start-1 inline-flex min-h-10 min-w-10 cursor-pointer items-center justify-center rounded-full border border-white/14 text-white transition-[border-color,background-color] duration-300 hover:border-brand-bright hover:bg-brand-bright/12 lg:col-start-2 lg:row-start-3 lg:mt-1 lg:min-h-7 lg:min-w-7"
          >
            <RotateCw aria-hidden="true" strokeWidth={1.6} className="size-[15px] lg:size-3.5" />
            <span className="sr-only">Replay build</span>
          </button>
        )}
      </div>
    </div>
  )
}
