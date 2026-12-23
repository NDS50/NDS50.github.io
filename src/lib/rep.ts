import { moveJoint } from './body'
import type { Body, Joint } from './pose'

export const PINNED: Joint[] = ['wrist', 'ankle']
/** The bottom of a push-up, inside every range. */
export const LOW: Body = { head: [89, 135], shoulder: [124, 166], elbow: [178, 194], wrist: [134, 250], hip: [243, 225], knee: [318, 238], ankle: [392, 250] }

const mix = (a: Body, b: Body, k: number) =>
  Object.fromEntries((Object.keys(a) as Joint[]).map((j) => [j, [a[j][0] + (b[j][0] - a[j][0]) * k, a[j][1] + (b[j][1] - a[j][1]) * k]])) as Body

/** One push-up. `down` runs from 0, arms straight, to 1. The hands and feet hold still and the bones keep their length. */
export function pushup(down: number): Body {
  if (down >= 1) return LOW
  const up = 1 - down
  return moveJoint(LOW, 'shoulder', [124 + 14 * up, 166 - 60 * up], PINNED)
}
/** Between the good pose and one with the hips dropped. */
export const sag = (to: Body, k: number) => mix(LOW, to, k)
