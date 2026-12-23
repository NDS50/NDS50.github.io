import { useState } from 'react'
import { Change, Examples } from '../components/Explain'
import { Project } from '../components/Project'
import { WhyCell } from '../figures/WhyCell'
import { align } from '../lib/align'
import { useSeen } from '../lib/hooks'
import { dnaChange } from '../lib/why'

const MAX = 12
const clean = (s: string) => s.toUpperCase().replace(/[^A-Z]/g, '').slice(0, MAX)
const PRESETS = [
  { label: 'Two strands', a: 'GATTACA', b: 'GCATGCA' },
  { label: 'A long gap', a: 'ACGTTTTACG', b: 'ACGACG' },
  { label: 'My name and yours', a: 'NAUSHAD', b: 'VISITOR' },
]
const CELL = 46
const signed = (n: number) => String(n).replace('-', '\u2212')

function Stepper({ label, value, set, min, max }: { label: string; value: number; set: (n: number) => void; min: number; max: number }) {
  return (
    <div className="stepper" role="group" aria-label={label}>
      <span>{label}</span>
      <button type="button" onClick={() => set(value - 1)} disabled={value <= min} aria-label={`Lower ${label.toLowerCase()}`}>
        <svg viewBox="0 0 16 16" aria-hidden="true"><path d="M3 8h10" /></svg>
      </button>
      <output>{signed(value)}</output>
      <button type="button" onClick={() => set(value + 1)} disabled={value >= max} aria-label={`Raise ${label.toLowerCase()}`}>
        <svg viewBox="0 0 16 16" aria-hidden="true"><path d="M3 8h10M8 3v10" /></svg>
      </button>
    </div>
  )
}

export function Dna() {
  const [a, setA] = useState('GATTACA')
  const [b, setB] = useState('GCATGCA')
  const [match, setMatch] = useState(1)
  const [mismatch, setMismatch] = useState(-1)
  const [gap, setGap] = useState(-2)
  const [run, setRun] = useState(0)
  // The fill plays once per run. After it, typing updates the matrix at once.
  const [played, setPlayed] = useState(-1)
  const [ref, seen] = useSeen<HTMLDivElement>(0.3)

  const [picked, setPicked] = useState<[number, number]>([4, 4])

  const r = align(a, b, match, mismatch, gap)
  const cell: [number, number] = [Math.min(picked[0], b.length), Math.min(picked[1], a.length)]
  const better = dnaChange(a, b, match, mismatch, gap)
  const flat = r.matrix.flat()
  const low = Math.min(...flat)
  const span = Math.max(...flat) - low || 1
  const onPath = new Set(r.path.map(([i, j]) => `${i},${j}`))
  const w = (a.length + 2) * CELL
  const h = (b.length + 2) * CELL
  const at = (n: number) => (n + 1.5) * CELL

  return (
    <Project
      id="dna" name="DNA Sequence Aligner" tone="t-pine" repo="DNA_Sequence_Aligner-"
      lead="Lines up two strands so the most letters agree. It scores every possible pairing, then walks back along the best route. It works on names too, so try yours."
      stack="Python, NumPy, Seaborn, Streamlit, with FASTA file upload."
      how={
        <p>
          This is the Needleman-Wunsch algorithm, written from scratch. Each dot is the best score for the
          letters so far, built from the three dots before it. Larger, brighter dots score higher. The red
          route is the alignment.
        </p>
      }
      explain={<WhyCell a={a} b={b} matrix={r.matrix} match={match} mismatch={mismatch} gap={gap} cell={cell} go={setPicked} />}
      limits={
        <p>
          It aligns two sequences at a time, end to end. Time and memory grow with the product of their
          lengths, so it suits genes and not genomes. When two routes tie, it shows one.
        </p>
      }
    >
      <div className="demo dna" ref={ref}>
        <div className="panel">
          <Examples items={PRESETS.map((p) => ({ label: p.label, load: () => { setA(p.a); setB(p.b); setRun(run + 1) } }))} />
          <label className="field">Across the top
            <input value={a} onChange={(e) => setA(clean(e.target.value))} spellCheck={false} autoComplete="off" />
          </label>
          <label className="field">Down the side
            <input value={b} onChange={(e) => setB(clean(e.target.value))} spellCheck={false} autoComplete="off" />
          </label>
          <p className="fine">Up to {MAX} letters each.</p>
          <div className="steppers">
            <Stepper label="Match" value={match} set={setMatch} min={0} max={5} />
            <Stepper label="Mismatch" value={mismatch} set={setMismatch} min={-5} max={0} />
            <Stepper label="Gap" value={gap} set={setGap} min={-5} max={0} />
          </div>
        </div>
        <div className="matrix-wrap">
          <svg key={run} className={`matrix ${!seen ? 'wait' : played === run ? '' : 'go'}`} viewBox={`0 0 ${w} ${h}`} style={{ maxWidth: w * 1.15 }} role="img"
            aria-label={`Score matrix for ${a || 'nothing'} and ${b || 'nothing'}. Best score ${r.score}.`}>
            {[...a].map((ch, j) => <text key={j} x={at(j + 1)} y={CELL / 2} className="letter">{ch}</text>)}
            {[...b].map((ch, i) => <text key={i} x={CELL / 2} y={at(i + 1)} className="letter">{ch}</text>)}
            <polyline className="route" onAnimationEnd={() => setPlayed(run)} pathLength="1" points={[...r.path].reverse().map(([i, j]) => `${at(j)},${at(i)}`).join(' ')} />
            {r.matrix.map((row, i) => row.map((v, j) => {
              const t = (v - low) / span
              const hot = onPath.has(`${i},${j}`)
              return (
                <g key={`${i},${j}`} className="cell" data-picked={(cell[0] === i && cell[1] === j) || undefined} onClick={() => setPicked([i, j])} style={{ animationDelay: `${(i + j) * 34}ms` }}>
                  <circle cx={at(j)} cy={at(i)} r={10 + t * 11} className={hot ? 'hot' : ''}
                    style={hot ? undefined : { fill: `color-mix(in oklab, #1f5a4b, #d9e37f ${Math.round(t * 100)}%)` }} />
                  <text x={at(j)} y={at(i)} className={hot ? 'hot' : t > 0.32 ? 'dark' : ''}>{signed(v)}</text>
                </g>
              )
            }))}
          </svg>
          <div className="aligned" role="status" aria-label={`Alignment: ${r.top} with ${r.side}, score ${r.score}`}>
            <div aria-hidden="true">
              {[...r.top].map((ch, i) => (
                <span key={i} data-same={ch === r.side[i]}><i>{ch}</i><i>{r.side[i]}</i></span>
              ))}
            </div>
            <p aria-hidden="true">Score {signed(r.score)}</p>
          </div>
          <Change>
            {better
              ? `Swap letter ${better.at + 1} down the side, ${better.from}, for ${better.to}, and the score goes from ${signed(r.score)} to ${signed(better.score)}.`
              : 'No single swap down the side can raise this score.'}
          </Change>
        </div>
      </div>
    </Project>
  )
}
