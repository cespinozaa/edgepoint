import { useRef, type CSSProperties } from 'react'
import { useInView } from 'motion/react'
import { getArt, type ArtName } from '@/lib/line-art'
import { cn } from '@/lib/utils'

/** A blueprint drawing that draws itself in when it scrolls into view. */
export function LineArt({ name, className }: { name: ArtName; className?: string }) {
  const ref = useRef<HTMLDivElement>(null)
  const inView = useInView(ref, { once: true, margin: '0px 0px -8% 0px' })
  const art = getArt(name)

  return (
    <div ref={ref} className={cn('line-art', className)} data-draw={inView ? 'go' : 'wait'}>
      <svg viewBox={art.viewBox} aria-hidden="true">
        {art.paths.map((p) => (
          <path
            key={p.i}
            d={p.d}
            data-k={p.k || undefined}
            pathLength={p.k === 'h' || p.k === 'd' ? undefined : 1}
            style={{ '--i': p.i } as CSSProperties}
          />
        ))}
      </svg>
    </div>
  )
}
