import type { ReactNode } from 'react'
import { motion } from 'motion/react'
import { reveal } from '@/lib/reveal'
import { cn } from '@/lib/utils'

/**
 * A full-width section with rounded top corners that slides over the one above,
 * like stacked drawing sheets. "paper" is off-white, "ink" is black.
 */
export function Sheet({
  id,
  tone,
  className,
  children,
}: {
  id: string
  tone: 'paper' | 'ink'
  className?: string
  children: ReactNode
}) {
  return (
    <section
      id={id}
      className={cn(
        'relative -mt-(--r) rounded-t-(--r) px-(--pad) pt-[clamp(64px,9vw,128px)] pb-[calc(clamp(64px,9vw,128px)+var(--r))]',
        tone === 'paper' ? 'bg-paper text-ink scheme-light' : 'dark bg-ink text-white',
      )}
    >
      <div className={cn('mx-auto max-w-[1240px]', className)}>{children}</div>
    </section>
  )
}

/** Big section heading that rises into view. */
export function SheetTitle({ children, className }: { children: ReactNode; className?: string }) {
  return (
    <motion.h2
      {...reveal()}
      className={cn('text-[clamp(40px,5.6vw,80px)] tracking-[-0.05em] text-balance', className)}
    >
      {children}
    </motion.h2>
  )
}
