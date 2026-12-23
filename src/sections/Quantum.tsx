import { useMemo, useRef, useState } from 'react'
import { Change, Examples } from '../components/Explain'
import { LiveCode } from '../components/LiveCode'
import { Project } from '../components/Project'
import { Range } from '../components/Range'
import { Story, type Scene } from '../components/Story'
import { BeatIt } from '../figures/BeatIt'
import { Strings } from '../figures/Strings'
import { chsh, isSplit, noiseFor, pairs as measure } from '../lib/quantum'
import { seg } from '../lib/story'
import { breakingNoise } from '../lib/why'

const PAIRS = 28
const LIMIT = 2 * Math.SQRT2
/** Noise at the end of the story, where the visitor takes over. */
const LOUD = 45
const MOST = 60

const Circuit = () => (
  <svg className="circuit" viewBox="0 0 320 120" role="img" aria-label="Circuit: a Hadamard gate on the first qubit, then a CNOT gate from the first qubit to the second, then both are measured.">
    <path d="M34 34H300M34 88H300" />
    <text x="8" y="39">0</text><text x="8" y="93">0</text>
    <rect x="72" y="14" width="40" height="40" rx="8" /><text x="92" y="40" className="gate">H</text>
    <path d="M176 34V104" /><circle cx="176" cy="34" r="7" className="solid" /><circle cx="176" cy="88" r="16" /><path d="M160 88h32M176 72v32" />
    {[34, 88].map((y) => (
      <g key={y}><rect x="240" y={y - 20} width="40" height="40" rx="8" /><path d={`M248 ${y + 8}a12 12 0 0 1 24 0M260 ${y + 8}l8 -14`} /></g>
    ))}
  </svg>
)

