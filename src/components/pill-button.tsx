import type { PointerEvent, ReactNode } from 'react'
import { cva, type VariantProps } from 'class-variance-authority'
import { motion, useMotionValue, useSpring } from 'motion/react'
import { ArrowRight } from 'lucide-react'
import { useFinePointer, usePrefersReducedMotion } from '@/hooks/use-media-query'
import { cn } from '@/lib/utils'

const pill = cva(
  'group/btn inline-flex items-center gap-2.5 rounded-full border border-transparent text-[15px] font-medium no-underline cursor-pointer transition-[background-color,color,border-color] duration-350',
  {
    variants: {
      variant: {
        light: 'bg-white text-ink hover:bg-brand-bright hover:text-white',
        ghost: 'border-white/30 text-white hover:border-white',
        dark: 'bg-ink text-white hover:bg-brand',
        line: 'border-ink/14 bg-transparent text-ink hover:border-ink',
      },
      size: {
        md: 'min-h-[46px] px-5',
        sm: 'min-h-[42px] px-4',
      },
    },
    defaultVariants: { variant: 'light', size: 'md' },
  },
)

type PillButtonProps = VariantProps<typeof pill> & {
  children: ReactNode
  className?: string
  /** Show the sliding arrow after the label. */
  arrow?: boolean
  /** Button leans toward the cursor (mouse and trackpad only). */
  magnetic?: boolean
  /** Renders a link when set, otherwise a button. */
  href?: string
  type?: 'button' | 'submit'
  onClick?: () => void
}

/** The site's rounded "pill" button, as a link or a button. */
export function PillButton({
  children,
  className,
  variant,
  size,
  arrow = false,
  magnetic = false,
  href,
  type = 'button',
  onClick,
}: PillButtonProps) {
  const fine = useFinePointer()
  const reduced = usePrefersReducedMotion()
  const x = useMotionValue(0)
  const y = useMotionValue(0)
  const spring = { stiffness: 220, damping: 18, mass: 0.6 }
  const sx = useSpring(x, spring)
  const sy = useSpring(y, spring)

  const pull = magnetic && fine && !reduced
  const onPointerMove = pull
    ? (e: PointerEvent<HTMLElement>) => {
        const r = e.currentTarget.getBoundingClientRect()
        x.set((e.clientX - r.left - r.width / 2) * 0.2)
        y.set((e.clientY - r.top - r.height / 2) * 0.3)
      }
    : undefined
  const onPointerLeave = pull
    ? () => {
        x.set(0)
        y.set(0)
      }
    : undefined

  const content = (
    <>
      {children}
      {arrow && (
        <ArrowRight
          aria-hidden="true"
          strokeWidth={1.6}
          className="size-4 transition-transform duration-400 ease-edge group-hover/btn:translate-x-1"
        />
      )}
    </>
  )
  const shared = {
    className: cn(pill({ variant, size }), className),
    style: { x: sx, y: sy },
    onPointerMove,
    onPointerLeave,
    onClick,
  }

  return href ? (
    <motion.a href={href} {...shared}>
      {content}
    </motion.a>
  ) : (
    <motion.button type={type} {...shared}>
      {content}
    </motion.button>
  )
}
