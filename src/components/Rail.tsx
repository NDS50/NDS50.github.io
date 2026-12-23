import { useEffect, useRef, useState } from 'react'
import { useSolved } from '../lib/goals'
import { ITEMS } from '../lib/pictograms'
import { clamp01 } from '../lib/story'

/** Six dots that say which project you are in and how far through it, and jump to any other. */
export function Rail() {
  const solved = useSolved()
  const [now, setNow] = useState(-1)
  const fill = useRef<HTMLElement>(null)
  useEffect(() => {
    const parts = ITEMS.map((i) => document.getElementById(i.id)!)
    let raf = 0
    const run = () => {
      raf = 0
      const line = innerHeight * 0.5
      const boxes = parts.map((p) => p.getBoundingClientRect())
      const at = boxes.findIndex((b) => b.top <= line && b.bottom > line)
      setNow(at)
      if (at >= 0 && fill.current) fill.current.style.setProperty('--k', String(clamp01((line - boxes[at].top) / boxes[at].height)))
    }
    const ask = () => {
      raf ||= requestAnimationFrame(run)
    }
    window.addEventListener('scroll', ask, { passive: true })
    window.addEventListener('resize', ask)
    ask()
    return () => {
      window.removeEventListener('scroll', ask)
      window.removeEventListener('resize', ask)
      cancelAnimationFrame(raf)
    }
  }, [])
  return (
    <nav className="rail" aria-label="Projects" ref={fill} data-shown={now >= 0} inert={now < 0}>
      {ITEMS.map((item, i) => (
        <a key={item.id} href={`#${item.id}`} aria-label={solved.includes(item.id) ? `${item.name}, solved` : item.name} data-solved={solved.includes(item.id)} aria-current={i === now ? 'location' : undefined}>
          <i /><span aria-hidden="true">{item.name}</span>
        </a>
      ))}
    </nav>
  )
}