export function Quantum() {
  const [h, setH] = useState(1)
  const [cx, setCx] = useState(LOUD)
  const [seed, setSeed] = useState(3)
  const list = useMemo(() => measure(PAIRS, seed), [seed])
  const s = chsh(h / 100, cx / 100)
  const entangled = s > 2
  const edge = Math.max(0, breakingNoise(h / 100) * 100)
  const load = (a: number, b: number) => () => {
    setH(a)
    setCx(b)
  }

  const scale = useRef<HTMLDivElement>(null)

  const stage = ({ t, hands, grab }: Scene) => {
    const noise = hands ? cx : Math.round(seg(t, 2.15, 2.95) * LOUD)
    const gate = hands ? h : Math.round(seg(t, 2.15, 2.3))
    const score = chsh(gate / 100, noise / 100)
    const turn = (n: number) => {
      if (!hands) {
        setH(gate)
        grab()
      }
      setCx(Math.max(0, Math.min(MOST, Math.round(n))))
    }
    const drag = (e: React.PointerEvent) => {
      const b = scale.current!.getBoundingClientRect()
      turn(noiseFor(((e.clientX - b.left) / b.width) * LIMIT, gate / 100) * 100)
    }
    const read = hands ? 1 : seg(t, 1.25, 1.95)
    const split = read === 1 ? list.filter((p) => isSplit(p, noise / 100)).length : 0
    return (
      <>
        <p className="ends" aria-hidden="true"><span>Left qubit</span><span>Right qubit</span></p>
        <Strings pairs={list} tied={hands ? 1 : seg(t, 0.25, 1)} measured={read} noise={noise / 100} />
        <div className="gauge" data-good={score > 2} style={{ opacity: read }} >
          <p><strong>{score.toFixed(2)}</strong> {score > 2 ? 'Entangled' : 'Not shown'}</p>
          <div className="scale" ref={scale}>
            <i className="zone" style={{ left: `${(2 / LIMIT) * 100}%` }} />
            <span style={{ left: 0 }}>0</span>
            <span style={{ left: `${(2 / LIMIT) * 100}%` }}>2, classical limit</span>
            <button
              type="button" className="mark" role="slider" style={{ left: `${(score / LIMIT) * 100}%` }} disabled={read < 1}
              aria-label="Score" aria-valuemin={0} aria-valuemax={2.83} aria-valuenow={+score.toFixed(2)} aria-valuetext={`${score.toFixed(2)}, with ${noise}% noise`}
              onPointerDown={(e) => e.currentTarget.setPointerCapture(e.pointerId)}
              onPointerMove={(e) => { if (e.currentTarget.hasPointerCapture(e.pointerId)) drag(e) }}
              onKeyDown={(e) => {
                const step = ({ ArrowLeft: 1, ArrowDown: 1, ArrowRight: -1, ArrowUp: -1 } as Record<string, number>)[e.key]
                if (!step) return
                e.preventDefault()
                turn(noise + step)
              }}
            />
          </div>
          <p>{split} of {PAIRS} pairs disagree</p>
        </div>
      </>
    )
  }

  return (
    <Project
      id="quantum" name="Entanglement to VQE" tone="t-coral" repo="quantum-pharma-simulation"
      stack="Python, Qiskit 1.x, Qiskit Aer, NumPy, SciPy. Built for the pharma track of a quantum computing internship."
      limits={
        <p>
          Everything here is simulated. The repository has a script for running on IBM Quantum hardware, but
          no hardware results are saved in it yet. The same circuit, with a rotation, estimates the energy of
          a hydrogen molecule, but from an approximate formula, so it shows the method and not a chemistry result.
        </p>
      }
      story={
        <Story
          id="quantum" name="Entanglement to VQE" layout="top"
          lead="Two entangled qubits should always agree. Noisy hardware breaks that. This finds the point where it breaks."
          stage={stage} reset={load(1, LOUD)}
          goal={{
            ask: 'The noise has won. Drag the score back above 2, or turn the noise down.', done: entangled,
            learned: `Entangled again. With this Hadamard noise, the limit is ${edge.toFixed(0)}% on the CNOT gate.`,
          }}
          steps={[
            { title: 'Tie two qubits together', text: <><p>A Hadamard gate puts the left qubit in two states at once. A CNOT gate ties the right one to it. Each string is one pair made this way.</p><Circuit /></> },
            { title: 'Measure both ends', text: <p>Each pair gives 0, an open dot, or 1, a solid dot, at random. But both ends always give the same one. Run the pointer across the strings to pluck them.</p> },
            { title: 'Add noise', text: <p>Each gate goes wrong now and then, and pairs start to snap: the ends disagree. The score adds up four such comparisons. Above 2 there is no classical explanation, and 2.83 is the most that physics allows.</p> },
          ]}
        >
          <div className="two">
            <Range label="Noise on the CNOT gate" value={cx} onChange={setCx} max={MOST} />
            <Range label="Noise on the Hadamard gate" value={h} onChange={setH} max={40} />
          </div>
          <div className="two">
            <div className="panel">
              <Change>
                {entangled
                  ? `Raise the CNOT noise past ${edge.toFixed(0)}% and the entanglement can no longer be shown.`
                  : `Bring the CNOT noise below ${edge.toFixed(0)}% and the entanglement shows again.`}
              </Change>
              <div className="actions tight"><button type="button" className="button" onClick={() => setSeed(seed + 1)}>Measure {PAIRS} new pairs</button></div>
              <Examples items={[{ label: 'No noise', load: load(0, 0) }, { label: 'Some noise', load: load(1, 5) }, { label: 'Too much', load: load(5, 40) }]} />
            </div>
            <LiveCode repo="quantum-pharma-simulation" file="src/chsh_experiment.py" lines={[
              { code: 'max_s = max(chsh_values)', live: s.toFixed(3) },
              { code: 'if max_s > 2.0:' },
              { code: '    print("Result: S > 2. Entanglement rigorously verified!")', ran: entangled },
              { code: 'else:' },
              { code: '    print("Result: S <= 2. No proof of entanglement (noise may be too high).")', ran: !entangled },
            ]} />
          </div>
        </Story>
      }
    >
      <BeatIt />
    </Project>
  )
}
