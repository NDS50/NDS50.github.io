import { useEffect, useState } from 'react'
import { Change, Examples } from '../components/Explain'
import { LiveCode } from '../components/LiveCode'
import { Project } from '../components/Project'
import { Story } from '../components/Story'
import { MatrixStage, signed, waysInto } from '../figures/MatrixStage'
import { align } from '../lib/align'
import { dnaChange } from '../lib/why'

const MAX = 12
const clean = (s: string) => s.toUpperCase().replace(/[^A-Z]/g, '').slice(0, MAX)
const PRESETS = [
  { label: 'Two strands', a: 'GATTACA', b: 'GCATGCA' },
  { label: 'A long gap', a: 'ACGTTTTACG', b: 'ACGACG' },
  { label: 'My name and yours', a: 'NAUSHAD', b: 'VISITOR' },
]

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
  const [picked, setPicked] = useState<[number, number]>([4, 4])
  const [playing, setPlaying] = useState(false)

  const r = align(a, b, match, mismatch, gap)
  const cell: [number, number] = [Math.min(picked[0], b.length), Math.min(picked[1], a.length)]
  const [i, j] = cell
  const ways = waysInto(a, b, r.matrix, cell, match, mismatch, gap)
  const better = dnaChange(a, b, match, mismatch, gap)

  const last = (a.length + 1) * (b.length + 1) - 1
  const at = i * (a.length + 1) + j
  const go = (n: number) => setPicked([Math.floor(n / (a.length + 1)), n % (a.length + 1)])
  useEffect(() => {
    if (!playing) return
    if (at >= last) return setPlaying(false)
    const wait = setTimeout(() => go(at + 1), 380)
    return () => clearTimeout(wait)
  })

  const sum = (di: number, dj: number) => {
    const w = ways.find((x) => x.di === di && x.dj === dj)
    return w && { live: `${signed(w.from)} ${w.step < 0 ? '\u2212' : '+'} ${Math.abs(w.step)} = ${signed(w.from + w.step)}`, ran: w.won }
  }
  const reset = () => {
    setPlaying(false)
    setPicked([4, 4])
  }
  const same = a[j - 1] === b[i - 1]
  const inner = i > 0 && j > 0

  return (
    <Project
      id="dna" name="DNA Sequence Aligner" tone="t-pine" repo="DNA_Sequence_Aligner-"
      stack="Python, NumPy, Seaborn, Streamlit, with FASTA file upload."
      limits={
        <p>
          It aligns two sequences at a time, end to end. Time and memory grow with the product of their
          lengths, so it suits genes and not genomes. When two routes tie, it shows one.
        </p>
      }
      story={
        <Story
          id="dna" name="DNA Sequence Aligner" layout="side"
          lead="Lines up two strands so the most letters agree. This is the Needleman-Wunsch algorithm, written from scratch."
          stage={(scene) => <MatrixStage scene={scene} a={a} b={b} r={r} ways={ways} cell={cell} pick={(c) => { setPlaying(false); setPicked(c) }} />}
          reset={reset}
          goal={{
            ask: 'Change one letter so the score goes from 1 to 3 or more.',
            done: r.score >= 3 && match === 1 && mismatch === -1 && gap === -2,
            learned: 'One letter changed, and every score after it was worked out again.',
          }}
          steps={[
            { title: 'Score every pairing', text: <p>Each dot is the best score for the letters so far. The matrix fills from one corner, because every dot needs its neighbours first.</p> },
            { title: 'Each score has three ways in', text: <p>From the corner, two letters pair up: a point if they match, a point lost if not. From above or from the left, one strand skips a letter and loses two. The best of the three is kept.</p> },
            { title: 'Walk back along the best route', text: <p>From the last dot, step back the way each score came from. That red route is the answer.</p> },
            { title: 'Read off the alignment', text: <p>A diagonal step pairs two letters. A straight step leaves a gap. The bright pairs agree.</p> },
          ]}
        >
          <div className="two">
            <label className="field">Across the top
              <input value={a} onChange={(e) => setA(clean(e.target.value))} spellCheck={false} autoComplete="off" />
            </label>
            <label className="field">Down the side
              <input value={b} onChange={(e) => setB(clean(e.target.value))} spellCheck={false} autoComplete="off" />
            </label>
          </div>
          <Examples items={PRESETS.map((p) => ({ label: p.label, load: () => { setA(p.a); setB(p.b) } }))} />
          <Change>
            {better
              ? `Swap letter ${better.at + 1} down the side, ${better.from}, for ${better.to}, and the score goes from ${signed(r.score)} to ${signed(better.score)}.`
              : 'No single swap down the side can raise this score.'}
          </Change>
          <div className="steppers">
            <Stepper label="Match" value={match} set={setMatch} min={0} max={5} />
            <Stepper label="Mismatch" value={mismatch} set={setMismatch} min={-5} max={0} />
            <Stepper label="Gap" value={gap} set={setGap} min={-5} max={0} />
          </div>
          <p>
            <strong>Why is the ringed dot {signed(r.matrix[i][j])}?</strong>{' '}
            {inner ? `${a[j - 1]} meets ${b[i - 1]}${same ? ', a match' : ', a mismatch'}. The best of these is kept.` : i || j ? 'On the edge, every letter so far is a gap.' : 'Nothing is lined up yet.'} Tap another dot, or play the fill.
          </p>
          <div className="actions tight">
            <button type="button" className="button" onClick={() => { if (at >= last) go(0); setPlaying(!playing) }}>{playing ? 'Pause' : 'Play the fill'}</button>
            <button type="button" className="button quiet" onClick={() => { setPlaying(false); go(at - 1) }} disabled={at === 0}>Back</button>
            <button type="button" className="button quiet" onClick={() => { setPlaying(false); go(at + 1) }} disabled={at === last}>Next</button>
          </div>
          <LiveCode repo="DNA_Sequence_Aligner-" file="algorithm/needleman_wunsch.py" lines={inner ? [
            { code: `diagonal = score_matrix[i-1][j-1] + ${same ? 'match_score' : 'mismatch_score'}`, ...sum(1, 1) },
            { code: 'vertical = score_matrix[i-1][j] + gap_penalty', ...sum(1, 0) },
            { code: 'horizontal = score_matrix[i][j-1] + gap_penalty', ...sum(0, 1) },
            { code: 'score_matrix[i][j] = max(diagonal, vertical, horizontal)', live: signed(r.matrix[i][j]) },
          ] : [
            { code: 'score_matrix[0][i] = i * gap_penalty', live: i ? undefined : `${j} \u00d7 ${signed(gap)} = ${signed(j * gap)}`, ran: !i },
            { code: 'score_matrix[j][0] = j * gap_penalty', live: j ? undefined : `${i} \u00d7 ${signed(gap)} = ${signed(i * gap)}`, ran: !j },
          ]} />
        </Story>
      }
    />
  )
}
