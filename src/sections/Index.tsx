import { useState } from 'react'
import { Plate } from '../components/Plate'
import { useSeen } from '../lib/hooks'
import { PLATE } from '../lib/palette'

type Draw = (ctx: CanvasRenderingContext2D, w: number, h: number) => void

/** Pictograms are drawn on a 100-unit square. */
const on100 = (fn: (c: CanvasRenderingContext2D) => void): Draw => (ctx, w) => {
  ctx.scale(w / 100, w / 100)
  ctx.fillStyle = ctx.strokeStyle = '#f00'
  ctx.lineCap = ctx.lineJoin = 'round'
  fn(ctx)
}
const line = (c: CanvasRenderingContext2D, width: number, ...p: number[]) => {
  c.lineWidth = width
  c.beginPath()
  c.moveTo(p[0], p[1])
  for (let i = 2; i < p.length; i += 2) c.lineTo(p[i], p[i + 1])
  c.stroke()
}
const disc = (c: CanvasRenderingContext2D, x: number, y: number, r: number) => {
  c.beginPath()
  c.arc(x, y, r, 0, 7)
  c.fill()
}

const ITEMS: { id: string; name: string; does: string; draw: Draw }[] = [
  {
    id: 'fitpose', name: 'FitPoseAI', does: 'Checks exercise form from video',
    draw: on100((c) => {
      disc(c, 50, 20, 10)
      line(c, 14, 50, 41, 50, 58)
      line(c, 10, 50, 41, 24, 22)
      line(c, 10, 50, 41, 76, 22)
      line(c, 11, 50, 58, 32, 86)
      line(c, 11, 50, 58, 68, 86)
    }),
  },
  {
    id: 'mosip', name: 'MOSIP Decode', does: 'Verifies IDs without the cloud',
    draw: on100((c) => {
      c.lineWidth = 7
      c.strokeRect(13, 25, 74, 50)
      disc(c, 35, 43, 8)
      c.beginPath()
      c.ellipse(35, 66, 12, 11, 0, Math.PI, 0)
      c.fill()
      line(c, 7, 59, 43, 73, 43)
      line(c, 7, 59, 59, 73, 59)
    }),
  },
  {
    id: 'dna', name: 'DNA Sequence Aligner', does: 'Finds the best match between two strands',
    draw: on100((c) => {
      const at = (y: number) => 27 * Math.cos(((y - 12) / 76) * Math.PI * 2)
      for (const side of [1, -1]) {
        const pts: number[] = []
        for (let y = 10; y <= 90; y += 2) pts.push(50 + side * at(y), y)
        line(c, 8, ...pts)
      }
      for (const y of [13, 50, 87]) line(c, 6, 50 - at(y), y, 50 + at(y), y)
    }),
  },
  {
    id: 'quantum', name: 'Entanglement to VQE', does: 'Measures how noise breaks entanglement',
    draw: on100((c) => {
      c.lineWidth = 8
      for (const x of [34, 66]) {
        c.beginPath()
        c.arc(x, 50, 23, 0, 7)
        c.stroke()
      }
    }),
  },
  {
    id: 'plant', name: 'PlantSense', does: 'Decides when a plant needs water',
    draw: on100((c) => {
      line(c, 7, 50, 90, 50, 46)
      for (const [x, y, a] of [[28, 58, 0.55], [72, 48, -0.55], [50, 25, Math.PI / 2]]) {
        c.beginPath()
        c.ellipse(x, y, 19, 11, a, 0, 7)
        c.fill()
      }
    }),
  },
  {
    id: 'stock', name: 'Inventory Manager', does: 'Says what to reorder before it runs out',
    draw: on100((c) => {
      for (const [x, y] of [[29, 62], [71, 62], [50, 26]]) c.fillRect(x - 16, y - 15, 32, 30)
      line(c, 7, 11, 85, 89, 85)
    }),
  },
]

function IndexPlate({ item, seed }: { item: (typeof ITEMS)[number]; seed: number }) {
  const [near, setNear] = useState(false)
  const [ref, seen] = useSeen<HTMLLIElement>(0.5)
  return (
    <li ref={ref}>
      <a
        href={`#${item.id}`}
        onPointerEnter={() => setNear(true)} onPointerLeave={() => setNear(false)}
        onFocus={() => setNear(true)} onBlur={() => setNear(false)}
      >
        <Plate draw={item.draw} palette={PLATE} noise={near ? 0 : seen ? 0.07 : 0.9} dot={(w) => [w / 130, w / 44]} seed={seed} />
        <strong>{item.name}</strong>
        <span>{item.does}</span>
      </a>
    </li>
  )
}

export function Index() {
  return (
    <section id="projects" className="index" aria-labelledby="projects-h">
      <div className="wrap">
        <h2 id="projects-h">Six projects you can test here</h2>
        <ul>{ITEMS.map((item, i) => <IndexPlate key={item.id} item={item} seed={i + 21} />)}</ul>
      </div>
    </section>
  )
}
