import { useEffect, useRef, useState } from 'react'
import { AnimatePresence, motion, useMotionValueEvent, useScroll } from 'motion/react'
import { LogoMark } from '@/components/logo-mark'
import { PillButton } from '@/components/pill-button'
import { NAV_LINKS } from '@/content'
import { EASE } from '@/lib/reveal'
import { cn } from '@/lib/utils'

const SECTION_IDS = ['top', ...NAV_LINKS.map((l) => l.href.slice(1))]

export function Nav() {
  const [solid, setSolid] = useState(false)
  const [tucked, setTucked] = useState(false)
  const [menuOpen, setMenuOpen] = useState(false)
  const [active, setActive] = useState('top')
  const lastY = useRef(0)
  const { scrollY } = useScroll()

  // Frosted background once you leave the top; slides away while scrolling down.
  useMotionValueEvent(scrollY, 'change', (y) => {
    setSolid(y > 30)
    if (y > lastY.current + 6 && y > 320) setTucked(true)
    else if (y < lastY.current - 6) setTucked(false)
    lastY.current = y
  })

  // Underline the link for the section in the middle of the screen.
  useEffect(() => {
    const spy = new IntersectionObserver(
      (entries) => entries.forEach((e) => e.isIntersecting && setActive(e.target.id)),
      { rootMargin: '-45% 0px -50% 0px' },
    )
    for (const id of SECTION_IDS) {
      const el = document.getElementById(id)
      if (el) spy.observe(el)
    }
    return () => spy.disconnect()
  }, [])

  // Lock page scroll and close on Escape while the mobile menu is open.
  useEffect(() => {
    if (!menuOpen) return
    document.body.style.overflow = 'hidden'
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && setMenuOpen(false)
    window.addEventListener('keydown', onKey)
    return () => {
      document.body.style.overflow = ''
      window.removeEventListener('keydown', onKey)
    }
  }, [menuOpen])

  // Unlock scrolling right away so the browser can jump to the link's section.
  const closeMenuForLink = () => {
    document.body.style.overflow = ''
    setMenuOpen(false)
  }

  return (
    <>
      <header
        className={cn(
          'dark fixed inset-x-0 top-0 z-60 flex h-[68px] items-center gap-5 border-b px-(--pad) text-white transition-[translate,background-color,border-color] duration-500 ease-edge',
          solid || menuOpen
            ? 'border-white/14 bg-[rgba(8,8,9,.74)] backdrop-blur-[14px] backdrop-saturate-[1.4]'
            : 'border-transparent',
          tucked && !menuOpen && '-translate-y-full',
        )}
      >
        <a
          href="#top"
          aria-label="Edgepoint home"
          className="mr-auto flex items-center gap-2.5 text-[15px] font-bold tracking-[0.16em] no-underline"
        >
          <LogoMark />
          <span>EDGEPOINT</span>
        </a>

        <nav aria-label="Main" className="hidden gap-0.5 lg:flex">
          {NAV_LINKS.map((l) => {
            const on = active === l.href.slice(1)
            return (
              <a
                key={l.href}
                href={l.href}
                aria-current={on ? 'true' : undefined}
                className={cn(
                  'relative px-3 py-2.5 text-[15px] no-underline transition-colors duration-300 hover:text-white',
                  'after:absolute after:inset-x-3 after:bottom-1 after:h-px after:origin-left after:bg-brand-bright after:transition-transform after:duration-450 after:ease-edge hover:after:scale-x-100',
                  on ? 'text-white after:scale-x-100' : 'text-white/70 after:scale-x-0',
                )}
              >
                {l.label}
              </a>
            )
          })}
        </nav>

        <PillButton href="#contact" size="sm" arrow magnetic className="hidden lg:inline-flex">
          Start a project
        </PillButton>

        <button
          type="button"
          aria-expanded={menuOpen}
          aria-controls="mobile-menu"
          onClick={() => setMenuOpen((o) => !o)}
          className="inline-flex min-h-11 cursor-pointer items-center rounded-full border border-white/30 px-[18px] text-[15px] lg:hidden"
        >
          {menuOpen ? 'Close' : 'Menu'}
        </button>
      </header>

      <AnimatePresence>
        {menuOpen && (
          <motion.div
            id="mobile-menu"
            className="dark fixed inset-0 z-55 flex flex-col justify-center gap-1 bg-ink px-(--pad) pt-24 pb-12 text-white"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.4 }}
          >
            {NAV_LINKS.map((l, i) => (
              <motion.a
                key={l.href}
                href={l.href}
                onClick={closeMenuForLink}
                className="py-1 text-[clamp(34px,9vw,56px)] font-bold tracking-[-0.04em] no-underline"
                initial={{ opacity: 0, y: 18 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.6, ease: EASE, delay: i * 0.05 }}
              >
                {l.label}
              </motion.a>
            ))}
            <motion.div
              className="mt-7"
              initial={{ opacity: 0, y: 18 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.6, ease: EASE, delay: NAV_LINKS.length * 0.05 }}
            >
              <PillButton href="#contact" arrow onClick={closeMenuForLink} className="text-base">
                Start a project
              </PillButton>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  )
}

/** Thin blue bar across the top showing how far down the page you are. */
export function ScrollProgress() {
  const { scrollYProgress } = useScroll()
  return (
    <motion.div
      aria-hidden="true"
      className="fixed inset-x-0 top-0 z-70 h-0.5 origin-left bg-brand-bright"
      style={{ scaleX: scrollYProgress }}
    />
  )
}
