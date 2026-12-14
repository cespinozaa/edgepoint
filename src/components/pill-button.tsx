import type { PointerEvent, ReactNode } from 'react'
import { cva, type VariantProps } from 'class-variance-authority'
import { motion, useMotionValue, useSpring } from 'motion/react'
import { ArrowRight } from 'lucide-react'
import { useFinePointer, usePrefersReducedMotion } from '@/hooks/use-media-query'
import { cn } from '@/lib/utils'

const FADE = 'transition-[background-color,color,border-color] duration-350'

const pill = cva(
  'group/btn relative inline-flex items-center gap-2.5 rounded-full border border-transparent text-[15px] font-medium no-underline cursor-pointer',
  {
    variants: {
      variant: {
        /* white pill whose arrow chip floods it on hover (see .pill-flood in index.css) */
        light: 'pill-flood',
        ghost: `${FADE} border-white/30 text-white hover:border-white`,
        dark: `${FADE} bg-ink text-white hover:bg-brand`,
        line: `${FADE} border-ink/14 bg-transparent text-ink hover:border-ink`,
      },
      size: {
        md: 'min-h-[46px] px-5 [--chip:17px]',
        sm: 'min-h-[42px] px-4 [--chip:15px]',
      },
      /** Colour that floods a light pill on hover. Use ink on dark blue backgrounds. */
      flood: {
        brand: '[--flood:var(--color-brand)]',
        ink: '[--flood:var(--color-ink)]',
      },
    },
    defaultVariants: { variant: 'light', size: 'md', flood: 'brand' },
  },
)

type PillButtonProps = VariantProps<typeof pill> & {
  children: ReactNode
  className?: string
  /** Show the arrow after the label (in a round chip on light pills). */
  arrow?: boolean
  /** Button leans toward the cursor (mouse and trackpad only). */
  magnetic?: boolean
  /** Renders a link when set, otherwise a button. */
  href?: string
  type?: 'button' | 'submit'
  onClick?: () => void
}

const CHIP = 'relative grid size-[calc(var(--chip)*2)] shrink-0 place-items-center overflow-hidden rounded-full'
const ARROW =
  'size-4 transition-transform duration-0 ease-edge group-hover/btn:duration-500 group-focus-visible/btn:duration-500'

/** The site's rounded "pill" button, as a link or a button. */
export function PillButton({
  children,
  className,
  variant = 'light',
  size,
  flood,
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

  const light = variant === 'light'
  const chip = light && arrow
  // Light pills draw their content twice: ink on white, and a white copy on the
  // flood layer that is revealed as the arrow chip swells (see .pill-flood).
  const content = light ? (
    <>
      {children}
      {chip && <span className={CHIP} />}
      <span aria-hidden="true" className="pill-flood-fill">
        {children}
        {chip && (
          <span className={CHIP}>
            <ArrowRight strokeWidth={1.6} className={cn(ARROW, 'group-hover/btn:translate-x-6 group-focus-visible/btn:translate-x-6')} />
            <ArrowRight
              strokeWidth={1.6}
              className={cn(ARROW, 'absolute -translate-x-6 group-hover/btn:translate-x-0 group-focus-visible/btn:translate-x-0')}
            />
          </span>
        )}
      </span>
    </>
  ) : (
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
    className: cn(pill({ variant, size, flood }), chip && 'gap-3 pr-[5px]', className),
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
