import { rng } from './quantum'

export const CARD = { name: 'Meera Kulkarni', dob: '27-09-2001', address: '14 Lake Road, Pune 411004' }
export type Field = keyof typeof CARD
export const FIELDS: Field[] = ['name', 'dob', 'address']

/** Characters that optical readers commonly confuse. */
const CONFUSED: Record<string, string> = {
  a: 'o', e: 'c', i: 'l', l: '1', o: '0', r: 'n', u: 'v', n: 'h', k: 'h', M: 'N', K: 'X', R: 'B', L: 'I', P: 'F',
  d: 'cl', 0: 'O', 1: 'l', 2: 'Z', 4: 'A', 7: '1', 9: 'g',
}

/** Where the text sits on the card. The type is monospaced, so every letter has a known place. */
export const TEXT = { x: 128, advance: 9.8, y: (row: number) => 107 + row * 54 }

/** Smudges, drawn once from a fixed seed. `at` is how smudged the card must be before each one shows. */
const speck = rng(2829)
export const SPECKS = Array.from({ length: 150 }, () => ({
  x: 118 + speck() * 272, y: 62 + speck() * 170, r: 2 + speck() * 5.5, at: speck(),
}))
export type Wiped = ReadonlySet<number>

export const shows = (i: number, smudge: number, wiped: Wiped) => SPECKS[i].at < (smudge / 100) * 0.85 && !wiped.has(i)

/** What the reader makes of the card: a letter with a smudge on it turns into one that looks like it. */
export function readCard(smudge: number, wiped: Wiped): Record<Field, string> {
  const seen = SPECKS.filter((_, i) => shows(i, smudge, wiped))
  return Object.fromEntries(FIELDS.map((f, row) => [f, [...CARD[f]].map((ch, i) => {
    const cx = TEXT.x + (i + 0.5) * TEXT.advance
    const cy = TEXT.y(row) - 6
    return CONFUSED[ch] && seen.some((s) => Math.abs(s.x - cx) < s.r + 2 && Math.abs(s.y - cy) < s.r + 4) ? CONFUSED[ch] : ch
  }).join('')])) as Record<Field, string>
}

/** The smudges a rubber held at this point of the card takes off. */
export const under = (x: number, y: number, size = 15) => SPECKS.flatMap((s, i) => (Math.hypot(s.x - x, s.y - y) < s.r + size ? [i] : []))
