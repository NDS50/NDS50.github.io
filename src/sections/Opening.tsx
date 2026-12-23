import { useEffect, useRef, useState } from 'react'
import { Range } from '../components/Range'
import { classifyFrom } from '../lib/dotfield'
import { Flight } from '../lib/flight'
import { useReducedMotion, useScroll } from '../lib/hooks'
import { PLATE } from '../lib/palette'
import { ITEMS } from '../lib/pictograms'
import { seg } from '../lib/story'
import { drawWords } from '../lib/words'

const drawName = drawWords(['NAUSHAD'], ['NAU', 'SHAD'])

/** The name in dots. As the page scrolls, the same dots leave it and land as the six projects. */
export function Opening() {
  const [noise, setNoise] = useState(10)
  const box = useRef<HTMLDivElement>(null)
  const canvas = useRef<HTMLCanvasElement>(null)
  const plate = useRef<HTMLDivElement>(null)
  const list = useRef<HTMLUListElement>(null)
  const flight = useRef<Flight | null>(null)
  const latest = useRef(noise)
  latest.current = noise
  const still = useReducedMotion()

  const discs = () => [...list.current!.querySelectorAll<HTMLElement>('.disc')]
  const travel = () => {
    const vh = innerHeight
    flight.current?.travel(discs().map((d, i) => {
      const b = d.getBoundingClientRect()
      // Nothing leaves the name before the first scroll, however tall the window is.
      const start = Math.min(vh * 1.02, b.top + scrollY) - (i % 3) * 14
      return seg(start - b.top, 0, vh * 0.5)
    }))
  }

  useEffect(() => {
    const f = new Flight(canvas.current!, PLATE, still)
    flight.current = f
    let size = ''
    let alive = true
    let first = true
    const lay = () => {
      const o = box.current!.getBoundingClientRect()
      const within = (el: Element) => {
        const b = el.getBoundingClientRect()
        return { x: b.left - o.left, y: b.top - o.top, w: b.width, h: b.height }
      }
      const p = within(plate.current!)
      const at = discs().map(within)
      const now = [o.width, o.height, p.h, at[0].w].map(Math.round).join()
      if (!p.w || now === size) return
      size = now
      f.setNoise(first && !still ? 1 : latest.current / 100)
      f.build(
        [o.width, o.height], p, p.w < 720 ? [1.9, 5.2] : [2.6, Math.min(11, p.w / 130)], 11,
        classifyFrom(p.w, p.h, (c) => drawName(c, p.w, p.h)),
        ITEMS.map((item, i) => ({ box: at[i], is: classifyFrom(at[i].w, at[i].w, (c) => item.draw(c, at[i].w, at[i].w)) })),
      )
      if (first) f.rampNoise(latest.current / 100, 1600)
      first = false
      travel()
    }
    const ro = new ResizeObserver(lay)
    document.fonts.load("800 100px 'Atkinson Hyperlegible Next Variable'", 'NAUSHAD').finally(() => {
      if (alive) ro.observe(box.current!)
    })
    return () => {
      alive = false
      ro.disconnect()
      f.destroy()
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [still])

  useScroll(box, travel)

  const mounted = useRef(false)
  useEffect(() => {
    if (mounted.current) flight.current?.rampNoise(noise / 100, 350)
    mounted.current = true
  }, [noise])

  const aim = (e: React.PointerEvent<HTMLElement>) => {
    const b = e.currentTarget.getBoundingClientRect()
    const o = box.current!.getBoundingClientRect()
    if (e.pointerType === 'mouse') flight.current?.setTilt(((e.clientX - b.left) / b.width - 0.5) * 18, ((e.clientY - b.top) / b.height - 0.5) * 8)
    flight.current?.setLens({ x: e.clientX - o.left, y: e.clientY - o.top, r: Math.min(130, b.width * 0.16) })
  }
  const leave = () => {
    flight.current?.setLens(null)
    flight.current?.setTilt(0, 0)
  }

  return (
    <div className="opening" ref={box}>
      <canvas ref={canvas} className="flight" aria-hidden="true" />
      <div className="hero-plate" ref={plate} aria-hidden="true" onPointerMove={aim} onPointerLeave={leave} />
      <div className="wrap hero-text">
        <h1><span>I’m Naushad. </span>I turn noisy input into decisions you can rely on.</h1>
        <div className="hero-side">
          <Range label="Noise in the picture above" value={noise} onChange={setNoise} />
          <p>
            I’m a computer science student building machine-learning and computer-vision systems, and the
            FastAPI and React around them. Scroll to see how six of them decide, then take the controls.
          </p>
          <p className="actions">
            <a className="button" href="#projects">See the projects</a>
            <a className="link" href="https://github.com/NDS50">GitHub</a>
            <a className="link" href="https://www.linkedin.com/in/naushad-siddiqui-nds50">LinkedIn</a>
          </p>
        </div>
      </div>
      <section id="projects" className="index" aria-labelledby="projects-h" tabIndex={-1}>
        <div className="wrap">
          <h2 id="projects-h">Six projects you can test here</h2>
          <ul ref={list}>
            {ITEMS.map((item, i) => {
              const calm = (on: boolean) => () => flight.current?.setCalm(i, on)
              return (
                <li key={item.id}>
                  <a href={`#${item.id}`} onPointerEnter={calm(true)} onPointerLeave={calm(false)} onFocus={calm(true)} onBlur={calm(false)}>
                    <span className="disc" aria-hidden="true" />
                    <span className="label"><strong>{item.name}</strong> <span>{item.does}</span></span>
                  </a>
                </li>
              )
            })}
          </ul>
        </div>
      </section>
    </div>
  )
}
