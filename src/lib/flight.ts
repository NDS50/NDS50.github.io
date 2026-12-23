import { DotField, pack, type Classify, type Dot } from './dotfield'
import { ease, seg } from './story'

type Box = { x: number; y: number; w: number; h: number }
type Flyer = Dot & {
  /** Where the dot lands. Dots with no disc stay on the plate. */
  disc: number
  tx: number; ty: number; tr: number; tc: number
  wait: number
  bend: number
  /** Has no place of its own on the plate, so it only shows once it is moving. */
  extra: boolean
  gone: number
}

/** One set of dots with two arrangements: a wide plate at the top, and a row of round plates below it. */
export class Flight extends DotField {
  private go: number[] = []
  private calm: number[] = []

  build(size: [number, number], plate: Box, dot: [number, number], seed: number, name: Classify, discs: { box: Box; is: Classify }[]) {
    this.size(...size)
    this.go = discs.map(() => 0)
    this.calm = discs.map(() => 0.07)
    this.classify = (x, y) => name(x - plate.x, y - plate.y)
    const home: Flyer[] = pack(plate.w, plate.h, ...dot, seed, 2, name, true).map((d) => ({
      ...d, x: d.x + plate.x, y: d.y + plate.y, disc: -1, tx: 0, ty: 0, tr: 0, tc: 0, wait: 0, bend: 0, extra: false, gone: 0,
    }))
    // Reds land as reds and greens as greens, taken in order from left to right.
    const pools = [0, 1].map((c) => home.filter((d) => this.classify(d.x, d.y) === c).sort((a, b) => a.x - b.x))
    const taken = new Set<Flyer>()
    const extra: Flyer[] = []
    discs.forEach(({ box, is }, i) => {
      const spots = pack(box.w, box.w, box.w / 118, box.w / 42, seed + 9 + i, 2, is, true)
        .filter((d) => Math.hypot(d.x - box.w / 2, d.y - box.w / 2) < box.w / 2 - d.r)
      const seen = [0, 0]
      const count = [0, 1].map((c) => spots.filter((d) => is(d.x, d.y) === c).length)
      for (const s of spots) {
        const c = is(s.x, s.y)
        const pool = pools[c]
        const at = Math.floor(((i + (seen[c]++ + 0.5) / count[c]) / discs.length) * pool.length)
        const source = pool[Math.min(pool.length - 1, at)]
        const land = {
          disc: i, tx: box.x + s.x, ty: box.y + s.y, tr: s.r, tc: c,
          wait: s.keep * 0.45, bend: (s.shade - 0.5) * box.w * 0.9,
        }
        if (taken.has(source)) extra.push({ ...source, ...land, extra: true })
        else {
          taken.add(source)
          Object.assign(source, land)
        }
      }
    })
    this.dots = [...home, ...extra]
    this.settle()
  }

  /** How far each disc has filled. */
  travel(go: number[]) {
    if (go.every((g, i) => Math.abs(g - this.go[i]) < 0.002)) return
    this.go = go
    this.retarget()
    this.wake()
  }

  /** Clears one disc of stray dots while it is pointed at. */
  setCalm(i: number, on: boolean) {
    this.calm[i] = on ? 0 : 0.07
    this.retarget()
    this.wake()
  }

  protected retarget() {
    const { noise, lens } = this
    for (const d of this.dots as Flyer[]) {
      d.gone = d.disc < 0 ? 0 : ease(seg(this.go[d.disc], d.wait, d.wait + 0.55))
      const landed = d.gone > 0.5
      const clear = !landed && lens !== null && (d.x - lens.x) ** 2 + (d.y - lens.y) ** 2 < lens.r ** 2
      const c = landed
        ? d.keep < this.calm[d.disc] ? 1 - d.tc : d.tc
        : d.keep < noise && !clear ? d.stray : this.classify(d.x, d.y)
      d.next = this.offsets[c] + Math.floor(d.shade * this.palette[c].length)
    }
  }

  protected draw() {
    const { ctx, tilt: [tx, ty] } = this
    ctx.clearRect(0, 0, this.w, this.h)
    const paths = this.colours.map(() => new Path2D())
    const put = (c: number, x: number, y: number, r: number) => {
      paths[c].moveTo(x + r, y)
      paths[c].arc(x, y, r, 0, Math.PI * 2)
    }
    for (const d of this.dots as Flyer[]) {
      if (this.still) {
        // Without motion both arrangements are simply there.
        if (!d.extra) put(d.cur, d.x, d.y, d.r)
        if (d.disc >= 0) put(this.offsets[d.tc] + Math.floor(d.shade * this.palette[d.tc].length), d.tx, d.ty, d.tr)
        continue
      }
      const g = d.gone
      if (d.extra && !g) continue
      const mid = Math.sin(g * Math.PI)
      const r = (d.r + (d.tr - d.r) * g) * (1 - mid * 0.35) * d.s
      put(d.cur, d.x + (d.tx - d.x) * g + mid * d.bend + d.z * tx * (1 - g), d.y + (d.ty - d.y) * g + d.z * ty * (1 - g), r)
    }
    paths.forEach((p, i) => {
      ctx.fillStyle = this.colours[i]
      ctx.fill(p)
    })
  }
}
