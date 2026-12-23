import { useEffect, useRef } from 'react'
import { useReducedMotion, useScroll } from '../lib/hooks'
import { rng } from '../lib/quantum'

type Dot = { x: number; y: number; r: number; at: number }

/** The edge between two sections: dots of the next colour gather, as you scroll, until they cover this one. */
export function Seam({ to, seed }: { to: string; seed: number }) {
  const ref = useRef<HTMLCanvasElement>(null)
  const state = useRef<{ dots: Dot[]; w: number; h: number; grown: number }>({ dots: [], w: 0, h: 0, grown: -1 })
  const still = useReducedMotion()

  const paint = (grown: number) => {
    const s = state.current
    if (!s.w || Math.abs(grown - s.grown) < 0.01) return
    s.grown = grown
    const ctx = ref.current!.getContext('2d')!
    ctx.clearRect(0, 0, s.w, s.h)
    ctx.fillStyle = to
    ctx.beginPath()
    for (const d of s.dots) {
      const k = Math.max(0, Math.min(1, (grown * 1.5 - d.at) * 2.6))
      if (!k) continue
      ctx.moveTo(d.x + d.r * k, d.y)
      ctx.arc(d.x, d.y, d.r * k, 0, 7)
    }
    ctx.fill()
  }
  const measure = (box: DOMRect) => paint(still ? 1 : Math.max(0, Math.min(1, (innerHeight * 1.02 - box.top) / (innerHeight * 0.62))))

  useEffect(() => {
    const canvas = ref.current!
    const ro = new ResizeObserver(() => {
      const { clientWidth: w, clientHeight: h } = canvas
      if (!w || w === state.current.w) return
      const dpr = Math.min(devicePixelRatio || 1, 2)
      canvas.width = w * dpr
      canvas.height = h * dpr
      canvas.getContext('2d')!.scale(dpr, dpr)
      const next = rng(seed)
      const step = 13
      const dots: Dot[] = []
      for (let y = step / 2; y < h + step; y += step)
        for (let x = 0; x < w + step; x += step) {
          const depth = y / h
          if (next() > depth * 1.25) continue
          // The bottom rows are always whole, so no gap opens above the next section.
          const at = depth > 0.82 ? -1 : (1 - depth) * 0.75 + next() * 0.3
          dots.push({ x: x + (next() - 0.5) * 9, y: y + (next() - 0.5) * 9, r: 2 + depth * 9 * (0.6 + next() * 0.4), at })
        }
      state.current = { dots, w, h, grown: -1 }
      measure(canvas.getBoundingClientRect())
    })
    ro.observe(canvas)
    return () => ro.disconnect()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [to, seed, still])

  useScroll(ref, measure)
  return <canvas ref={ref} className="seam" aria-hidden="true" />
}
