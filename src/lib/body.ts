import type { Body, Joint, Pt } from './pose'

/** Drawing space for the pose demo. */
export const W = 480
export const H = 320

export const BONES: [Joint, Joint][] = [
  ['head', 'shoulder'], ['shoulder', 'elbow'], ['elbow', 'wrist'],
  ['shoulder', 'hip'], ['hip', 'knee'], ['knee', 'ankle'],
]

const lengths = (b: Body) => BONES.map(([p, q]) => Math.hypot(b[p][0] - b[q][0], b[p][1] - b[q][1]))

/** Moves one joint and lets the rest follow with bone lengths fixed. `pinned` joints hold still. */
export function moveJoint(body: Body, joint: Joint, to: Pt, pinned: Joint[]): Body {
  const rest = lengths(body)
  const next = Object.fromEntries(Object.entries(body).map(([k, p]) => [k, [...p]])) as Body
  next[joint] = [Math.max(16, Math.min(W - 16, to[0])), Math.max(16, Math.min(H - 16, to[1]))]
  // The dragged joint gives way only where a bone would otherwise stretch to a pinned joint.
  const weight = (j: Joint) => (pinned.includes(j) ? 0 : j === joint ? 0.15 : 1)
  for (let n = 0; n < 60; n++)
    BONES.forEach(([p, q], i) => {
      const a = next[p]
      const b = next[q]
      const total = weight(p) + weight(q)
      if (!total) return
      const dx = b[0] - a[0]
      const dy = b[1] - a[1]
      const d = Math.hypot(dx, dy) || 1e-6
      const pull = (d - rest[i]) / d / total
      a[0] += dx * pull * weight(p)
      a[1] += dy * pull * weight(p)
      b[0] -= dx * pull * weight(q)
      b[1] -= dy * pull * weight(q)
    })
  return next
}
