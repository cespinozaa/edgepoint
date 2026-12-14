import type { ReactNode } from 'react'
import { PillButton } from '@/components/pill-button'
import { CONTACT, NAV_LINKS, SOCIAL_LINKS } from '@/content'
import { EMAIL_HREF, PHONE_HREF } from '@/lib/contact-links'

const YEAR = new Date().getFullYear()

export function Footer() {
  return (
    <footer className="dark relative -mt-(--r) overflow-hidden rounded-t-(--r) bg-ink px-(--pad) pt-[clamp(56px,7vw,96px)] pb-7 text-white">
      <div className="mx-auto max-w-[1240px]">
        <div className="grid grid-cols-2 gap-8 sm:grid-cols-3 min-[1100px]:grid-cols-[minmax(0,1.5fr)_repeat(3,minmax(0,1fr))]">
          <div className="col-span-full min-[1100px]:col-span-1">
            <h3 className="max-w-[12em] text-[clamp(28px,3vw,40px)] tracking-[-0.04em]">Let's build what comes next.</h3>
            <PillButton href="#contact" arrow magnetic className="mt-6">
              Start a project
            </PillButton>
          </div>
          <FooterList title="Explore">
            {NAV_LINKS.filter((l) => l.href !== '#contact').map((l) => (
              <li key={l.href}>
                <a href={l.href} className={linkClass}>
                  {l.label}
                </a>
              </li>
            ))}
          </FooterList>
          <FooterList title="Contact">
            <li>
              <a href={PHONE_HREF} className={linkClass}>
                {CONTACT.phone}
              </a>
            </li>
            <li>
              <a href={EMAIL_HREF} className={linkClass}>
                {CONTACT.email}
              </a>
            </li>
            <li>{CONTACT.hours}</li>
          </FooterList>
          <FooterList title="Follow">
            {SOCIAL_LINKS.map((s) => (
              <li key={s.label}>
                <a href={s.href} target="_blank" rel="noopener" className={linkClass}>
                  {s.label}
                </a>
              </li>
            ))}
          </FooterList>
        </div>

        <div
          aria-hidden="true"
          className="mt-[clamp(48px,8vw,120px)] flex justify-between text-[min(15.2vw,210px)] leading-[0.8] font-bold tracking-[-0.04em] select-none"
        >
          {'EDGEPOINT'.split('').map((ch, i) => (
            <span
              key={i}
              className="-mr-[0.06em] inline-block pr-[0.06em] transition-[translate,color] duration-[700ms,400ms] ease-edge hover:-translate-y-[8%] hover:text-brand"
            >
              {ch}
            </span>
          ))}
        </div>

        <div className="mt-7 flex flex-wrap justify-between gap-3 text-[13px] text-white/45">
          <span>© {YEAR} Edgepoint Building Group, Inc. All rights reserved.</span>
          <a href="#top" className="hover:text-white">
            Back to top
          </a>
        </div>
      </div>
    </footer>
  )
}

const linkClass =
  'text-white/82 no-underline transition-colors duration-300 hover:text-white hover:underline hover:underline-offset-4'

function FooterList({ title, children }: { title: string; children: ReactNode }) {
  return (
    <div>
      <h4 className="mb-3 text-[13px] font-medium tracking-normal text-white/45">{title}</h4>
      <ul className="m-0 grid list-none gap-2 p-0 text-white/82">{children}</ul>
    </div>
  )
}
