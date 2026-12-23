import { useEffect, useMemo, useRef, useState } from 'react'
import { Explain } from '../components/Explain'
import { Range } from '../components/Range'
import { useReducedMotion, useScroll } from '../lib/hooks'
import { FORM_RULES } from '../lib/pose'
import { rng } from '../lib/quantum'
import { cross, LEFT, LIMBS, seenElbow, TRUE_ELBOW, turn, type V3 } from '../lib/turn'

const BODY = ['#153a31', '#2a6350', '#5a9078']
const ARM = ['#a92c18', '#cf401e', '#f0835c']
const START = 38

type Dot = { p: V3; n: V3; r: number }
type Limb = { a: V3; b: V3; r: number; mark: boolean; dots: Dot[] }

/** Dots wrapped around each limb, each with the direction it faces. */
function wrap(): Limb[] {
  const next = rng(4)
  return LIMBS.map(({ a, b, r, mark }) => {
    const dots: Dot[] = []
    const d: V3 = [b[0] - a[0], b[1] - a[1], b[2] - a[2]]
    const len = Math.hypot(...d)
    const u = cross(d, Math.abs(d[1]) > len * 0.9 ? [1, 0, 0] : [0, 1, 0])
    const nu = Math.hypot(...u)
    const v = cross(d, u)
    const nv = Math.hypot(...v)
    const n = Math.round(len * r * 3000 + r * 260)
    for (let i = 0; i < n; i++) {
      // The ends run past the joint and narrow, so limbs meet as rounded shapes.
      const t = -r * 0.7 + ((i + 0.5) / n) * (len + r * 1.4)
      const over = Math.max(0, -t, t - len) / (r * 0.7)
      const ring = r * Math.sqrt(Math.max(0.05, 1 - over * over))
      const w = i * 2.39996
      const c = Math.cos(w) / nu
      const s = Math.sin(w) / nv
      const n3 = [0, 1, 2].map((k) => u[k] * c + v[k] * s) as V3
      dots.push({ p: [0, 1, 2].map((k) => a[k] + (d[k] * t) / len + n3[k] * ring) as V3, n: n3, r: 0.007 + next() * 0.007 })
    }
    return { a, b, r, mark: Boolean(mark), dots }
  })
}

