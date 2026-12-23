/** A push-up in three dimensions, to show how a flat camera view changes a joint angle. */
export type V3 = [x: number, y: number, z: number]

export const TRUE_ELBOW = 84
const UPPER = 0.3
const FORE = 0.27

const add = (a: V3, b: V3, k = 1): V3 => [a[0] + b[0] * k, a[1] + b[1] * k, a[2] + b[2] * k]
const dot = (a: V3, b: V3) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2]
const unit = (a: V3): V3 => {
  const n = Math.hypot(...a) || 1
  return [a[0] / n, a[1] / n, a[2] / n]
}
export const cross = (a: V3, b: V3): V3 => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]]

export function angle3(a: V3, b: V3, c: V3): number {
  const p = add(a, b, -1)
  const q = add(c, b, -1)
  return (Math.acos(Math.max(-1, Math.min(1, dot(p, q) / (Math.hypot(...p) * Math.hypot(...q) + 1e-9)))) * 180) / Math.PI
}

/** Elbow placed so the angle is exactly TRUE_ELBOW, flared back and out from the body. */
function arm(side: 1 | -1) {
  const t = (TRUE_ELBOW * Math.PI) / 180
  const reach = Math.sqrt(UPPER ** 2 + FORE ** 2 - 2 * UPPER * FORE * Math.cos(t))
  const wrist: V3 = [-0.03, 0.03, 0.24 * side]
  const shoulder = add(wrist, unit([0.03, 0.36, -0.07 * side]), reach)
  const line = unit(add(wrist, shoulder, -1))
  const flare: V3 = [0.75, 0, 0.66 * side]
  const out = unit(add(flare, line, -dot(flare, line)))
  const along = (UPPER ** 2 - FORE ** 2 + reach ** 2) / (2 * reach)
  const elbow = add(add(shoulder, line, along), out, Math.sqrt(UPPER ** 2 - along ** 2))
  return { shoulder, elbow, wrist }
}
export const LEFT = arm(1)
export const RIGHT = arm(-1)
const y = LEFT.shoulder[1]
const mid: V3 = [LEFT.shoulder[0], y, 0]

export const LIMBS: { a: V3; b: V3; r: number; mark?: boolean }[] = [
  { a: [mid[0] - 0.17, y + 0.09, 0], b: [mid[0] - 0.24, y + 0.1, 0], r: 0.085 },
  { a: mid, b: [0.5, y * 0.83, 0], r: 0.115 },
  { a: LEFT.shoulder, b: RIGHT.shoulder, r: 0.06 },
  { a: LEFT.shoulder, b: LEFT.elbow, r: 0.045, mark: true },
  { a: LEFT.elbow, b: LEFT.wrist, r: 0.036, mark: true },
  { a: RIGHT.shoulder, b: RIGHT.elbow, r: 0.045 },
  { a: RIGHT.elbow, b: RIGHT.wrist, r: 0.036 },
  ...([1, -1] as const).flatMap((s) => [
    { a: [0.5, y * 0.83, 0.08 * s] as V3, b: [0.9, y * 0.53, 0.09 * s] as V3, r: 0.065 },
    { a: [0.9, y * 0.53, 0.09 * s] as V3, b: [1.28, y * 0.26, 0.09 * s] as V3, r: 0.048 },
  ]),
]

/** Turns a point about the upright axis. The third value is depth towards the camera. */
export function turn([x, h, z]: V3, degrees: number): V3 {
  const t = (degrees * Math.PI) / 180
  const cx = x - 0.45
  return [cx * Math.cos(t) - z * Math.sin(t), h, cx * Math.sin(t) + z * Math.cos(t)]
}

/** The elbow angle as a flat camera sees it. */
export function seenElbow(degrees: number): number {
  const flat = (p: V3): V3 => {
    const q = turn(p, degrees)
    return [q[0], q[1], 0]
  }
  return angle3(flat(LEFT.shoulder), flat(LEFT.elbow), flat(LEFT.wrist))
}
