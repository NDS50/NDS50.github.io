/** The smallest change that would give a different answer, for each project's own rule. */
import { align } from './align'
import { decide, type Action } from './plant'
import type { checkForm } from './pose'
import { LOW } from './stock'
import type { Verdict, verify } from './verify'

type Checks = ReturnType<typeof checkForm>['checks']

export function poseChange(checks: Checks): string {
  const wrong = checks.filter((c) => !c.ok)
  if (wrong.length) {
    const c = wrong[0]
    const low = c.value < c.min
    const by = Math.ceil(low ? c.min - c.value : c.value - c.max)
    const rest = wrong.length > 1 ? `, then look at the ${wrong[1].name.toLowerCase()}` : ' and the form passes'
    return `${low ? 'Open' : 'Close'} the ${c.name.toLowerCase()} by ${by}°${rest}.`
  }
  // No joint opens past 180°, so an upper limit of 180 can never fail.
  const near = checks
    .flatMap((c) => [
      { name: c.name, verb: 'Close', room: c.value - c.min },
      ...(c.max < 180 ? [{ name: c.name, verb: 'Open', room: c.max - c.value }] : []),
    ])
    .sort((a, b) => a.room - b.room)[0]
  return `${near.verb} the ${near.name.toLowerCase()} by ${Math.floor(near.room) + 1}° and the form fails.`
}

const NAMES: Record<string, string> = { name: 'name', dob: 'date of birth', address: 'address' }
const RESULT: Record<Verdict, string> = { PASS: 'a match', WARN: 'a check', FAIL: 'no match' }
const verdictOf = (average: number): Verdict => (average >= 90 ? 'PASS' : average >= 70 ? 'WARN' : 'FAIL')

export function verifyChange({ fields, average, verdict }: ReturnType<typeof verify>): string {
  const worst = [...fields].sort((a, b) => a.score - b.score)[0]
  if (worst.score === 100) return 'Every field agrees. One wrong field at zero would bring it down to no match.'
  if (verdict === 'PASS')
    return `The ${NAMES[worst.key]} is the weakest at ${Math.round(worst.score)}. The average can lose ${Math.floor(average - 90)} more points before it needs a check.`
  const lifted = average + (100 - worst.score) / fields.length
  const next = verdictOf(lifted)
  return `A clean ${NAMES[worst.key]} would lift the average to ${Math.round(lifted)}, ${next === verdict ? `still ${RESULT[next]}` : `which is ${RESULT[next]}`}.`
}

/** The nearest move in soil or rain alone that changes the decision. */
export function plantChange(moisture: number, rain: number, threshold: number) {
  const now = decide(moisture, rain, threshold).act
  for (let d = 1; d <= 100; d++)
    for (const [axis, to] of [['soil', moisture + d], ['soil', moisture - d], ['rain', rain + d], ['rain', rain - d]] as const) {
      if (to < 0 || to > 100) continue
      const act: Action = axis === 'soil' ? decide(to, rain, threshold).act : decide(moisture, to, threshold).act
      if (act !== now) return { axis, to, act, up: to > (axis === 'soil' ? moisture : rain) }
    }
  return null
}

/** CNOT noise at which the CHSH score reaches 2, for a given noise on the Hadamard gate. */
export const breakingNoise = (hNoise: number) => 1 - Math.SQRT2 / (2 - hNoise)

/** The one-letter change to the side strand that raises the score most. */
export function dnaChange(a: string, b: string, match: number, mismatch: number, gap: number) {
  const base = align(a, b, match, mismatch, gap).score
  let best: { at: number; from: string; to: string; score: number } | null = null
  for (let i = 0; i < b.length; i++)
    for (const to of new Set(a)) {
      if (to === b[i]) continue
      const score = align(a, b.slice(0, i) + to + b.slice(i + 1), match, mismatch, gap).score
      if (score > (best?.score ?? base)) best = { at: i, from: b[i], to, score }
    }
  return best
}

export function stockChange(quantity: number): string {
  if (quantity <= 0) return 'Add 1 and it can be sold again.'
  if (quantity <= LOW) return `Add ${LOW + 1 - quantity} to clear the alert.`
  return `Sell ${quantity - LOW} more and it needs restocking.`
}
