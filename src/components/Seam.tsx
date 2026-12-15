import { useEffect, useRef } from 'react'
import { rng } from '../lib/quantum'

/** The edge between two sections: dots of the next colour gather until they cover this one. */
export function Seam({ to, seed }: { to: string; seed: number }) {
  const ref = useRef<HTMLCanvasElement>(null)
  useEffect(() => {
    const canvas = ref.current!
    let width = 0
    const ro = new ResizeObserver(() => {
      const { clientWidth: w, clientHeight: h } = canvas
      if (!w || w === width) return
      width = w
      const dpr = Math.min(devicePixelRatio || 1, 2)
      canvas.width = w * dpr
      canvas.height = h * dpr
      const ctx = canvas.getContext('2d')!
      ctx.scale(dpr, dpr)
      ctx.fillStyle = to
      const next = rng(seed)
      const step = 13
      for (let y = step / 2; y < h + step; y += step)
        for (let x = 0; x < w + step; x += step) {
          const depth = y / h
          if (next() > depth * 1.25) continue
          ctx.beginPath()
          ctx.arc(x + (next() - 0.5) * 9, y + (next() - 0.5) * 9, 2 + depth * 9 * (0.6 + next() * 0.4), 0, 7)
          ctx.fill()
        }
    })
    ro.observe(canvas)
    return () => ro.disconnect()
  }, [to, seed])
  return <canvas ref={ref} className="seam" aria-hidden="true" />
}
