import { Seam } from './components/Seam'
import { About, Contact } from './sections/Close'
import { Dna } from './sections/Dna'
import { FitPose } from './sections/FitPose'
import { Hero } from './sections/Hero'
import { Index } from './sections/Index'
import { Mosip } from './sections/Mosip'
import { Plant } from './sections/Plant'
import { Quantum } from './sections/Quantum'
import { Stock } from './sections/Stock'

export function App() {
  return (
    <>
      <a className="skip" href="#main">Skip to content</a>
      <header className="top">
        <div className="wrap">
          <a href="#main" className="me">Naushad<span> Siddiqui</span></a>
          <nav aria-label="Main">
            <a href="#projects">Projects</a>
            <a href="#about">About</a>
            <a href="#contact">Contact</a>
          </nav>
        </div>
      </header>
      <main id="main" tabIndex={-1}>
        <Hero />
        <Index />
        <Seam to="#f4bd45" seed={1} />
        <FitPose />
        <div className="t-mustard"><Seam to="#cfe0e4" seed={2} /></div>
        <Mosip />
        <div className="t-mist"><Seam to="#123b33" seed={3} /></div>
        <Dna />
        <div className="t-pine"><Seam to="#f28a6b" seed={4} /></div>
        <Quantum />
        <div className="t-coral"><Seam to="#b9cf82" seed={5} /></div>
        <Plant />
        <div className="t-moss"><Seam to="#cdc3ee" seed={8} /></div>
        <Stock />
        <div className="t-lilac"><Seam to="#f1f4ea" seed={6} /></div>
        <About />
      </main>
      <Seam to="#123b33" seed={7} />
      <Contact />
    </>
  )
}
