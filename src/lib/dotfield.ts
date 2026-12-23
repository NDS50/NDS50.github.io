import { rng } from './quantum'

/** A field of packed dots in which a figure shows only by colour, like a colour-vision plate.
 *  `noise` gives that share of dots a random class, so at 1 the figure is gone. */
export type Classify = (x: number, y: number) => number
export type Palette = string[][] // palette[class] = shades; class 0 is the ground

export type Dot = {
  x: number; y: number; r: number
  shade: number // 0..1, picks a shade inside a class
  keep: number // noise level above which this dot turns random
  stray: number // class it takes when it does
  cur: number; next: number // colour indices
  s: number // scale, dips to zero while the dot changes colour
  z: number // depth, -1 to 1. Tilting the field slides near and far dots apart
}

const SHRINK = 1 / 90
const GROW = 1 / 170

/** Packs dots from large to small. With `edges`, dots do not straddle the figure's outline. */
export function pack(w: number, h: number, rMin: number, rMax: number, seed: number, classes: number, classify: Classify, edges = false): Dot[] {
  const next = rng(seed)
  const cell = rMax * 2
  const cols = Math.ceil(w / cell) + 3
  const grid = new Map<number, Dot[]>()
  const key = (x: number, y: number) => (Math.floor(y / cell) + 1) * cols + Math.floor(x / cell) + 1
  const dots: Dot[] = []
  const tiers = 6
  for (let t = 0; t < tiers; t++) {
    const r = rMax + ((rMin - rMax) * t) / (tiers - 1)
    const tries = Math.round(((w * h) / (r * r)) * (0.35 + t * 0.16))
    for (let n = 0; n < tries; n++) {
      const x = next() * w
      const y = next() * h
      const k = key(x, y)
      let free = true
      for (let dy = -1; dy <= 1 && free; dy++)
        for (let dx = -1; dx <= 1 && free; dx++)
          for (const d of grid.get(k + dy * cols + dx) ?? [])
            if ((d.x - x) ** 2 + (d.y - y) ** 2 < (d.r + r + 0.8) ** 2) {
              free = false
              break
            }
      if (!free) continue
      if (edges) {
        const c = classify(x, y)
        const q = r * 0.75
        if (classify(x + q, y) !== c || classify(x - q, y) !== c || classify(x, y + q) !== c || classify(x, y - q) !== c)
          continue
      }
      const stray = next() < 0.6 ? 0 : 1 + Math.floor(next() * (classes - 1))
      const dot: Dot = { x, y, r: r * (0.9 + next() * 0.1), shade: next(), keep: next(), stray, cur: 0, next: 0, s: 1, z: 0 }
      dots.push(dot)
      const bucket = grid.get(k)
      if (bucket) bucket.push(dot)
      else grid.set(k, [dot])
    }
  }
  // A second generator, so adding depth leaves the packing as it was.
  const deep = rng(seed + 1)
  for (const d of dots) d.z = deep() * 2 - 1
  return dots
}

export class DotField {
  protected ctx: CanvasRenderingContext2D
  protected dots: Dot[] = []
  protected colours: string[]
  protected offsets: number[] = []
  private raf = 0
  private last = 0
  protected w = 0
  protected h = 0
  protected classify: Classify = () => 0
  protected noise = 0
  protected lens: { x: number; y: number; r: number } | null = null
  protected tilt = [0, 0]
  private aim = [0, 0]
  private ramp: { from: number; to: number; start: number; ms: number } | null = null

  constructor(protected canvas: HTMLCanvasElement, protected palette: Palette, protected still: boolean) {
    this.ctx = canvas.getContext('2d')!
    this.colours = palette.flat()
    palette.reduce((n, p) => (this.offsets.push(n), n + p.length), 0)
  }

  layout(w: number, h: number, rMin: number, rMax: number, seed: number, classify: Classify, edges = false) {
    this.size(w, h)
    this.classify = classify
    this.dots = pack(w, h, rMin, rMax, seed, this.palette.length, classify, edges)
    this.settle()
  }

  protected size(w: number, h: number) {
    const dpr = Math.min(window.devicePixelRatio || 1, 2)
    this.w = w
    this.h = h
    this.canvas.width = Math.round(w * dpr)
    this.canvas.height = Math.round(h * dpr)
    this.ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
  }

  /** Shows every dot in its final colour at once. */
  protected settle() {
    this.retarget()
    for (const d of this.dots) d.cur = d.next
    this.draw()
  }

