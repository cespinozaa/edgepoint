import { motion } from 'motion/react'
import { Sheet, SheetTitle } from '@/components/sheet'
import { SAFETY_PILLARS } from '@/content'
import { reveal } from '@/lib/reveal'

export function Safety() {
  return (
    <Sheet
      id="safety"
      tone="paper"
      className="grid items-start gap-[clamp(32px,6vw,96px)] lg:grid-cols-[minmax(0,1fr)_minmax(0,1.2fr)]"
    >
      <div>
        <SheetTitle>Safety isn't just a step. It's the standard.</SheetTitle>
        <motion.p {...reveal(1)} className="mt-6 max-w-[36em] text-[17px] text-mute">
          Every site runs on a written safety plan, daily briefings, and a crew that is empowered to stop work when
          something isn't right.
        </motion.p>
      </div>

      <div className="grid gap-px overflow-hidden rounded-[22px] border border-ink/14 bg-ink/14 sm:grid-cols-2">
        {SAFETY_PILLARS.map(({ title, text, icon: Icon }, i) => (
          <motion.div
            key={title}
            {...reveal(i)}
            className="group/pillar grid content-start gap-2.5 bg-paper p-[30px] transition-colors duration-400 hover:bg-white"
          >
            <Icon
              aria-hidden="true"
              strokeWidth={1.4}
              className="size-[38px] text-brand transition-transform duration-600 ease-edge group-hover/pillar:-translate-y-1"
            />
            <h3 className="text-xl tracking-[-0.02em]">{title}</h3>
            <p className="text-[15px] text-mute">{text}</p>
          </motion.div>
        ))}
      </div>
    </Sheet>
  )
}
