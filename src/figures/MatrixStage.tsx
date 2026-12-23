import type { Scene } from '../components/Story'
import type { Alignment } from '../lib/align'
import { ease, lerp, seg } from '../lib/story'

export const signed = (n: number) => String(n).replace('-', '\u2212')
const plus = (n: number) => (n < 0 ? `\u2212${-n}` : `+${n}`)
const CELL = 46

export type Way = { di: number; dj: number; from: number; step: number; won: boolean }
/** The ways into one cell of the matrix, and which of them gave its score. */
export function waysInto(a: string, b: string, m: number[][], [i, j]: [number, number], match: number, mismatch: number, gap: number): Way[] {
  const ways: Omit<Way, 'won'>[] = []
  if (i && j) ways.push({ di: 1, dj: 1, from: m[i - 1][j - 1], step: a[j - 1] === b[i - 1] ? match : mismatch })
  if (i) ways.push({ di: 1, dj: 0, from: m[i - 1][j], step: gap })
  if (j) ways.push({ di: 0, dj: 1, from: m[i][j - 1], step: gap })
  return ways.map((w) => ({ ...w, won: w.from + w.step === m[i][j] }))
}

type Props = {
  scene: Scene; a: string; b: string; r: Alignment; ways: Way[]
  cell: [number, number]; pick: (c: [number, number]) => void
}

