import type { MotionProps } from 'motion/react'

/** The site's signature easing curve (same as --ease-edge in index.css). */
export const EASE: [number, number, number, number] = [0.2, 0.75, 0.15, 1]

/**
 * Fade-and-rise as an element scrolls into view.
 * `step` staggers siblings by 90ms each.
 * Usage: <motion.div {...reveal(1)}>
 */
export function reveal(step = 0): MotionProps {
  return {
    initial: { opacity: 0, y: 28 },
    whileInView: { opacity: 1, y: 0 },
    viewport: { once: true, margin: '0px 0px -8% 0px' },
    transition: { duration: 1, ease: EASE, delay: step * 0.09 },
  }
}
