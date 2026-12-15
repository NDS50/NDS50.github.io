import { useEffect, useRef } from 'react'
import { classifyFrom, DotField, type Palette } from '../lib/dotfield'
import { useReducedMotion } from '../lib/hooks'

type Props = {
  draw: (ctx: CanvasRenderingContext2D, w: number, h: number) => void
  palette: Palette
  noise: number
  /** Noise level at first paint. The field then settles to `noise`. */
  from?: number
  settleMs?: number
  dot: (w: number) => [min: number, max: number]
  lens?: boolean
  seed?: number
  className?: string
}

/** A still figure hidden in dots. Decorative to assistive tech: the same words are in the page. */
export function Plate({ draw, palette, noise, from, settleMs = 1600, dot, lens, seed = 1, className }: Props) {
  const ref = useRef<HTMLCanvasElement>(null)
  const field = useRef<DotField | null>(null)
  const still = useReducedMotion()
  const latest = useRef(noise)
  latest.current = noise

  useEffect(() => {
    const canvas = ref.current!
    const f = new DotField(canvas, palette, still)
    field.current = f
    let width = 0
    let alive = true
    let first = true

    const lay = () => {
      const { clientWidth: w, clientHeight: h } = canvas
      if (!w || !h || w === width) return
      width = w
      const [min, max] = dot(w)
      f.setNoise(first && from !== undefined && !still ? from : latest.current)
      f.layout(w, h, min, max, seed, classifyFrom(w, h, (c) => draw(c, w, h)), true)
      if (first && from !== undefined) f.rampNoise(latest.current, settleMs)
      first = false
    }
    const ro = new ResizeObserver(lay)
    document.fonts.load("800 100px 'Atkinson Hyperlegible Next Variable'", 'NAUSHAD').finally(() => {
      if (alive) ro.observe(canvas)
    })
    return () => {
      alive = false
      ro.disconnect()
      f.destroy()
    }
    // The drawing, palette and dot sizes are constants at every call site.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [still])

  const mounted = useRef(false)
  useEffect(() => {
    if (mounted.current) field.current?.rampNoise(noise, 350)
    mounted.current = true
  }, [noise])

  const aim = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const b = e.currentTarget.getBoundingClientRect()
    field.current?.setLens({ x: e.clientX - b.left, y: e.clientY - b.top, r: Math.min(120, b.width * 0.16) })
  }

  return (
    <canvas
      ref={ref}
      className={className}
      aria-hidden="true"
      onPointerMove={lens ? aim : undefined}
      onPointerLeave={lens ? () => field.current?.setLens(null) : undefined}
    />
  )
}
