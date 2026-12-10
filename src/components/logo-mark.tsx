import { cn } from '@/lib/utils'

/** Placeholder mark from the prototype. Swap for the real Edgepoint logo when it's ready. */
export function LogoMark({ className }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 24 24"
      aria-hidden="true"
      className={cn('size-[22px] fill-none stroke-current stroke-2', className)}
    >
      <path d="M5 21V5h16" />
      <path d="M10 21V10h11" opacity=".45" />
      <circle cx="5" cy="5" r="2.6" className="fill-brand-bright stroke-none" />
    </svg>
  )
}
