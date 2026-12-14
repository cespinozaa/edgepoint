import { useRef, type PointerEvent, type ReactNode } from 'react'
import { motion, useMotionValue, useSpring } from 'motion/react'
import { LineArt } from '@/components/line-art'
import { PillButton } from '@/components/pill-button'
import { Sheet, SheetTitle } from '@/components/sheet'
import { PROJECTS, type Project } from '@/content'
import { useFinePointer, usePrefersReducedMotion } from '@/hooks/use-media-query'
import { reveal } from '@/lib/reveal'
import { cn } from '@/lib/utils'

export function Projects() {
  return (
    <Sheet id="projects" tone="ink">
      <div className="mb-[clamp(40px,6vw,72px)] grid items-end gap-x-16 gap-y-6 md:grid-cols-[minmax(0,1.1fr)_minmax(0,1fr)]">
        <SheetTitle>Selected projects</SheetTitle>
        <motion.div {...reveal(1)}>
          <p className="max-w-[36em] text-[17px] text-white/64">
            We are a young firm, so every project gets our full attention. Here is where we have started, and where we
            are headed next.
          </p>
        </motion.div>
      </div>

      <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
        {PROJECTS.map((p, i) => (
          <ProjectCard key={p.title} project={p} index={i} />
        ))}
        <TiltCard step={2} className="border-transparent bg-brand">
          <LineArt name="lot" className="on-brand h-[220px] px-7 pt-7 sm:h-[clamp(220px,24vw,330px)]" />
          <div className="flex grow flex-col items-start gap-2 px-[26px] pt-[22px] pb-[26px]">
            <span className="font-mono text-[13px] text-white/60">{String(PROJECTS.length + 1).padStart(2, '0')}</span>
            <h3 className="text-[clamp(22px,2vw,28px)]">Your project could be next.</h3>
            <p className="mb-3 max-w-[30em] text-[15px] text-white/78">
              We are taking on new commercial work. Tell us what you are planning and we will walk the
              site with you.
            </p>
            <PillButton href="#contact" arrow magnetic flood="ink" className="mt-auto">
              Build with us
            </PillButton>
          </div>
        </TiltCard>
      </div>
    </Sheet>
  )
}

function ProjectCard({ project, index }: { project: Project; index: number }) {
  return (
    <TiltCard step={index % 3} glow>
      <LineArt name={project.art} className="h-[220px] px-7 pt-7 sm:h-[clamp(220px,24vw,330px)]" />
      <div className="grid gap-2 px-[26px] pt-[22px] pb-[26px]">
        <span className="font-mono text-[13px] text-white/50">{String(index + 1).padStart(2, '0')}</span>
        <h3 className="text-[clamp(22px,2vw,28px)]">{project.title}</h3>
        <p className="text-[15px] text-white/62">{project.description}</p>
        <ul className="mt-1 flex flex-wrap gap-x-[18px] gap-y-1 text-[13px] text-white/48">
          {project.scope.map((s) => (
            <li key={s}>{s}</li>
          ))}
        </ul>
      </div>
    </TiltCard>
  )
}

/** A card that tilts toward the cursor, with an optional light that follows it. */
function TiltCard({
  children,
  className,
  step,
  glow = false,
}: {
  children: ReactNode
  className?: string
  step: number
  glow?: boolean
}) {
  const ref = useRef<HTMLElement>(null)
  const fine = useFinePointer()
  const reduced = usePrefersReducedMotion()
  const rx = useMotionValue(0)
  const ry = useMotionValue(0)
  const spring = { stiffness: 160, damping: 20, mass: 0.5 }
  const rotateX = useSpring(rx, spring)
  const rotateY = useSpring(ry, spring)

  const tilt = fine && !reduced
  const onPointerMove = (e: PointerEvent<HTMLElement>) => {
    const el = ref.current
    if (!el) return
    const r = el.getBoundingClientRect()
    const x = (e.clientX - r.left) / r.width
    const y = (e.clientY - r.top) / r.height
    el.style.setProperty('--mx', `${(x * 100).toFixed(1)}%`)
    el.style.setProperty('--my', `${(y * 100).toFixed(1)}%`)
    if (tilt) {
      rx.set((0.5 - y) * 5)
      ry.set((x - 0.5) * 7)
    }
  }
  const onPointerLeave = () => {
    rx.set(0)
    ry.set(0)
  }

  return (
    <motion.article
      ref={ref}
      {...reveal(step)}
      style={{ rotateX, rotateY, transformPerspective: 1100 }}
      onPointerMove={onPointerMove}
      onPointerLeave={onPointerLeave}
      className={cn(
        'relative flex flex-col overflow-hidden rounded-[22px] border transition-[border-color] duration-400',
        glow && 'card-glow border-white/14 bg-ink-2 hover:border-white/30',
        className,
      )}
    >
      {children}
    </motion.article>
  )
}
