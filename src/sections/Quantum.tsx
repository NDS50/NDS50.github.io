import { useMemo, useState } from 'react'
import { Change, Examples } from '../components/Explain'
import { Project } from '../components/Project'
import { Range } from '../components/Range'
import { BeatIt } from '../figures/BeatIt'
import { useSeen } from '../lib/hooks'
import { chsh, OUTCOMES, outcomeProbabilities, sample } from '../lib/quantum'
import { breakingNoise } from '../lib/why'

const SHOTS = 256
const PER_ROW = 8
const LIMIT = 2 * Math.SQRT2

export function Quantum() {
  const [h, setH] = useState(1)
  const [cx, setCx] = useState(5)
  const [seed, setSeed] = useState(3)
  const [ref, seen] = useSeen<HTMLDivElement>(0.3)
  const shots = useMemo(() => sample(outcomeProbabilities(cx / 100), SHOTS, seed), [cx, seed])
  const counts = [0, 1, 2, 3].map((k) => shots.filter((s) => s === k).length)
  const fill = [0, 0, 0, 0]
  const s = chsh(h / 100, cx / 100)
  const entangled = s > 2
  const edge = Math.max(0, breakingNoise(h / 100) * 100)
  const load = (a: number, b: number) => () => {
    setH(a)
    setCx(b)
  }
  const wrong = Math.round(((counts[1] + counts[2]) / SHOTS) * 100)

  return (
    <Project
      id="quantum" name="Entanglement to VQE" tone="t-coral" repo="quantum-pharma-simulation"
      lead="Two entangled qubits should always agree: both 0, or both 1. Noisy hardware breaks that. Add noise to the gates and find where the entanglement can no longer be shown."
      stack="Python, Qiskit 1.x, Qiskit Aer, NumPy, SciPy. Built for the pharma track of a quantum computing internship."
      how={
        <p>
          A Hadamard gate and a CNOT make a Bell pair. The project compares the ideal result with a noisy
          one, then runs the CHSH test: a score above 2 has no classical explanation, and 2.83 is the most
          that physics allows. The same circuit, with a rotation, then estimates the energy of a hydrogen
          molecule.
        </p>
      }
      explain={<BeatIt score={s} />}
      limits={
        <p>
          Everything here is simulated. The repository has a script for running on IBM Quantum hardware, but
          no hardware results are saved in it yet. The hydrogen step uses an approximate formula for the
          molecule, so it shows the method and not a chemistry result.
        </p>
      }
    >
      <div className="demo quantum" ref={ref}>
        <div className="panel">
          <svg className="circuit" viewBox="0 0 320 120" role="img" aria-label="Circuit: a Hadamard gate on the first qubit, then a CNOT gate from the first qubit to the second, then both are measured.">
            <path d="M34 34H300M34 88H300" />
            <text x="8" y="39">0</text><text x="8" y="93">0</text>
            <rect x="72" y="14" width="40" height="40" rx="8" /><text x="92" y="40" className="gate">H</text>
            <path d="M176 34V104" /><circle cx="176" cy="34" r="7" className="solid" /><circle cx="176" cy="88" r="16" /><path d="M160 88h32M176 72v32" />
            {[34, 88].map((y) => (
              <g key={y}><rect x="240" y={y - 20} width="40" height="40" rx="8" /><path d={`M248 ${y + 8}a12 12 0 0 1 24 0M260 ${y + 8}l8 -14`} /></g>
            ))}
          </svg>
          <Range label="Noise on the Hadamard gate" value={h} onChange={setH} max={40} />
          <Range label="Noise on the CNOT gate" value={cx} onChange={setCx} max={60} />
          <button type="button" className="button" onClick={() => setSeed(seed + 1)}>Run {SHOTS} measurements</button>
          <Examples items={[{ label: 'No noise', load: load(0, 0) }, { label: 'Some noise', load: load(1, 5) }, { label: 'Too much', load: load(5, 40) }]} />
        </div>
        <div className="results">
          <svg key={seed} className={`shots${seen ? ' go' : ''}`} viewBox="0 0 400 262" role="img"
            aria-label={`Measured results: ${OUTCOMES.map((o, k) => `${o}, ${counts[k]} times`).join('; ')}.`}>
            {shots.map((k, i) => {
              const n = fill[k]++
              return (
                <circle key={i} r="4.4" className={k === 0 || k === 3 ? 'agree' : 'differ'}
                  cx={k * 100 + 12 + (n % PER_ROW) * 10.8} cy={222 - Math.floor(n / PER_ROW) * 10.8}
                  style={{ animationDelay: `${i * 3}ms` }} />
              )
            })}
            {OUTCOMES.map((o, k) => (
              <text key={o} x={k * 100 + 50} y="252">{o}<tspan dx="8" className="count">{counts[k]}</tspan></text>
            ))}
          </svg>
          <p className="fine">{wrong}% of pairs disagreed. Without noise, none would.</p>
          <div className="witness">
            <p className="verdict" role="status" data-good={entangled}>
              {entangled ? `Entangled, score ${s.toFixed(2)}` : `Not shown, score ${s.toFixed(2)}`}
            </p>
            <div className="scale" aria-hidden="true">
              <i className="zone" style={{ left: `${(2 / LIMIT) * 100}%` }} />
              <i className="mark" style={{ left: `${(s / LIMIT) * 100}%` }} />
              <span style={{ left: 0 }}>0</span>
              <span style={{ left: `${(2 / LIMIT) * 100}%` }}>2, classical limit</span>
            </div>
            <Change>
              {entangled
                ? `Raise the CNOT noise past ${edge.toFixed(0)}% and the entanglement can no longer be shown.`
                : `Bring the CNOT noise below ${edge.toFixed(0)}% and the entanglement shows again.`}
            </Change>
          </div>
        </div>
      </div>
    </Project>
  )
}
