/**
 * All site copy in one place. Edit text here without touching the layout.
 * Everything below is filler for now (sample projects, placeholder contact details).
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
  phone: '(555) 014-2290',
  email: 'hello@edgepoint.example',
  hours: 'Mon to Fri, 7 am to 5 pm',
  area: 'The greater metro region',
}

// TODO: replace with Edgepoint's real profiles
export const SOCIAL_LINKS = [
  { label: 'LinkedIn', href: 'https://www.linkedin.com/' },
  { label: 'Instagram', href: 'https://www.instagram.com/' },
]

export const HERO = {
  lines: ['Precision at', 'every edge.'],
  lede: 'Edgepoint is a general contractor for commercial and residential construction. We plan with care, build with precision and keep you informed from first survey to final walkthrough.',
}

export const TICKER_WORDS = [
  'General contracting',
  'Design-build',
  'Pre-construction',
  'Interiors and renovation',
  'Site work and concrete',
  'Construction management',
]

export interface Service {
  title: string
  description: string
  bullets: string[]
  art: ArtName
}

export const SERVICES: Service[] = [
  {
    title: 'General contracting',
    description: 'We run the whole job: trades, schedule, budget and quality, with one accountable point of contact.',
    bullets: ['Subcontractor management', 'Scheduling and cost control', 'Quality inspections', 'Closeout and warranty'],
    art: 'gc',
  },
  {
    title: 'Design-build',
    description: 'Design and construction under one contract, so decisions move faster and budgets stay honest.',
    bullets: ['Architect and engineer coordination', 'Early cost modeling', 'Permitting support', 'Single point of responsibility'],
    art: 'db',
  },
  {
    title: 'Pre-construction',
    description: 'Budgets, schedules and constructability reviews, settled before ground breaks.',
    bullets: ['Estimating and value engineering', 'Feasibility studies', 'Phasing plans', 'Procurement strategy'],
    art: 'pre',
  },
  {
    title: 'Interiors and renovation',
    description: 'Tenant improvements, remodels and fit-outs, delivered around the people who use the space.',
    bullets: ['Tenant improvements', 'Occupied-space phasing', 'Finishes and millwork', 'MEP upgrades'],
    art: 'ti',
  },
  {
    title: 'Site work and concrete',
    description: 'Excavation, foundations and flatwork that give every structure a true start.',
    bullets: ['Grading and excavation', 'Foundations and footings', 'Slabs and flatwork', 'Utility coordination'],
    art: 'site',
  },
]

export type ProjectStatus = 'completed' | 'in-progress' | 'pre-construction'

export interface Project {
  title: string
  description: string
  status: ProjectStatus
  facts: string[]
  art: ArtName
  wide?: boolean
}

// Sample projects to set the layout. Replace with real work as it comes in.
export const PROJECTS: Project[] = [
  {
    title: 'Harbor Line Offices',
    description: 'Two-floor commercial interior fit-out with a new curtain-wall entry and rooftop mechanical upgrades.',
    status: 'completed',
    facts: ['Commercial', '18,000 sq ft', '2025'],
    art: 'office',
    wide: true,
  },
  {
    title: 'Ridge House',
    description: 'Custom hillside home with a cantilevered upper level.',
    status: 'in-progress',
    facts: ['Residential', '4,200 sq ft', '2026'],
    art: 'house',
  },
  {
    title: 'Northgate Retail Shell',
    description: 'Ground-up single-story retail shell for four tenants.',
    status: 'pre-construction',
    facts: ['Commercial', '12,500 sq ft', '2027'],
    art: 'retail',
  },
]

export interface SafetyPillar {
  title: string
  text: string
  icon: LucideIcon
}

export const SAFETY_PILLARS: SafetyPillar[] = [
  { title: 'Plan before work', text: 'Site-specific safety plans and hazard reviews before we mobilize.', icon: ClipboardList },
  { title: 'Brief every day', text: "Morning huddles cover the day's tasks, risks and protections.", icon: HardHat },
  { title: 'Protect the public', text: 'Fencing, signage and clean, orderly sites for neighbors and clients.', icon: TrafficCone },
  { title: 'Report openly', text: 'Near misses are logged and shared so every job gets safer.', icon: ChartLine },
]

export const ABOUT_STATEMENT =
  'Edgepoint was founded to bring a sharper standard to construction: clear plans, honest numbers and craftsmanship that holds up for decades. We are a new firm with seasoned hands, and we treat every project like the one that defines us.'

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

export const PROJECT_TYPES = ['Commercial', 'Residential', 'Renovation', 'Design-build', 'Other']
export const BUDGETS = ['Under $250k', '$250k to $1M', '$1M to $5M', 'Over $5M', 'Not sure yet']
export const TIMELINES = ['Within 3 months', '3 to 6 months', '6 to 12 months', 'Over a year']
