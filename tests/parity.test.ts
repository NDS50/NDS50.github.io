/** Expected values were produced by running the original project code. */
import { describe, expect, it } from 'vitest'
import fx from './fixtures.json'
import { align } from '../src/lib/align'
import { angle, checkForm, FORM_RULES, type Pt } from '../src/lib/pose'
import { scoreField, verify } from '../src/lib/verify'
import { chsh, outcomeProbabilities, sample } from '../src/lib/quantum'
import { decide } from '../src/lib/plant'

describe('DNA Sequence Aligner', () => {
  it.each(fx.nw)('$a / $b', (c) => {
    const r = align(c.a, c.b, c.m, c.mm, c.g)
    expect(r.matrix).toEqual(c.M)
    expect([r.top, r.side, r.score]).toEqual([c.x, c.y, c.s])
  })
})

describe('FitPoseAI', () => {
  it('computes the same joint angles', () => {
    for (const { kp, angles } of fx.pose) {
      const p = (i: number) => kp[i] as Pt
      expect(angle(p(11), p(13), p(15))).toBeCloseTo(angles.left_elbow_angle, 4)
      expect(angle(p(24), p(26), p(28))).toBeCloseTo(angles.right_knee_angle, 4)
      expect(angle(p(13), p(11), p(23))).toBeCloseTo(angles.left_shoulder_angle, 4)
    }
  })
  it('uses the ranges in config.py', () => {
    const { PushUps: pu, PullUps: pl, HandstandPushups: hs } = fx.rules
    expect(FORM_RULES.pushup).toEqual({ Elbow: pu.left_elbow_angle, Trunk: pu.trunk_lean_angle, Knee: pu.left_knee_angle })
    expect(FORM_RULES.pullup).toEqual({ Elbow: pl.left_elbow_angle, Shoulder: pl.left_shoulder_angle })
    expect(FORM_RULES.handstand).toEqual({ Elbow: hs.left_elbow_angle, Trunk: hs.trunk_lean_angle })
  })
  it('passes only when every rule passes, limits included', () => {
    const a = { Elbow: 110, Shoulder: 0, Trunk: 160, Knee: 180 }
    expect(checkForm(a, FORM_RULES.pushup).correct).toBe(true)
    expect(checkForm({ ...a, Elbow: 110.1 }, FORM_RULES.pushup).correct).toBe(false)
  })
})

describe('MOSIP Decode', () => {
  it.each(fx.verify)('case %#', (c) => {
    const r = verify(c.ocr, c.user)
    expect(r.verdict).toBe(c.overall)
    for (const f of r.fields) expect(f.score).toBeCloseTo((c.scores as Record<string, number>)[f.key], 6)
  })
  it.each([
    ['27-09-2001', 100], ['27-09-Z001', 50], ['27-O9-2001', 50], ['27-0g-2001', 50], ['Zl-09-2001', 0],
    ['Z1-09-20O1', 60], ['2l-09-2001', 0], ['27-09-200l', 0], ['27-O9-Z0Ol', 40], ['2001-09-2', 0],
    ['27 sept 2001', 100], ['hello', 0],
  ])('scores the misread date %s', (read, score) => {
    expect(scoreField('dob', read, '2001-09-27')).toBeCloseTo(score, 6)
  })
})

describe('Entanglement to VQE', () => {
  it.each(fx.quantum)('noise h=$p1 cx=$p2', (c) => {
    outcomeProbabilities(c.p2).forEach((p, i) => expect(p).toBeCloseTo(c.probs[i], 10))
    c.S.forEach((s, i) => expect(chsh(c.p1, c.p2, (i * Math.PI) / 4)).toBeCloseTo(s, 10))
  })
  it('samples repeatably and in proportion', () => {
    const p = outcomeProbabilities(0.05)
    const s = sample(p, 4096, 3)
    expect(s).toEqual(sample(p, 4096, 3))
    expect(s.filter((k) => k === 0).length / 4096).toBeCloseTo(p[0], 1)
  })
})

describe('PlantSense', () => {
  it('makes the same decisions', () => {
    for (const [m, r, , t, act] of fx.plant.d) expect(decide(+m, +r, +t).act).toBe(act)
  })
})