/** The score matrix: filled corner to corner, looked at up close, walked back, and read off as an alignment. */
export function MatrixStage({ scene, a, b, r, ways, cell, pick }: Props) {
  const { hands } = scene
  const t = hands ? 9 : scene.t
  const [ci, cj] = cell
  const w = (a.length + 2) * CELL
  const h = (b.length + 2) * CELL
  const pos = (n: number) => (n + 1.5) * CELL
  const flat = r.matrix.flat()
  const low = Math.min(...flat)
  const span = Math.max(...flat) - low || 1

  const fill = seg(t, 0.2, 1) * (a.length + b.length + 1.5)
  const near = ease(Math.min(seg(t, 1.2, 1.65), 1 - seg(t, 2.35, 2.75)))
  const walk = seg(t, 2.65, 3.3)
  const spell = seg(t, 3.35, 3.95)
  const steps = r.path.length - 1
  const hot = new Set(r.path.filter((_, k) => walk > 0 && k <= walk * steps + 0.001).map(([i, j]) => `${i},${j}`))
  const z = 1 + near * (w / (CELL * 3.6) - 1)
  const fx = lerp(w / 2, pos(cj) - CELL * 0.5, near)
  const fy = lerp(h / 2, pos(ci) - CELL * 0.5, near)
  const ask = (i: number, j: number) => {
    if (!hands) scene.grab()
    pick([Math.max(0, Math.min(b.length, i)), Math.max(0, Math.min(a.length, j))])
  }
  const sums = ways.map((x) => `${signed(x.from)}\u2009${x.step < 0 ? '\u2212' : '+'}\u2009${Math.abs(x.step)}`)

  return (
    <div className="matrix-wrap">
      <svg className="matrix" viewBox={`0 0 ${w} ${h}`} role="group" style={{ aspectRatio: `${w} / ${h}`, maskImage: near ? `radial-gradient(farthest-side, #000 ${100 - near * 22}%, transparent ${120 - near * 20}%)` : undefined }}
        aria-label={`Score matrix for ${a || 'nothing'} and ${b || 'nothing'}. Best score ${r.score}.`}>
        <g transform={`translate(${w / 2} ${h / 2}) scale(${z}) translate(${-fx} ${-fy})`}>
          {[...a].map((ch, j) => <text key={j} x={pos(j + 1)} y={CELL / 2} className="letter">{ch}</text>)}
          {[...b].map((ch, i) => <text key={i} x={CELL / 2} y={pos(i + 1)} className="letter">{ch}</text>)}
          {walk > 0 && <polyline className="route" pathLength="1" strokeDasharray="1" strokeDashoffset={1 - walk} points={r.path.map(([i, j]) => `${pos(j)},${pos(i)}`).join(' ')} />}
          {r.matrix.map((row, i) => row.map((v, j) => {
            const k = seg(fill, i + j, i + j + 1.4)
            if (!k) return null
            const lift = (v - low) / span
            const isHot = hot.has(`${i},${j}`)
            const here = i === ci && j === cj
            const beside = ways.some((x) => ci - x.di === i && cj - x.dj === j)
            return (
              <g key={`${i},${j}`} className="cell" data-beside={(hands && beside) || undefined} onClick={() => ask(i, j)} opacity={here || beside ? k : k * (1 - near * 0.78)}>
                <circle cx={pos(j)} cy={pos(i)} r={(10 + lift * 11) * (0.4 + 0.6 * ease(k)) * (1 - near * 0.36)} className={isHot ? 'hot' : ''}
                  style={isHot ? undefined : { fill: `color-mix(in oklab, #1f5a4b, #d9e37f ${Math.round(lift * 100)}%)` }} />
                <text x={pos(j)} y={pos(i)} style={near ? { fontSize: 15 - near * 4 } : undefined} className={isHot ? 'hot' : lift > 0.32 ? 'dark' : ''}>{here && near > 0 && t < 2.12 ? '?' : signed(v)}</text>
              </g>
            )
          }))}
          {fill >= ci + cj + 1.4 && (
            <circle
              className="ring" cx={pos(cj)} cy={pos(ci)} r={22 * (1 - near * 0.3)} role="button" tabIndex={0}
              aria-label={`Row ${b[ci - 1] ?? 'start'}, column ${a[cj - 1] ?? 'start'}: ${signed(r.matrix[ci][cj])}. Use the arrow keys.`}
              onClick={() => ask(ci, cj)}
              onKeyDown={(e) => {
                const step = ({ ArrowLeft: [0, -1], ArrowRight: [0, 1], ArrowUp: [-1, 0], ArrowDown: [1, 0] } as Record<string, number[]>)[e.key]
                if (!step) return
                e.preventDefault()
                ask(ci + step[0], cj + step[1])
              }}
            />
          )}
          {near > 0 && ways.map((x, n) => {
            const k = seg(t, 1.6 + n * 0.14, 1.74 + n * 0.14)
            const [x0, y0, x1, y1] = [pos(cj - x.dj), pos(ci - x.di), pos(cj), pos(ci)]
            const won = x.won && t > 2.05
            // The line runs from the rim of one dot to the rim of the next.
            const len = Math.hypot(x1 - x0, y1 - y0)
            const [ux, uy] = [(x1 - x0) / len, (y1 - y0) / len]
            const r0 = (10 + ((x.from - low) / span) * 11) * 0.64 + 1.5
            const r1 = (10 + ((r.matrix[ci][cj] - low) / span) * 11) * 0.64 + 2.5
            return k > 0 && (
              <g key={n} className={won ? 'way won' : 'way'} opacity={near}>
                <path d={`M${x0 + ux * r0} ${y0 + uy * r0}L${lerp(x0 + ux * r0, x1 - ux * r1, k)} ${lerp(y0 + uy * r0, y1 - uy * r1, k)}`} />
                <text x={(x0 + x1) / 2 + (x.di && x.dj ? 7 : x.dj ? 0 : 8)} y={(y0 + y1) / 2 - (x.di && x.dj ? 5 : x.dj ? 7 : 0)}>{plus(x.step)}</text>
              </g>
            )
          })}
        </g>
      </svg>
      <div className="aligned" role={hands ? 'status' : undefined} aria-label={hands ? `Alignment: ${r.top} with ${r.side}, score ${r.score}` : undefined}>
        <div aria-hidden="true">
          {[...r.top].map((ch, i) => {
            const k = ease(seg(spell * (r.top.length + 1), r.top.length - 1 - i, r.top.length + 1 - i))
            return <span key={i} data-same={ch === r.side[i]} style={{ opacity: k, transform: `translateY(${(1 - k) * -28}px)` }}><i>{ch}</i><i>{r.side[i]}</i></span>
          })}
        </div>
        <p aria-hidden="true" style={{ opacity: seg(t, 3.85, 4) }}>
          {hands && !scene.end && sums.length ? <>Best of {sums.join(', ')} is <b>{signed(r.matrix[ci][cj])}</b></> : <>Score {signed(r.score)}</>}
        </p>
      </div>
    </div>
  )
}
