/**
 * all site info
 */
import { ChartLine, ClipboardList, HardHat, TrafficCone, type LucideIcon } from 'lucide-react'
import type { ArtName } from '@/lib/line-art'

export const NAV_LINKS = [
  { href: '#services', label: 'Services' },
  { href: '#projects', label: 'Projects' },
  { href: '#safety', label: 'Safety' },
  { href: '#about', label: 'About' },
  { href: '#contact', label: 'Contact' },
]

// TODO: replace with real contact details before launch
export const CONTACT = {
  phone: '(336) 954-6329',
  email: 'info@edgepointbg.com',
  hours: 'Mon to Fri, 8 am to 5 pm',
  area: 'North Carolina',
}

// TODO: replace with the president's real name
export const PRESIDENT = {
  name: 'Alvaro Espinoza',
  title: 'President',
}

// TODO: set to the real office. Placeholder near Greensboro (336 area code).
// Shown as a pulse on the service area map.
export const HOME_BASE = { lat: 36.07, lon: -79.79 }

// TODO: replace with Edgepoint's real profiles
export const SOCIAL_LINKS = [
  { label: 'LinkedIn', href: 'https://www.linkedin.com/' },
  { label: 'Instagram', href: 'https://www.instagram.com/' },
]

export const HERO = {
  lines: ['Precision at', 'every edge.'],
  lede: 'Edgepoint is a specialty contractor for commercial construction. We plan with care, build with precision and keep you informed from first survey to final walkthrough.',
}

export const TICKER_WORDS = [
  'Specialty contracting',
  'Design-build',
  'Pre-construction',
  'Interiors and renovation',
  'Built on precision',
  'Driven by trust',
]

export interface Service {
  title: string
  description: string
  bullets: string[]
  art: ArtName
}

export const SERVICES: Service[] = [
  {
    title: 'Interior Framing',
    description: 'Precise, code-compliant framing that sets the structure for every interior space.',
    bullets: ['Metal stud framing', 'Ceiling framing', 'Door & window framing', 'Blocking & backing for fixtures', 'Shaft walls'],
    art: 'gc',
  },
  {
    title: 'Exterior Framing',
    description: 'Strong, square building envelopes framed to spec and ready for finish.',
    bullets: ['Load-bearing & non-load-bearing walls', 'Curtain Wall Framing', 'Door & window framing', 'Head-of-wall Deflection Systems', 'Bridging & Bracing', 'Rainscreen Framing'],
    art: 'db',
  },
  {
    title: 'Interior Finishing',
    description: 'Clean, durable finishes that turn framed space into a finished one.',
    bullets: ['Drywall hanging, taping, & finishing', 'Acoustical & suspended ceiling systems', 'Insulation', 'Trim, casing, & finish', 'Patching repairs & surface prep'],
    art: 'pre',
  },
  {
    title: 'Exterior Finishing',
    description: 'Weather-tight exteriors build to protect the structure and look sharp for years',
    bullets: ['Siding', 'EIFS & stucco systems', 'Air & weather barrier installation', 'Flashing, trim, & soffit', 'Sealants & joint treatment'],
    art: 'ti',
  },
  {
    title: 'Extra Slot',
    description: 'Excavation, foundations and flatwork that give every structure a true start.',
    bullets: ['Siding', 'EIFS & stucco systems', 'Air & weather barrier installation', 'Flashing, trim, & soffit', 'Sealants & joint treatment'],
    art: 'site',
  },
]

export interface Project {
  title: string
  description: string
  scope: string[]
  art: ArtName
}

// The kinds of buildings we work on, one tile each. Placeholder copy, edit freely.
export const PROJECTS: Project[] = [
  {
    title: 'Data Centers',
    description: 'Framing and finishes for white space, support rooms and offices, built to tight schedules and tighter tolerances.',
    scope: ['Secure partitions', 'Shaft walls', 'Fast-track schedules'],
    art: 'datacenter',
  },
  {
    title: 'Pharmaceutical Buildings',
    description: 'Clean, durable interiors for labs and production suites, where finish quality is part of the spec.',
    scope: ['Labs', 'Cleanroom walls', 'Ceiling systems'],
    art: 'pharma',
  },
  {
    title: 'Manufacturing Plants',
    description: 'Office build-outs, partitions and exterior framing, phased around a plant that stays in production.',
    scope: ['Plant offices', 'Partitions', 'Exterior framing'],
    art: 'plant',
  },
  {
    title: 'Distribution Centers',
    description: 'Office pods, break rooms and tall demising walls, framed and finished at warehouse scale.',
    scope: ['Office pods', 'Tall walls', 'Fire-rated assemblies'],
    art: 'warehouse',
  },
  {
    title: 'Small Scale Retail Projects',
    description: 'Storefronts and tenant fit-outs, finished clean and ready to open on schedule.',
    scope: ['Tenant fit-outs', 'Storefronts', 'Quick turnarounds'],
    art: 'shop',
  },
]

export interface SafetyPillar {
  title: string
  text: string
  icon: LucideIcon
}

export const SAFETY_PILLARS: SafetyPillar[] = [
  { title: 'Plan before work', text: 'Site-specific safety plans and hazard reviews before we mobilize.', icon: ClipboardList },
  { title: 'Brief every day', text: "Morning huddles cover the day's tasks, risks, and protections.", icon: HardHat },
  { title: 'Protect the public', text: 'Fencing, signage, and clean, orderly sites for neighbors and clients.', icon: TrafficCone },
  { title: 'Report openly', text: 'Near misses are logged and shared so every job gets safer.', icon: ChartLine },
]

export const ABOUT_STATEMENT =
  'Edgepoint was founded to bring a sharper standard to construction: clear plans, honest numbers, and craftsmanship that holds up for decades. We are a new firm with seasoned hands, and we treat every project like the one that defines us.'

export const VALUES = [
  { title: 'Precision', text: 'Measured twice, built once. Tolerances matter on every trade.' },
  { title: 'Transparency', text: 'Open books, shared schedules and straight answers.' },
  { title: 'Built forward', text: 'Modern methods and materials, chosen to last.' },
]

export const PROCESS_STEPS = [
  { title: 'Consult', text: 'We walk the site and learn your goals, budget and timeline.' },
  { title: 'Plan', text: 'Scope, schedule, estimate and permits, settled before work starts.' },
  { title: 'Build', text: 'Daily progress on site and a clear report every week.' },
  { title: 'Hand over', text: 'Final walkthrough, documentation and warranty support.' },
]
