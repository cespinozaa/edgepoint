import { useEffect, useRef, type RefObject } from 'react'
import { motion } from 'motion/react'
import { RotateCw } from 'lucide-react'
import { PillButton } from '@/components/pill-button'
import { HERO } from '@/content'
import { useFinePointer, usePrefersReducedMotion } from '@/hooks/use-media-query'
import { clamp } from '@/lib/math'
import { EASE } from '@/lib/reveal'
import { runWhenVisible } from '@/lib/visible-loop'
import { createTower, FLOORS, type Tower } from './tower'

export function Hero() {
  const sectionRef = useRef<HTMLElement>(null)

  return (
    <section
      id="top"
      ref={sectionRef}
      className="dark hero-bg relative flex flex-col justify-start overflow-hidden px-(--pad) pt-[76px] pb-[clamp(40px,7vh,80px)] lg:min-h-[max(100svh,680px)] lg:justify-end lg:pt-24"
    >
      <TowerFigure trackRef={sectionRef} />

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

function TowerFigure({ trackRef }: { trackRef: RefObject<HTMLElement | null> }) {
  const boxRef = useRef<HTMLDivElement>(null)
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const levelRef = useRef<HTMLSpanElement>(null)
  const elevationRef = useRef<HTMLElement>(null)
  const stageRef = useRef<HTMLDivElement>(null)
  const barRef = useRef<HTMLElement>(null)
  const towerRef = useRef<Tower | null>(null)
  const reduced = usePrefersReducedMotion()
  const fine = useFinePointer()

  useEffect(() => {
    const canvas = canvasRef.current
    const box = boxRef.current
    const track = trackRef.current
    const level = levelRef.current
    const elevation = elevationRef.current
    const stage = stageRef.current
    const bar = barRef.current
    if (!canvas || !box || !track || !level || !elevation || !stage || !bar) return

    const tower = createTower(canvas, { level, elevation, stage, bar }, reduced)
    towerRef.current = tower
    const resize = new ResizeObserver(() => tower.fit())
    resize.observe(canvas)

    // the camera orbits a little as the cursor moves over the hero
    const onMove = (e: PointerEvent) => {
      const r = box.getBoundingClientRect()
      tower.pointer(clamp((e.clientX - r.left) / r.width), clamp((e.clientY - r.top) / r.height))
    }
    const onLeave = () => tower.pointer(0.5, 0.5)
    const orbit = fine && !reduced
    if (orbit) {
      track.addEventListener('pointermove', onMove)
      track.addEventListener('pointerleave', onLeave)
    }

    const stop = reduced ? () => {} : runWhenVisible(track, (dt) => tower.step(dt))

    return () => {
      stop()
      resize.disconnect()
      if (orbit) {
        track.removeEventListener('pointermove', onMove)
        track.removeEventListener('pointerleave', onLeave)
      }
      towerRef.current = null
    }
  }, [trackRef, reduced, fine])

  return (
    <div
      ref={boxRef}
      className="relative mb-8 h-[clamp(380px,60svh,620px)] lg:absolute lg:top-[84px] lg:right-(--pad) lg:bottom-6 lg:left-[44%] lg:mb-0 lg:h-auto"
    >
      <canvas
        ref={canvasRef}
        role="img"
        aria-label="Line drawing of a twisting tower being built floor by floor"
        className="absolute inset-0 h-[calc(100%-84px)] w-full lg:h-full"
      />
      {CORNERS.map((c) => (
        <i key={c} className={`absolute size-3.5 border-white/38 ${c}`} />
      ))}

      <div className="absolute inset-x-0 bottom-0 grid grid-cols-[auto_minmax(0,1fr)_auto] items-center gap-x-3.5 gap-y-1 rounded-[14px] border border-white/14 bg-[rgba(10,10,12,.6)] px-4 py-3.5 font-mono text-[13px] leading-normal text-white/55 backdrop-blur-[8px] lg:inset-auto lg:top-4 lg:right-[18px] lg:w-[220px] lg:grid-cols-1 lg:items-stretch lg:gap-1">
        <div className="flex justify-between gap-3">
          <span>Level</span>
          <b className="font-medium whitespace-nowrap text-white">
            <span ref={levelRef}>00</span> / {FLOORS}
          </b>
        </div>
        <div className="hidden justify-between gap-3 lg:flex">
          <span>Elevation</span>
          <b ref={elevationRef} className="font-medium whitespace-nowrap text-white">
            +0.0 m
          </b>
        </div>
        <div ref={stageRef} className="font-sans text-sm leading-[1.3] font-medium text-white lg:mt-1.5">
          Surveying the site
        </div>
        <div className="col-span-full row-start-2 h-0.5 bg-white/12 lg:col-span-1 lg:row-start-auto lg:mt-1.5">
          <i ref={barRef} className="block h-full origin-left bg-brand-bright" style={{ transform: 'scaleX(0)' }} />
        </div>
        {fine && !reduced && <span className="mt-1 hidden lg:block">Move the cursor to orbit</span>}
        {!reduced && (
          <button
            type="button"
            onClick={() => towerRef.current?.replay()}
            className="col-start-3 row-start-1 inline-flex min-h-10 cursor-pointer items-center justify-center gap-2 rounded-full border border-white/14 px-3.5 font-sans text-sm text-white transition-[border-color,background-color] duration-300 hover:border-brand-bright hover:bg-brand-bright/12 lg:col-start-auto lg:row-start-auto lg:mt-2"
          >
            <RotateCw aria-hidden="true" strokeWidth={1.6} className="size-[15px]" />
            Replay build
          </button>
        )}
      </div>
    </div>
  )
}
