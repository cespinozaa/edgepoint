import { useRef, useState, type FormEvent } from 'react'
import { motion } from 'motion/react'
import { LineArt } from '@/components/line-art'
import { PillButton } from '@/components/pill-button'
import { Sheet, SheetTitle } from '@/components/sheet'
import { BUDGETS, CONTACT, PROJECT_TYPES, TIMELINES } from '@/content'
import { reveal } from '@/lib/reveal'
import { cn } from '@/lib/utils'

const DETAILS = [
  { label: 'Phone', value: CONTACT.phone },
  { label: 'Email', value: CONTACT.email },
  { label: 'Office hours', value: CONTACT.hours },
  { label: 'Service area', value: CONTACT.area },
]

const field =
  'w-full min-h-12 rounded-xl border border-ink/20 bg-paper px-3.5 py-3 text-base text-ink transition-[border-color,box-shadow,background-color] duration-300 focus:border-brand focus:bg-white focus:shadow-[0_0_0_3px_rgba(23,53,127,.16)] focus:outline-none'
const label = 'text-sm font-medium'

// Not connected yet: there is no backend. Hook this up to a form service
// (or a small PHP script on Hostinger) before launch.
const FORM_NOTE = "This form isn't connected yet, so nothing is sent."

export function Contact() {
  return (
    <Sheet
      id="contact"
      tone="paper"
      className="grid gap-[clamp(32px,6vw,96px)] lg:grid-cols-[minmax(0,0.9fr)_minmax(0,1.1fr)]"
    >
      <div>
        <SheetTitle>Start a project</SheetTitle>
        <motion.p {...reveal(1)} className="mt-6 max-w-[36em] text-[17px] text-mute">
          Tell us about your site, timeline and budget. We will get back to you within two business days.
        </motion.p>
        <motion.ul {...reveal(2)} className="mt-10 border-t border-ink/14">
          {DETAILS.map((d) => (
            <li
              key={d.label}
              className="grid gap-0.5 border-b border-ink/14 py-4 sm:grid-cols-[7.5em_minmax(0,1fr)] sm:gap-3"
            >
              <span className="text-mute">{d.label}</span>
              <b className="font-medium">{d.value}</b>
            </li>
          ))}
        </motion.ul>
        <motion.div
          {...reveal(3)}
          className="dark mt-8 grid grid-cols-2 items-center gap-5 rounded-[22px] bg-ink p-[22px] text-[15px] text-white/75"
        >
          <LineArt name="plot" className="h-[150px]" />
          <p>Have a lot, a lease or just an idea? We can start from any of them.</p>
        </motion.div>
      </div>

      <motion.div {...reveal(1)}>
        <InquiryForm />
      </motion.div>
    </Sheet>
  )
}

function InquiryForm() {
  const formRef = useRef<HTMLFormElement>(null)
  const nameRef = useRef<HTMLInputElement>(null)
  const emailRef = useRef<HTMLInputElement>(null)
  const [error, setError] = useState('')
  const [sentTo, setSentTo] = useState<string | null>(null)

  function onSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault()
    const name = nameRef.current?.value.trim() ?? ''
    const email = emailRef.current?.value ?? ''
    if (!name) {
      setError('Add your name so we know who to reply to.')
      nameRef.current?.focus()
      return
    }
    if (!email.includes('@')) {
      setError('Add a valid email address.')
      emailRef.current?.focus()
      return
    }
    setError('')
    setSentTo(name.split(/\s+/)[0])
  }

  function startOver() {
    formRef.current?.reset()
    setSentTo(null)
  }

  return (
    <form
      ref={formRef}
      noValidate
      onSubmit={onSubmit}
      className="grid gap-x-5 gap-y-[22px] rounded-3xl border border-ink/14 bg-white p-[clamp(22px,3vw,40px)] sm:grid-cols-2"
    >
      {sentTo !== null ? (
        <div className="col-span-full grid gap-3.5 py-3" role="status">
          <h3 className="text-[clamp(28px,3vw,40px)]">Thanks, {sentTo}.</h3>
          <p className="text-mute">{FORM_NOTE}</p>
          <PillButton variant="line" onClick={startOver} className="justify-self-start">
            Start over
          </PillButton>
        </div>
      ) : (
        <>
          <div className="grid content-start gap-2">
            <label htmlFor="f-name" className={label}>
              Name
            </label>
            <input ref={nameRef} id="f-name" name="name" autoComplete="name" required className={field} />
          </div>
          <div className="grid content-start gap-2">
            <label htmlFor="f-email" className={label}>
              Email
            </label>
            <input
              ref={emailRef}
              id="f-email"
              name="email"
              type="email"
              autoComplete="email"
              required
              className={field}
            />
          </div>
          <div className="grid content-start gap-2">
            <label htmlFor="f-phone" className={label}>
              Phone
            </label>
            <input id="f-phone" name="phone" type="tel" autoComplete="tel" className={field} />
          </div>
          <div className="grid content-start gap-2">
            <label htmlFor="f-company" className={label}>
              Company
            </label>
            <input id="f-company" name="company" autoComplete="organization" className={field} />
          </div>

          <fieldset className="col-span-full m-0 flex flex-wrap gap-2 border-0 p-0">
            <legend className={cn(label, 'mb-2 w-full p-0')}>Project type</legend>
            {PROJECT_TYPES.map((t, i) => (
              <label key={t} className="relative">
                <input type="radio" name="type" value={t} defaultChecked={i === 0} className="peer sr-only" />
                <span className="inline-flex min-h-11 cursor-pointer items-center rounded-full border border-ink/20 px-4 text-[15px] transition-[background-color,color,border-color] duration-300 peer-checked:border-ink peer-checked:bg-ink peer-checked:text-white peer-focus-visible:outline-2 peer-focus-visible:outline-offset-2 peer-focus-visible:outline-brand hover:border-ink">
                  {t}
                </span>
              </label>
            ))}
          </fieldset>

          <div className="grid content-start gap-2">
            <label htmlFor="f-budget" className={label}>
              Budget
            </label>
            <select id="f-budget" name="budget" defaultValue={BUDGETS[1]} className={field}>
              {BUDGETS.map((b) => (
                <option key={b}>{b}</option>
              ))}
            </select>
          </div>
          <div className="grid content-start gap-2">
            <label htmlFor="f-time" className={label}>
              Timeline
            </label>
            <select id="f-time" name="timeline" defaultValue={TIMELINES[1]} className={field}>
              {TIMELINES.map((t) => (
                <option key={t}>{t}</option>
              ))}
            </select>
          </div>
          <div className="col-span-full grid content-start gap-2">
            <label htmlFor="f-msg" className={label}>
              About the project
            </label>
            <textarea
              id="f-msg"
              name="message"
              placeholder="Location, size, what you have so far (drawings, permits, lot)"
              className={cn(field, 'min-h-[120px] resize-y')}
            />
          </div>

          <div className="col-span-full flex flex-wrap items-center justify-between gap-4">
            <small className={cn('text-[13px]', error ? 'text-[#b42318]' : 'text-mute')} aria-live="polite">
              {error || FORM_NOTE}
            </small>
            <PillButton type="submit" variant="dark" arrow magnetic>
              Send inquiry
            </PillButton>
          </div>
        </>
      )}
    </form>
  )
}
