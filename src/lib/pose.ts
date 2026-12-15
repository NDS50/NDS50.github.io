/** Joint angles and form rules from FitPoseAI (src/feature_engineering.py, config.py). */
export type Pt = [x: number, y: number]

export function angle(a: Pt, b: Pt, c: Pt): number {
  const ba = [a[0] - b[0], a[1] - b[1]]
  const bc = [c[0] - b[0], c[1] - b[1]]
  const cos =
    (ba[0] * bc[0] + ba[1] * bc[1]) / (Math.hypot(ba[0], ba[1]) * Math.hypot(bc[0], bc[1]) + 1e-8)
  return (Math.acos(Math.max(-1, Math.min(1, cos))) * 180) / Math.PI
}

/** Side view: left and right joints coincide, so one value stands for both. */
export const JOINTS = ['head', 'shoulder', 'elbow', 'wrist', 'hip', 'knee', 'ankle'] as const
export type Joint = (typeof JOINTS)[number]
export type Body = Record<Joint, Pt>
export type AngleName = 'Elbow' | 'Shoulder' | 'Trunk' | 'Knee'

export function bodyAngles(b: Body): Record<AngleName, number> {
  return {
    Elbow: angle(b.shoulder, b.elbow, b.wrist),
    Shoulder: angle(b.elbow, b.shoulder, b.hip),
    Trunk: angle(b.knee, b.hip, b.shoulder),
    Knee: angle(b.hip, b.knee, b.ankle),
  }
}

export type Rules = Partial<Record<AngleName, [min: number, max: number]>>

/** Ranges copied from FORM_RULES: PushUps, PullUps, HandstandPushups. */
export const FORM_RULES = {
  pushup: { Elbow: [60, 110], Trunk: [160, 180], Knee: [160, 180] },
  pullup: { Elbow: [30, 90], Shoulder: [60, 160] },
  handstand: { Elbow: [50, 110], Trunk: [155, 180] },
} as const satisfies Record<string, Rules>

export function checkForm(angles: Record<AngleName, number>, rules: Rules) {
  const checks = (Object.entries(rules) as [AngleName, [number, number]][]).map(
    ([name, [min, max]]) => {
      const value = angles[name]
      return { name, min, max, value, ok: value >= min && value <= max }
    },
  )
  return { checks, passed: checks.filter((c) => c.ok).length, correct: checks.every((c) => c.ok) }
}
