import { useEffect, useRef } from 'react'
import { classifyFrom, DotField, type Palette } from '../lib/dotfield'
import { useReducedMotion, useScroll } from '../lib/hooks'

type Props = {
  draw: (ctx: CanvasRenderingContext2D, w: number, h: number) => void
  palette: Palette
  noise: number
  /** Noise level at first paint. The field then settles to `noise`. */
  from?: number
  settleMs?: number
  dot: (w: number) => [min: number, max: number]
  lens?: boolean
  /** Gives dots depth, so the figure comes apart as the page scrolls past it. */
  deep?: boolean
  seed?: number
  className?: string
}

/** A still figure hidden in dots. Decorative to assistive tech: the same words are in the page. */
export function Plate({ draw, palette, noise, from, settleMs = 1600, dot, lens, deep, seed = 1, className }: Props) {
  const ref = useRef<HTMLCanvasElement>(null)
  const field = useRef<DotField | null>(null)
  const still = useReducedMotion()
  const latest = useRef(noise)
  latest.current = noise
  const shown = useRef(draw)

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
      f.layout(w, h, min, max, seed, classifyFrom(w, h, (c) => shown.current(c, w, h)), true)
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
    // The palette and dot sizes are constants at every call site.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [still])

  // A new drawing recolours the dots that are already there.
  useEffect(() => {
    if (shown.current === draw) return
    shown.current = draw
    const { clientWidth: w, clientHeight: h } = ref.current!
    if (w) field.current?.setClassify(classifyFrom(w, h, (c) => draw(c, w, h)))
  }, [draw])

  const lean = useRef(0)
  useScroll(ref, (box) => {
    if (!deep) return
    const past = Math.max(0, Math.min(1, -box.top / box.height))
    field.current?.setTilt(lean.current + past * box.width * 0.16, past * box.height * 0.3)
  })

  const mounted = useRef(false)
  useEffect(() => {
    if (mounted.current) field.current?.rampNoise(noise, 350)
    mounted.current = true
  }, [noise])

  const aim = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const b = e.currentTarget.getBoundingClientRect()
    if (deep && e.pointerType === 'mouse') {
      lean.current = ((e.clientX - b.left) / b.width - 0.5) * 16
      if (b.top >= 0) field.current?.setTilt(lean.current, 0)
    }
    field.current?.setLens({ x: e.clientX - b.left, y: e.clientY - b.top, r: Math.min(120, b.width * 0.16) })
  }

  const leave = () => {
    field.current?.setLens(null)
    lean.current = 0
    if (deep && ref.current!.getBoundingClientRect().top >= 0) field.current?.setTilt(0, 0)
  }

  return (
    <canvas
      ref={ref}
      className={className}
      aria-hidden="true"
      onPointerMove={lens ? aim : undefined}
      onPointerLeave={lens ? leave : undefined}
    />
  )
}
