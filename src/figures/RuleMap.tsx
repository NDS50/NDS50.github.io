import { useEffect, useRef } from 'react'
import { DotField } from '../lib/dotfield'
import { useReducedMotion } from '../lib/hooks'
import { decide } from '../lib/plant'

const PALETTE = [
  ['#dce7bb', '#e6eecb', '#d3e0ac'],
  ['#24608a', '#2f6f9a', '#1c5279'],
  ['#8a9c63', '#96a870', '#7d8f57'],
]
const CLASS = { HOLD: 0, WATER: 1, SKIP: 2 }

type Props = {
  moisture: number; rain: number; threshold: number
  set: (moisture: number, rain: number) => void
  /** Earlier readings, oldest first. */
  trail: [moisture: number, rain: number][]
}

/** Every soil and rain reading at once, coloured by the decision it leads to. */
export function RuleMap({ moisture, rain, threshold, set, trail }: Props) {
  const ref = useRef<HTMLCanvasElement>(null)
  const field = useRef<DotField | null>(null)
  const still = useReducedMotion()
  const classify = (w: number) => (x: number, y: number) =>
    CLASS[decide(Math.round((x / w) * 100), Math.round(100 - (y / w) * 100), threshold).act]
  const latest = useRef(classify)
  latest.current = classify

  useEffect(() => {
    const el = ref.current!
    const f = new DotField(el, PALETTE, still)
    field.current = f
    let width = 0
    const ro = new ResizeObserver(() => {
      if (!el.clientWidth || el.clientWidth === width) return
      width = el.clientWidth
      f.layout(width, width, Math.max(1.3, width / 150), Math.max(2.8, width / 60), 15, latest.current(width), true)
    })
    ro.observe(el)
    return () => {
      ro.disconnect()
      f.destroy()
    }
  }, [still])
  useEffect(() => {
    if (ref.current) field.current?.setClassify(latest.current(ref.current.clientWidth))
  }, [threshold])

  const clamp = (n: number) => Math.max(0, Math.min(100, Math.round(n)))
  const point = (e: React.PointerEvent) => {
    const b = ref.current!.getBoundingClientRect()
    set(clamp(((e.clientX - b.left) / b.width) * 100), clamp(100 - ((e.clientY - b.top) / b.height) * 100))
  }

  const line = [...trail, [moisture, rain]].map(([m, r]) => `${m},${100 - r}`).join(' ')
  return (
    <div className="map">
      <div className="map-field">
        <canvas ref={ref} role="img" aria-label={`Map of decisions. Dry soil below ${threshold}% is watered unless rain is likely. Likely rain, above 55%, and wet soil, above 70%, are skipped. Everything else holds off.`} />
        <span className="zone-name" style={{ left: `${threshold / 2}%`, bottom: '45%' }}>Water</span>
        <span className="zone-name" style={{ left: '50%', bottom: '64%' }}>Skip</span>
        <span className="zone-name" style={{ left: `${(threshold + 70) / 2}%`, bottom: '45%' }}>Hold</span>
        <svg viewBox="0 0 100 100" aria-hidden="true">
          <polyline points={line} />
          {trail.map(([m, r], i) => <circle key={i} cx={m} cy={100 - r} r="2.2" />)}
        </svg>
        <button
          type="button" className="joint" style={{ left: `${moisture}%`, top: `${100 - rain}%` }}
          aria-label={`Soil ${moisture}%, rain ${rain}%. Use the arrow keys.`}
          onPointerDown={(e) => e.currentTarget.setPointerCapture(e.pointerId)}
          onPointerMove={(e) => { if (e.currentTarget.hasPointerCapture(e.pointerId)) point(e) }}
          onKeyDown={(e) => {
            const step = ({ ArrowLeft: [-2, 0], ArrowRight: [2, 0], ArrowUp: [0, 2], ArrowDown: [0, -2] } as Record<string, number[]>)[e.key]
            if (!step) return
            e.preventDefault()
            set(clamp(moisture + step[0]), clamp(rain + step[1]))
          }}
        />
      </div>
      <p className="axis" aria-hidden="true"><span>Dry soil</span><span>Wet</span></p>
    </div>
  )
}
