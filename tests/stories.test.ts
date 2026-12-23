import { describe, expect, it } from 'vitest'
import { waysInto } from '../src/figures/MatrixStage'
import { align } from '../src/lib/align'
import { CARD, FIELDS, readCard, SPECKS, TEXT, under } from '../src/lib/card'
import { BUSY, FULL, SALES, shelfAfter } from '../src/lib/day'
import { decide, SPECIES } from '../src/lib/plant'
import { bodyAngles, checkForm, FORM_RULES } from '../src/lib/pose'
import { chsh, isSplit, noiseFor, pairs, rng } from '../src/lib/quantum'
import { LOW, pushup, sag } from '../src/lib/rep'
import { verify } from '../src/lib/verify'
import { moment, WEEK } from '../src/lib/week'

const TYPED = { name: 'Meera Kulkarni', dob: '2001-09-27', address: 'Pune 411004, 14 Lake Road' }
const none = new Set<number>()

describe('The push-up', () => {
  it('ends the way down inside every range', () => {
    const down = checkForm(bodyAngles(pushup(1)), FORM_RULES.pushup)
    expect(down.checks.filter((c) => !c.ok)).toEqual([])
  })
  it('closes the elbow all the way down', () => {
    const elbow = Array.from({ length: 21 }, (_, i) => bodyAngles(pushup(i / 20)).Elbow)
    expect(elbow[0]).toBeGreaterThan(155)
    for (let i = 1; i < elbow.length; i++) expect(elbow[i]).toBeLessThan(elbow[i - 1])
  })
  it('breaks only the trunk rule when the hips drop', () => {
    const to = { ...LOW, hip: [242, 236] as [number, number], knee: [318, 236] as [number, number] }
    const { checks } = checkForm(bodyAngles(sag(to, 1)), FORM_RULES.pushup)
    expect(checks.filter((c) => !c.ok).map((c) => c.name)).toEqual(['Trunk'])
  })
})

describe('The card', () => {
  it('reads perfectly when it is clean, or rubbed clean', () => {
    expect(readCard(0, none)).toEqual(CARD)
    expect(readCard(100, new Set(SPECKS.keys()))).toEqual(CARD)
  })
  it('starts with one wrong digit in the date, and needs a check', () => {
    const read = readCard(20, none)
    expect(read.dob).toBe('27-09-Z001')
    expect(verify(read, TYPED).verdict).toBe('WARN')
  })
  it('matches once the date has been rubbed', () => {
    const wiped = new Set(Array.from({ length: 12 }, (_, i) => under(TEXT.x + i * 9, TEXT.y(1) - 6)).flat())
    const read = readCard(20, wiped)
    expect(read.dob).toBe(CARD.dob)
    expect(verify(read, TYPED).verdict).toBe('PASS')
  })
  it('never reads better for being dirtier', () => {
    const wrong = (n: number) => FIELDS.filter((f) => readCard(n, none)[f] !== CARD[f]).length
    let before = 0
    for (let n = 0; n <= 100; n += 5) {
      expect(wrong(n)).toBeGreaterThanOrEqual(before)
      before = wrong(n)
    }
  })
})

describe('The week', () => {
  it('holds, waters on the day it dries out, and leaves the storm to the sky', () => {
    const { threshold } = SPECIES.monstera
    const act = WEEK.map((d) => decide(d.morning, d.rain, threshold).act)
    expect(act.slice(0, 3)).toEqual(['HOLD', 'HOLD', 'WATER'])
    expect(act[5]).toBe('SKIP')
    expect(WEEK[5].morning).toBeLessThan(threshold)
  })
  it('stays between empty and full at every moment', () => {
    for (let at = 0; at < 7; at += 0.05) {
      const m = moment(at)
      expect(m.soil).toBeGreaterThanOrEqual(0)
      expect(m.soil).toBeLessThanOrEqual(100)
    }
  })
})

describe('The day at the counter', () => {
  it('goes from the full shelf to the busy one, a sale at a time', () => {
    expect(shelfAfter(0)).toEqual(FULL)
    expect(shelfAfter(SALES.length)).toEqual(BUSY)
    SALES.forEach((s, i) => expect(shelfAfter(i + 1)[s.item]).toBe(s.left))
    expect(Math.min(...SALES.map((s) => s.left))).toBeGreaterThanOrEqual(0)
  })
  it('keeps the clock moving forward', () => {
    const minutes = SALES.map((s) => +s.time.split(':')[0] * 60 + +s.time.split(':')[1])
    for (let i = 1; i < minutes.length; i++) expect(minutes[i]).toBeGreaterThan(minutes[i - 1])
    expect(minutes.at(-1)).toBeLessThan(17 * 60 + 30)
  })
})

describe('The strings', () => {
  it('finds the noise behind any score', () => {
    for (let h = 0; h <= 0.4; h += 0.05) for (let c = 0; c <= 0.6; c += 0.05) expect(noiseFor(chsh(h, c), h)).toBeCloseTo(c, 9)
  })
  it('never mends a string by adding noise', () => {
    const list = pairs(28, 3)
    let before = 0
    for (let n = 0; n <= 0.6; n += 0.01) {
      const split = list.filter((p) => isSplit(p, n)).length
      expect(split).toBeGreaterThanOrEqual(before)
      before = split
    }
    expect(list.filter((p) => isSplit(p, 0))).toHaveLength(0)
  })
})

describe('The ways into a cell', () => {
  it('always has one that gives the score that was kept', () => {
    const next = rng(8)
    const strand = () => Array.from({ length: 2 + Math.floor(next() * 9) }, () => 'ACGT'[Math.floor(next() * 4)]).join('')
    for (let n = 0; n < 200; n++) {
      const [a, b] = [strand(), strand()]
      const { matrix } = align(a, b, 1, -1, -2)
      const [i, j] = [1 + Math.floor(next() * b.length), 1 + Math.floor(next() * a.length)]
      const ways = waysInto(a, b, matrix, [i, j], 1, -1, -2)
      expect(ways.some((w) => w.won)).toBe(true)
      expect(Math.max(...ways.map((w) => w.from + w.step))).toBe(matrix[i][j])
    }
  })
})