  setClassify(fn: Classify) {
    this.classify = fn
    this.retarget()
    this.wake()
  }

  /** A new figure and noise level together. */
  show(fn: Classify, noise: number) {
    this.ramp = null
    this.noise = noise
    this.setClassify(fn)
  }

  setNoise(n: number) {
    this.ramp = null
    this.noise = n
    this.retarget()
    this.wake()
  }

  /** Moves the noise level over `ms`, so dots change a few at a time. */
  rampNoise(to: number, ms: number) {
    if (this.still) return this.setNoise(to)
    this.ramp = { from: this.noise, to, start: performance.now(), ms }
    this.wake()
  }

  /** Dots inside the lens show their true class whatever the noise. */
  setLens(lens: { x: number; y: number; r: number } | null) {
    this.lens = lens
    this.retarget()
    this.wake()
  }

  /** Views the field from the side, in pixels of shift for the nearest dots. */
  setTilt(x: number, y: number) {
    if (this.still || (x === this.aim[0] && y === this.aim[1])) return
    this.aim = [x, y]
    this.wake()
  }

  destroy() {
    cancelAnimationFrame(this.raf)
    this.raf = 0
    this.dots = []
  }

  protected retarget() {
    const { noise, lens } = this
    for (const d of this.dots) {
      const clear = lens !== null && (d.x - lens.x) ** 2 + (d.y - lens.y) ** 2 < lens.r ** 2
      const c = d.keep < noise && !clear ? d.stray : this.classify(d.x, d.y)
      d.next = this.offsets[c] + Math.floor(d.shade * this.palette[c].length)
    }
  }

  protected wake() {
    if (this.still) {
      for (const d of this.dots) d.cur = d.next
      this.draw()
    } else if (!this.raf) {
      this.last = performance.now()
      this.raf = requestAnimationFrame(this.tick)
    }
  }

  private tick = (now: number) => {
    const dt = Math.min(now - this.last, 48)
    this.last = now
    if (this.ramp) {
      const t = Math.min(1, Math.max(0, (now - this.ramp.start) / this.ramp.ms))
      this.noise = this.ramp.from + (this.ramp.to - this.ramp.from) * (1 - (1 - t) ** 3)
      if (t === 1) this.ramp = null
      this.retarget()
    }
    let busy = this.ramp !== null
    for (const d of this.dots) {
      if (d.cur !== d.next) {
        d.s -= dt * SHRINK
        if (d.s <= 0.05) {
          d.s = 0.05
          d.cur = d.next
        }
        busy = true
      } else if (d.s < 1) {
        d.s = Math.min(1, d.s + dt * GROW)
        busy = true
      }
    }
    for (const i of [0, 1]) {
      const gap = this.aim[i] - this.tilt[i]
      if (Math.abs(gap) < 0.05) this.tilt[i] = this.aim[i]
      else {
        this.tilt[i] += gap * (1 - Math.exp(-dt / 110))
        busy = true
      }
    }
    this.draw()
    this.raf = busy ? requestAnimationFrame(this.tick) : 0
  }

  protected draw() {
    const { ctx, tilt: [tx, ty] } = this
    ctx.clearRect(0, 0, this.w, this.h)
    const paths = this.colours.map(() => new Path2D())
    for (const d of this.dots) {
      const p = paths[d.cur]
      const r = d.r * d.s
      const x = d.x + d.z * tx
      const y = d.y + d.z * ty
      p.moveTo(x + r, y)
      p.arc(x, y, r, 0, Math.PI * 2)
    }
    paths.forEach((p, i) => {
      ctx.fillStyle = this.colours[i]
      ctx.fill(p)
    })
  }
}

/** Turns a drawing into a classifier. Draw class 1 in red, 2 in green, 3 in blue. */
export function classifyFrom(w: number, h: number, draw: (ctx: CanvasRenderingContext2D) => void): Classify {
  const c = document.createElement('canvas')
  c.width = Math.ceil(w)
  c.height = Math.ceil(h)
  const ctx = c.getContext('2d', { willReadFrequently: true })!
  draw(ctx)
  const px = ctx.getImageData(0, 0, c.width, c.height).data
  return (x, y) => {
    const xi = Math.floor(x)
    const yi = Math.floor(y)
    if (xi < 0 || yi < 0 || xi >= c.width || yi >= c.height) return 0
    const i = (yi * c.width + xi) * 4
    if (px[i + 3] < 128) return 0
    return px[i] > 127 ? 1 : px[i + 1] > 127 ? 2 : 3
  }
}
