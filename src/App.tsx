import { MotionConfig } from 'motion/react'
import { Footer } from '@/components/footer'
import { Hero } from '@/components/hero/hero'
import { Nav, ScrollProgress } from '@/components/nav'
import { About } from '@/components/sections/about'
import { Contact } from '@/components/sections/contact'
import { Projects } from '@/components/sections/projects'
import { Safety } from '@/components/sections/safety'
import { Services } from '@/components/sections/services'
import { Ticker } from '@/components/sections/ticker'

export default function App() {
  return (
    // "user" turns off movement for visitors who ask their device for less motion
    <MotionConfig reducedMotion="user">
      <ScrollProgress />
      <Nav />
      <main>
        <Hero />
        <Ticker />
        <Services />
        <Projects />
        <Safety />
        <About />
        <Contact />
      </main>
      <Footer />
    </MotionConfig>
  )
}
