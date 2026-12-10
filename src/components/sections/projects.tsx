import { useRef, type PointerEvent, type ReactNode } from 'react'
import { motion, useMotionValue, useSpring } from 'motion/react'
import { LineArt } from '@/components/line-art'
import { PillButton } from '@/components/pill-button'
import { Sheet, SheetTitle } from '@/components/sheet'
import { PROJECTS, type Project, type ProjectStatus } from '@/content'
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
          <p className="mt-3.5 text-[13px] text-white/45">Sample projects shown to set the layout.</p>
        </motion.div>
      </div>

      <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
        {PROJECTS.map((p, i) => (
          <ProjectCard key={p.title} project={p} step={i % 2} />
        ))}
        <TiltCard step={1} className="justify-between gap-10 border-transparent bg-brand p-[30px] sm:col-span-2">
          <svg viewBox="0 0 64 64" aria-hidden="true" className="size-16 fill-none stroke-white stroke-[1.2]">
            <path d="M2 2h60v60H2z" strokeDasharray="4 4" opacity=".55" />
            <path d="M32 18v28M18 32h28" />
          </svg>
          <div>
            <h3 className="text-[clamp(30px,3.4vw,48px)] tracking-[-0.045em]">Your project could be next.</h3>
            <p className="mt-3 max-w-[30em] text-base text-white/78">
              We are taking on new commercial and residential work. Tell us what you are planning and we will walk the
              site with you.
            </p>
          </div>
          <PillButton href="#contact" arrow magnetic className="self-start">
            Start a project
          </PillButton>
        </TiltCard>
      </div>
    </Sheet>
  )
}

const STATUS: Record<ProjectStatus, { label: string; dot: string }> = {
  completed: { label: 'Completed', dot: 'bg-white' },
  'in-progress': { label: 'In progress', dot: 'bg-brand-bright status-ping' },
  'pre-construction': { label: 'Pre-construction', dot: 'border border-white' },
}

function ProjectCard({ project, step }: { project: Project; step: number }) {
  const status = STATUS[project.status]
  return (
    <TiltCard step={step} glow className={cn(project.wide && 'sm:col-span-2')}>
      <LineArt name={project.art} className="h-[220px] px-7 pt-7 sm:h-[clamp(220px,24vw,330px)]" />
      <div className="mt-auto grid gap-2 px-[26px] pt-[22px] pb-[26px]">
        <span className="inline-flex items-center gap-2 text-[13px] text-white/72">
          <i className={cn('size-2 rounded-full', status.dot)} />
          {status.label}
        </span>
        <h3 className="text-[clamp(22px,2vw,28px)]">{project.title}</h3>
        <p className="text-[15px] text-white/62">{project.description}</p>
        <ul className="mt-1 flex flex-wrap gap-x-[18px] gap-y-1 text-[13px] text-white/48">
          {project.facts.map((f) => (
            <li key={f}>{f}</li>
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
