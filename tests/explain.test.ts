import { describe, expect, it } from 'vitest'
import { align } from '../src/lib/align'
import { pairLetters } from '../src/lib/letters'
import { decide } from '../src/lib/plant'
import { planOf, planPairs, planScore } from '../src/lib/plans'
import { checkForm, FORM_RULES } from '../src/lib/pose'
import { chsh, rng } from '../src/lib/quantum'
import { statusOf } from '../src/lib/stock'
import { angle3, LEFT, RIGHT, seenElbow, TRUE_ELBOW } from '../src/lib/turn'
import { ratio, verify } from '../src/lib/verify'
import { breakingNoise, dnaChange, plantChange, poseChange, verifyChange } from '../src/lib/why'

describe('What would change it', () => {
  it('names a pose change that does flip the result', () => {
    const next = rng(5)
    let flips = 0
    for (let n = 0; n < 3000; n++) {
      const rules = Object.values(FORM_RULES)[n % 3]
      const angles = { Elbow: next() * 180, Shoulder: next() * 180, Trunk: 130 + next() * 50, Knee: 130 + next() * 50 }
      const before = checkForm(angles, rules)
      const m = poseChange(before.checks).match(/^(Open|Close) the (\w+) by (\d+)°(.*)/)!
      const key = (m[2][0].toUpperCase() + m[2].slice(1)) as keyof typeof angles
      const after = checkForm({ ...angles, [key]: angles[key] + (m[1] === 'Open' ? +m[3] : -m[3]) }, rules)
      if (m[4].includes('then look')) continue
      expect(after.correct).toBe(!before.correct)
      flips++
    }
    expect(flips).toBeGreaterThan(300)
  })
  it('finds the nearest plant change', () => {
    for (let m = 0; m <= 100; m += 3)
      for (let r = 0; r <= 100; r += 3)
        for (const t of [15, 30, 45]) {
          const c = plantChange(m, r, t)
          if (!c) {
            // Wet soil and likely rain both say skip, so no single change is enough.
            expect(m > 70 && r > 55).toBe(true)
            continue
          }
          const [m2, r2] = c.axis === 'soil' ? [c.to, r] : [m, c.to]
          expect(decide(m2, r2, t).act).toBe(c.act)
          expect(c.act).not.toBe(decide(m, r, t).act)
        }
  })
  it('puts the breaking noise where the score is 2', () => {
    for (const h of [0, 0.01, 0.2, 0.4]) expect(chsh(h, breakingNoise(h))).toBeCloseTo(2, 10)
  })
  it('suggests a letter that gives the score it claims', () => {
    const c = dnaChange('GATTACA', 'GCATGCA', 1, -1, -2)!
    const b = [...'GCATGCA']
    expect(b[c.at]).toBe(c.from)
    b[c.at] = c.to
    expect(align('GATTACA', b.join('')).score).toBe(c.score)
    expect(dnaChange('AAA', 'AAA', 1, -1, -2)).toBeNull()
  })
  it('reads naturally for every verdict', () => {
    const user = { name: 'Meera Kulkarni', dob: '27-09-2001', address: '14 Lake Road' }
    expect(verifyChange(verify(user, user))).toContain('Every field agrees')
    expect(verifyChange(verify({ ...user, dob: '01-01-1990' }, user))).toContain('A clean date of birth would lift the average to 100, which is a match')
  })
})

describe('Letter pairs', () => {
  it('share as many letters as the score counts', () => {
    const next = rng(9)
    const word = () => Array.from({ length: Math.floor(next() * 9) }, () => 'ABCD'[Math.floor(next() * 4)]).join('')
    for (let n = 0; n < 500; n++) {
      const [a, b] = [word(), word()]
      const p = pairLetters(a, b)
      expect(p.map((x) => x.a).join('')).toBe(a)
      expect(p.map((x) => x.b).join('')).toBe(b)
      if (a.length + b.length) expect((200 * p.filter((x) => x.same).length) / (a.length + b.length)).toBeCloseTo(ratio(a, b), 9)
    }
  })
})

describe('Answers agreed beforehand', () => {
  it('never score above 2 and never win all four pairs', () => {
    for (let id = 0; id < 16; id++) {
      expect(Math.abs(planScore(planOf(id)))).toBe(2)
      expect(planPairs(planOf(id)).every(Boolean)).toBe(false)
    }
  })
})

describe('Turning body', () => {
  it('holds the true angle while the seen angle moves', () => {
    for (const { shoulder, elbow, wrist } of [LEFT, RIGHT]) expect(angle3(shoulder, elbow, wrist)).toBeCloseTo(TRUE_ELBOW, 6)
    const seen = Array.from({ length: 181 }, (_, i) => seenElbow(i - 90))
    expect(Math.max(...seen)).toBeGreaterThan(110)
    expect(Math.min(...seen.map((s) => Math.abs(s - TRUE_ELBOW)))).toBeLessThan(3)
  })
})

describe('Inventory manager', () => {
  it('uses the stock limits in the repository', () => {
    expect([-1, 0, 1, 5, 6].map(statusOf)).toEqual(['Out of stock', 'Out of stock', 'Low stock', 'Low stock', 'In stock'])
  })
})
