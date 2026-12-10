import { useState } from 'react'
import { motion } from 'motion/react'
import { ArrowRight } from 'lucide-react'
import { LineArt } from '@/components/line-art'
import { Sheet, SheetTitle } from '@/components/sheet'
import { SERVICES } from '@/content'
import { useFinePointer } from '@/hooks/use-media-query'
import { reveal } from '@/lib/reveal'
import { cn } from '@/lib/utils'

export function Services() {
  const [active, setActive] = useState(0)
  const fine = useFinePointer()
  const current = SERVICES[active]

  return (
    <Sheet id="services" tone="paper">
      <div className="mb-[clamp(40px,6vw,72px)] grid items-end gap-x-16 gap-y-6 md:grid-cols-[minmax(0,1.1fr)_minmax(0,1fr)]">
        <SheetTitle>What we build</SheetTitle>
        <motion.p {...reveal(1)} className="max-w-[36em] text-[17px] text-mute">
          One team from first estimate to final punch list. We bring field experience and modern planning tools to
          projects of every size.
        </motion.p>
      </div>

      <div className="grid items-start gap-[clamp(32px,5vw,80px)] lg:grid-cols-[minmax(0,1.25fr)_minmax(0,1fr)]">
        <div className="border-t border-ink/14">
          {SERVICES.map((s, i) => {
            const on = i === active
            return (
              <motion.div
                key={s.title}
                {...reveal(i)}
                onPointerEnter={fine ? () => setActive(i) : undefined}
                className={cn(
                  'group/svc relative border-b border-ink/14 py-[26px]',
                  'after:absolute after:inset-x-0 after:-bottom-px after:h-px after:origin-left after:bg-brand after:transition-transform after:duration-700 after:ease-edge',
                  on ? 'after:scale-x-100' : 'after:scale-x-0',
                )}
              >
                <button
                  type="button"
                  aria-pressed={on}
                  onClick={() => setActive(i)}
                  onFocus={() => setActive(i)}
                  className="flex w-full cursor-pointer items-center justify-between gap-4 text-left"
                >
                  <span
                    className={cn(
                      'text-[clamp(24px,2.6vw,36px)] leading-[1.1] font-bold tracking-[-0.035em] transition-[color,translate] duration-[400ms,600ms] ease-edge',
                      on
                        ? 'translate-x-2.5 text-ink'
                        : 'text-ink group-hover/svc:translate-x-2.5 lg:text-ink/40 lg:group-hover/svc:text-ink',
                    )}
                  >
                    {s.title}
                  </span>
                  <span
                    className={cn(
                      'grid size-11 flex-none place-items-center rounded-full border transition-[background-color,border-color,color,rotate] duration-[400ms,400ms,400ms,600ms] ease-edge',
                      on ? '-rotate-45 border-brand bg-brand text-white' : 'border-ink/14',
                    )}
                  >
                    <ArrowRight aria-hidden="true" strokeWidth={1.6} className="size-4" />
                  </span>
                </button>
                <p className="mt-2 max-w-[38em] text-base text-mute">{s.description}</p>
                {/* On phones the details sit under each service instead of in the side panel */}
                <ul className="mt-3.5 flex flex-wrap gap-x-2 gap-y-1.5 lg:hidden">
                  {s.bullets.map((b) => (
                    <li key={b} className="rounded-full border border-ink/14 px-[11px] py-[5px] text-[13px]">
                      {b}
                    </li>
                  ))}
                </ul>
              </motion.div>
            )
          })}
        </div>

        <motion.aside
          {...reveal(2)}
          aria-live="polite"
          className="dark sticky top-24 hidden overflow-hidden rounded-3xl bg-ink text-white lg:block"
        >
          <div className="relative aspect-[1/0.8] border-b border-white/14 p-8">
            <LineArt key={current.art} name={current.art} className="size-full" />
            <p className="absolute top-3.5 left-[18px] font-mono text-[13px] leading-[1.4] text-white/50">
              Fig. {active + 2}
            </p>
          </div>
          <div className="px-7 pt-6 pb-7">
            <h3 className="text-2xl">{current.title}</h3>
            <ul className="mt-4 grid grid-cols-2 gap-x-5 gap-y-2.5">
              {current.bullets.map((b) => (
                <li
                  key={b}
                  className="relative pl-4 text-[15px] text-white/72 before:absolute before:top-[0.7em] before:left-0 before:h-px before:w-2 before:bg-brand-bright"
                >
                  {b}
                </li>
              ))}
            </ul>
          </div>
        </motion.aside>
      </div>
    </Sheet>
  )
}