export function PoseTurn() {
  const [angle, setAngle] = useState(START)
  const touched = useRef(false)
  const ref = useRef<HTMLCanvasElement>(null)
  const limbs = useMemo(wrap, [])
  const still = useReducedMotion()
  const seen = Math.round(seenElbow(angle))
  const [min, max] = FORM_RULES.pushup.Elbow
  const fits = seen >= min && seen <= max

  const draw = useRef(() => {})
  draw.current = () => {
    const el = ref.current!
    const { clientWidth: w, clientHeight: h } = el
    if (!w) return
    const dpr = Math.min(devicePixelRatio || 1, 2)
    if (el.width !== Math.round(w * dpr)) {
      el.width = Math.round(w * dpr)
      el.height = Math.round(h * dpr)
    }
    const ctx = el.getContext('2d')!
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
    ctx.clearRect(0, 0, w, h)
    const k = Math.min(w / 1.95, h / 1.08)
    const put = (p: V3): [number, number, number] => {
      const [x, y, z] = turn(p, angle)
      const near = 1 + z * 0.16
      return [w / 2 + x * k * near, h * 0.8 - y * k * near - z * k * 0.16, z]
    }
    ctx.fillStyle = 'rgb(20 38 31 / 0.2)'
    for (let gx = -5; gx <= 5; gx++)
      for (let gz = -3; gz <= 3; gz++) {
        const [x, y] = put([0.45 + gx * 0.17, 0, gz * 0.17])
        ctx.beginPath()
        ctx.arc(x, y, 2, 0, 7)
        ctx.fill()
      }
    // Far limbs first. Each is a solid shape with the dots of its near side on top.
    const list = limbs.map((l) => ({ l, a: put(l.a), b: put(l.b) })).sort((p, q) => p.a[2] + p.b[2] - q.a[2] - q.b[2])
    ctx.lineCap = 'round'
    for (const { l, a, b } of list) {
      const [deep, shade, light] = l.mark ? ARM : BODY
      ctx.strokeStyle = deep
      ctx.lineWidth = l.r * 2 * k * (1 + ((a[2] + b[2]) / 2) * 0.16)
      ctx.beginPath()
      ctx.moveTo(a[0], a[1])
      ctx.lineTo(b[0], b[1])
      ctx.stroke()
      for (const d of l.dots) {
        const facing = turn([d.n[0] + 0.45, d.n[1], d.n[2]], angle)
        if (facing[2] < 0.05) continue
        const q = put(d.p)
        ctx.fillStyle = facing[1] * 0.75 + facing[2] * 0.5 > 0.42 ? light : shade
        ctx.beginPath()
        ctx.arc(q[0], q[1], d.r * k * (0.45 + facing[2] * 0.6), 0, 7)
        ctx.fill()
      }
    }
    // The angle the camera sees, drawn on the picture.
    const [s, e, r] = [LEFT.shoulder, LEFT.elbow, LEFT.wrist].map(put)
    const a1 = Math.atan2(s[1] - e[1], s[0] - e[0])
    let sweep = Math.atan2(r[1] - e[1], r[0] - e[0]) - a1
    if (sweep > Math.PI) sweep -= Math.PI * 2
    if (sweep < -Math.PI) sweep += Math.PI * 2
    ctx.strokeStyle = '#fff'
    ctx.lineWidth = Math.max(2.5, k * 0.012)
    ctx.lineCap = 'round'
    ctx.beginPath()
    ctx.moveTo(s[0], s[1])
    ctx.lineTo(e[0], e[1])
    ctx.lineTo(r[0], r[1])
    ctx.stroke()
    ctx.beginPath()
    ctx.arc(e[0], e[1], k * 0.09, a1, a1 + sweep, sweep < 0)
    ctx.stroke()
  }

  useEffect(() => {
    const ro = new ResizeObserver(() => draw.current())
    ro.observe(ref.current!)
    return () => ro.disconnect()
  }, [])
  useEffect(() => draw.current(), [angle])

  // Until someone takes over, scrolling walks around the body.
  useScroll(ref, (box) => {
    if (touched.current || still) return
    const t = Math.max(0, Math.min(1, (innerHeight - box.top) / (innerHeight * 0.9)))
    setAngle(Math.round(-62 + (START + 62) * t))
  })
  const take = (n: number) => {
    touched.current = true
    setAngle(Math.max(-90, Math.min(90, Math.round(n))))
  }
  const grab = useRef({ x: 0, from: 0 })

  return (
    <Explain
      ask="Why isn’t one flat photo enough?"
      figure={
        <canvas
          ref={ref} className="turn" role="img" aria-label={`A person in a push-up, seen from ${angle} degrees. The elbow looks like ${seen} degrees.`}
          onPointerDown={(e) => {
            e.currentTarget.setPointerCapture(e.pointerId)
            grab.current = { x: e.clientX, from: angle }
          }}
          onPointerMove={(e) => {
            if (e.currentTarget.hasPointerCapture(e.pointerId)) take(grab.current.from - (e.clientX - grab.current.x) * 0.4)
          }}
        />
      }
    >
      <p>The arm never moves, only the camera does. Turn the body and watch the elbow angle a flat picture would give.</p>
      <Range label="Turn the body" value={angle} onChange={take} min={-90} max={90} unit="°" />
      <dl className="facts">
        <div><dt>True elbow angle</dt><dd>{TRUE_ELBOW}°</dd></div>
        <div data-good={fits}><dt>Seen by the camera</dt><dd>{seen}°</dd></div>
      </dl>
      <p role="status" className="fine">
        {fits ? 'From here a flat reading would still pass the elbow rule.' : `From here a flat reading would fail the elbow rule, which allows ${min}° to ${max}°.`}
      </p>
      <p className="fine">The project also uses the depth MediaPipe gives each point. That depth is an estimate, so camera position still matters.</p>
    </Explain>
  )
}
