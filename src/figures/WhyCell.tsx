import { useEffect, useState } from 'react'
import { Explain } from '../components/Explain'
import type { Alignment } from '../lib/align'

const signed = (n: number) => String(n).replace('-', '\u2212')
const plus = (n: number) => (n < 0 ? `\u2212 ${-n}` : `+ ${n}`)

type Props = {
  a: string; b: string; matrix: Alignment['matrix']
  match: number; mismatch: number; gap: number
  cell: [row: number, col: number]
  go: (cell: [number, number]) => void
}

/** The three ways to reach one cell of the matrix, and the one that wins. */
export function WhyCell({ a, b, matrix, match, mismatch, gap, cell: [i, j], go }: Props) {
  const [playing, setPlaying] = useState(false)
  const last = (b.length + 1) * (a.length + 1) - 1
  const at = i * (a.length + 1) + j
  const to = (n: number) => {
    const k = Math.max(0, Math.min(last, n))
    go([Math.floor(k / (a.length + 1)), k % (a.length + 1)])
  }
  useEffect(() => {
    if (!playing) return
    if (at >= last) return setPlaying(false)
    const t = setTimeout(() => to(at + 1), 420)
    return () => clearTimeout(t)
  })

  const same = i > 0 && j > 0 && a[j - 1] === b[i - 1]
  const v = matrix[i][j]
  const ways = [
    { x: 90, y: 62, from: i && j ? matrix[i - 1][j - 1] : null, step: same ? match : mismatch, name: same ? `${a[j - 1]} meets ${b[i - 1]}, a match` : `${a[j - 1]} meets ${b[i - 1]}, a mismatch` },
    { x: 300, y: 62, from: i ? matrix[i - 1][j] : null, step: gap, name: `Skip ${b[i - 1]}, a gap` },
    { x: 90, y: 212, from: j ? matrix[i][j - 1] : null, step: gap, name: `Skip ${a[j - 1]}, a gap` },
  ]
  const won = ways.map((w) => w.from !== null && w.from + w.step === v)

  return (
    <Explain
      ask="Why is that number there?"
      figure={
        <svg className="whycell" viewBox="0 0 390 274" role="img"
          aria-label={i || j ? `The value ${signed(v)} is the best of ${ways.filter((w) => w.from !== null).map((w) => `${w.name}: ${signed(w.from! + w.step)}`).join('; ')}.` : 'The first cell is always 0.'}>
          {ways.map((w, k) => w.from !== null && (
            <g key={k} className={won[k] ? 'won' : 'lost'}>
              <path d={`M${w.x} ${w.y}L300 212`} />
              <circle cx={w.x} cy={w.y} r="34" /><text x={w.x} y={w.y}>{signed(w.from)}</text>
              <text x={(w.x + 300) / 2 + [24, 34, 0][k]} y={(w.y + 212) / 2 - [18, 0, 18][k]} className="step">{plus(w.step)}</text>
            </g>
          ))}
          <circle cx="300" cy="212" r="46" className="here" /><text x="300" y="212" className="value">{signed(v)}</text>
        </svg>
      }
    >
      <p>Tap any dot in the matrix above, or step through in the order it is filled.</p>
      {i || j ? (
        <ul className="ways">
          {ways.map((w, k) => w.from !== null && (
            <li key={k} data-won={won[k]}><span>{w.name}</span> <b>{signed(w.from)} {plus(w.step)} = {signed(w.from + w.step)}</b></li>
          ))}
        </ul>
      ) : <p className="ways">Nothing is lined up yet, so the first score is 0.</p>}
      <p className="fine">The highest one is kept. Ties count as equal here, and the walk back prefers pairing letters over a gap.</p>
      <div className="actions tight">
        <button type="button" className="button" onClick={() => { if (at >= last) to(0); setPlaying(!playing) }}>{playing ? 'Pause' : 'Play the fill'}</button>
        <button type="button" className="button quiet" onClick={() => { setPlaying(false); to(at - 1) }} disabled={at === 0}>Back</button>
        <button type="button" className="button quiet" onClick={() => { setPlaying(false); to(at + 1) }} disabled={at === last}>Next</button>
      </div>
    </Explain>
  )
}
