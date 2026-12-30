import type { ReactNode } from 'react'
import { motion } from 'motion/react'
import { ArrowUpRight } from 'lucide-react'
import { ServiceAreaMap } from '@/components/dot-map'
import { Sheet, SheetTitle } from '@/components/sheet'
import { CONTACT, HOME_BASE } from '@/content'
import { EMAIL_HREF, PHONE_HREF } from '@/lib/contact-links'
import { reveal } from '@/lib/reveal'

const [user, domain] = CONTACT.email.split('@')

export function Contact() {
  return (
    <Sheet id="contact" tone="paper">
      <div className="grid items-end gap-[clamp(40px,5vw,72px)] lg:grid-cols-[minmax(0,1.2fr)_minmax(0,0.8fr)]">
        <div>
          <SheetTitle>Start a project</SheetTitle>
          <motion.p {...reveal(1)} className="mt-6 max-w-[36em] text-[17px] text-mute">
            Tell us about your site, timeline, and budget. We'll get back to you within two business days.
          </motion.p>
          <motion.figure {...reveal(2)} className="m-0 mt-[clamp(32px,5vw,56px)]">
            <ServiceAreaMap base={HOME_BASE} className="aspect-[2.45/1]" />
            <figcaption className="sr-only">Map of North Carolina, our service area</figcaption>
          </motion.figure>
        </div>

        <motion.div {...reveal(2)} className="rounded-3xl border border-ink/14 bg-white p-[clamp(24px,3vw,40px)]">
          <h3 className="text-[clamp(28px,2.8vw,40px)] tracking-[-0.045em]">Contact us</h3>
          <dl className="mt-6 border-t border-ink/14">
            <Row label="Phone" href={PHONE_HREF}>
              {CONTACT.phone}
            </Row>
            <Row label="Email" href={EMAIL_HREF}>
              {/* if it has to wrap, wrap after the @ */}
              {user}@<wbr />
              {domain}
            </Row>
          </dl>
          <dl className="mt-6 grid grid-cols-2 gap-x-6 gap-y-4 border-t border-ink/14 pt-5">
            <Detail label="Office hours">{CONTACT.hours}</Detail>
            <Detail label="Service area">{CONTACT.area}</Detail>
          </dl>
        </motion.div>
      </div>
    </Sheet>
  )
}

/** A phone or email line of the contact card: a big link with an arrow. */
function Row({ label, href, children }: { label: string; href: string; children: ReactNode }) {
  return (
    <div className="border-b border-ink/14 py-4 last:border-b-0 last:pb-0">
      <dt className="text-sm text-mute">{label}</dt>
      <dd className="mt-1">
        <a
          href={href}
          className="group/link flex items-center justify-between gap-3 text-[clamp(22px,2.2vw,30px)] leading-[1.2] font-bold tracking-[-0.03em] no-underline transition-colors duration-400 hover:text-brand"
        >
          <span className="[overflow-wrap:anywhere]">{children}</span>
          <ArrowUpRight
            aria-hidden="true"
            strokeWidth={1.4}
            className="size-6 shrink-0 text-ink/35 transition-[translate,color] duration-400 ease-edge group-hover/link:translate-x-0.5 group-hover/link:-translate-y-0.5 group-hover/link:text-brand"
          />
        </a>
      </dd>
    </div>
  )
}

/** A smaller detail under the links, such as office hours. */
function Detail({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div>
      <dt className="text-sm text-mute">{label}</dt>
      <dd className="mt-1 text-[15px] leading-[1.4] font-medium">{children}</dd>
    </div>
  )
}
