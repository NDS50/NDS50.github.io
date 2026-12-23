import { useState } from 'react'
import { Explain } from '../components/Explain'
import { PAIRS, planId, planOf, planPairs, planScore, type Plan } from '../lib/plans'

const NAMES = ['Left, question 1', 'Left, question 2', 'Right, question 1', 'Right, question 2']
const SPOT = [[92, 70], [92, 190], [388, 70], [388, 190]]

/** Tries to match entangled particles with answers fixed in advance. */
export function BeatIt({ score }: { score: number }) {
  const [plan, setPlan] = useState<Plan>([true, true, true, true])
  const [tried, setTried] = useState<Set<number>>(() => new Set([planId([true, true, true, true])]))
  const won = planPairs(plan)
  const s = planScore(plan)
  const wins = won.filter(Boolean).length
  const choose = (p: Plan) => {
    setPlan(p)
    setTried((t) => new Set(t).add(planId(p)))
  }
  const untried = Array.from({ length: 16 }, (_, i) => i).find((i) => !tried.has(i))

  return (
    <Explain
      flip ask="Couldn’t they just have agreed beforehand?"
      figure={
        <svg className="beat" viewBox="0 0 480 262" role="img" aria-label={`Answers: ${NAMES.map((n, i) => `${n}: ${plan[i] ? 'yes' : 'no'}`).join('; ')}. ${wins} of 4 pairs come out right.`}>
          {PAIRS.map((p, i) => {
            const [a, b] = [SPOT[p.l], SPOT[p.r]]
            const t = i === 1 ? 0.3 : i === 2 ? 0.3 : 0.5
            const x = a[0] + (b[0] - a[0]) * t
            const y = a[1] + (b[1] - a[1]) * t
            return (
              <g key={i} className={won[i] ? 'win' : 'lose'}>
                <path d={`M${a[0]} ${a[1]}L${b[0]} ${b[1]}`} />
                <rect x={x - 42} y={y - 15} width="84" height="30" rx="15" />
                <text x={x} y={y + 1}>{p.wantSame ? 'same' : 'differ'} {won[i] ? '\u2713' : '\u2715'}</text>
              </g>
            )
          })}
          {SPOT.map(([x, y], i) => (
            <g key={i} className={plan[i] ? 'yes' : 'no'}>
              <circle cx={x} cy={y} r="34" /><text x={x} y={y + 1}>{plan[i] ? 'Yes' : 'No'}</text>
            </g>
          ))}
          <text x="92" y="22" className="side">Left particle</text><text x="388" y="22" className="side">Right particle</text>
        </svg>
      }
    >
      <p>Try it. Fix each particle’s answer to two questions in advance. Three pairs should give the same answer and one should differ. A right pair scores 1, a wrong one loses 1.</p>
      <div className="answers">
        {NAMES.map((n, i) => (
          <button key={n} type="button" className="button quiet" aria-pressed={plan[i]} onClick={() => choose(plan.map((v, k) => (k === i ? !v : v)) as Plan)}>
            {n}: <strong>{plan[i] ? 'yes' : 'no'}</strong>
          </button>
        ))}
      </div>
      <dl className="facts">
        <div><dt>Your plan</dt><dd>{String(s).replace('-', '\u2212')}</dd></div>
        <div><dt>Entangled pair above</dt><dd>{score.toFixed(2)}</dd></div>
      </dl>
      <p role="status" className="fine">
        {untried === undefined
          ? 'That is all 16 plans, and none got past 2. A score above 2 means the answers were not fixed in advance.'
          : `${tried.size} of 16 plans tried. Best so far: ${Math.max(...[...tried].map((id) => planScore(planOf(id))))}.`}
      </p>
      {untried !== undefined && (
        <button type="button" className="button" onClick={() => choose(planOf(untried))}>Try another plan for me</button>
      )}
    </Explain>
  )
}
