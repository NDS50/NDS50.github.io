import { useEffect, useRef } from 'react'
import { useReducedMotion } from '../lib/hooks'
import { isSplit, type Pair } from '../lib/quantum'
import { clamp01, ease, lerp, seg } from '../lib/story'

const INK = '#14261f'
const BROKEN = '#7d1808'
const GROUND = '#f28a6b'

type Cord = { swing: number; at: number; split: number; goal: number }

/** Entangled pairs as strings between two qubits. A pair that disagrees has snapped. Strings can be plucked. */
export function Strings({ pairs, tied, measured, noise }: { pairs: Pair[]; tied: number; measured: number; noise: number }) {
  const ref = useRef<HTMLCanvasElement>(null)
  const still = useReducedMotion()
  const cords = useRef<Cord[]>([])
  const wake = useRef(() => {})
  const now = useRef({ pairs, tied, measured })
  now.current = { pairs, tied, measured }

  if (cords.current.length !== pairs.length) cords.current = pairs.map(() => ({ swing: 0, at: 0, split: 0, goal: 0 }))
  pairs.forEach((p, i) => {
    const c = cords.current[i]
    const goal = measured > 0.99 && isSplit(p, noise) ? 1 : 0
    if (goal !== c.goal) c.swing = goal ? 9 : 6
    c.goal = goal
  })

  useEffect(() => {
    const el = ref.current!
    const ctx = el.getContext('2d')!
    let raf = 0
    let last = 0
    const draw = () => {
      const { clientWidth: w, clientHeight: h } = el
      const { pairs: list, tied: grown, measured: read } = now.current
      const n = list.length
      const gap = h / n
      const r = Math.min(8, gap * 0.36)
      const [x0, x1] = [w * 0.05 + r, w * 0.95 - r]
      ctx.clearRect(0, 0, w, h)
      ctx.lineCap = 'round'
      list.forEach((p, i) => {
        const c = cords.current[i]
        const y = (i + 0.5) * gap
        const order = i / n
        const reach = ease(seg(grown * 1.5, order * 0.5, order * 0.5 + 1))
        const s = ease(c.split)
        ctx.strokeStyle = ctx.fillStyle = c.goal ? BROKEN : INK
        ctx.lineWidth = Math.max(1.6, Math.min(3, gap * 0.17))
        ctx.beginPath()
        if (s < 0.02) {
          const end = lerp(x0, x1, reach)
          ctx.moveTo(x0, y)
          ctx.quadraticCurveTo((x0 + end) / 2, y + c.swing * 2 * Math.cos(c.at), end, y)
        } else {
          // Each half hangs from its own qubit and curls at the loose end.
          const long = (x1 - x0) * lerp(0.5, 0.2 + p.luck * 0.9, s)
          const drop = gap * (1.6 + (i % 4) * 0.7) * s + c.swing * Math.cos(c.at) * 0.6
          for (const [from, dir] of [[x0, 1], [x1, -1]]) {
            ctx.moveTo(from, y)
            ctx.bezierCurveTo(from + dir * long * 0.55, y, from + dir * long * (1 + s * 0.12), y + drop * 0.25, from + dir * long * (1 - s * 0.06), y + drop)
          }
        }
        if (reach > 0) ctx.stroke()
        const seen = seg(read * 1.3, order, order + 0.3)
        for (const [x, bit, on] of [[x0, p.bit, 1], [x1, c.goal ? 1 - p.bit : p.bit, reach]] as const) {
          if (on < 0.98) continue
          ctx.beginPath()
          ctx.arc(x, y, r * lerp(0.45, 1, seen), 0, 7)
          ctx.fill()
          if (seen > 0.5 && !bit) {
            ctx.fillStyle = GROUND
            ctx.beginPath()
            ctx.arc(x, y, r * 0.58, 0, 7)
            ctx.fill()
            ctx.fillStyle = c.goal ? BROKEN : INK
          }
        }
      })
    }
    const tick = (time: number) => {
      const dt = Math.min(40, time - last)
      last = time
      let busy = false
      for (const c of cords.current) {
        const step = (dt / 260) * Math.sign(c.goal - c.split)
        c.split = c.goal > c.split ? Math.min(1, c.split + step) : Math.max(0, c.split + (c.goal < c.split ? step : 0))
        c.at += dt * 0.045
        c.swing *= Math.exp(-dt / 330)
        if (c.swing < 0.15) c.swing = 0
        if (c.swing || c.split !== c.goal) busy = true
      }
      draw()
      raf = busy ? requestAnimationFrame(tick) : 0
    }
    wake.current = () => {
      if (still) {
        for (const c of cords.current) Object.assign(c, { split: c.goal, swing: 0 })
        draw()
      } else if (!raf) {
        last = performance.now()
        raf = requestAnimationFrame(tick)
      }
    }
    const ro = new ResizeObserver(() => {
      const dpr = Math.min(devicePixelRatio || 1, 2)
      el.width = Math.round(el.clientWidth * dpr)
      el.height = Math.round(el.clientHeight * dpr)
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
      draw()
    })
    ro.observe(el)
    return () => {
      ro.disconnect()
      cancelAnimationFrame(raf)
    }
  }, [still])
  useEffect(() => wake.current(), [pairs, tied, measured, noise])

  const before = useRef(0)
  const pluck = (e: React.PointerEvent) => {
    const b = ref.current!.getBoundingClientRect()
    const y = ((e.clientY - b.top) / b.height) * pairs.length
    const [from, to] = [Math.min(y, before.current), Math.max(y, before.current)]
    before.current = y
    if (to - from > pairs.length / 3) return
    cords.current.forEach((c, i) => {
      if (i + 0.5 >= from - 0.1 && i + 0.5 <= to + 0.1) Object.assign(c, { swing: 11 * clamp01(tied), at: 0 })
    })
    wake.current()
  }
  return <canvas ref={ref} className="strings" aria-hidden="true" onPointerMove={pluck} onPointerDown={pluck} />
}
