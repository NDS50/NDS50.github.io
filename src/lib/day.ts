import { rng } from './quantum'

export const ITEMS = ['Notebooks', 'Markers', 'Staplers', 'Folders', 'Lamps']
export const FULL = [12, 11, 9, 12, 8]
export const BUSY = [7, 3, 6, 1, 0]

export type Sale = { item: number; left: number; time: string }

/** One invented day at the counter, from a full shelf to a busy one, in a fixed order. */
export const SALES: Sale[] = (() => {
  const order = FULL.flatMap((n, i) => Array.from({ length: n - BUSY[i] }, () => i))
  const next = rng(12)
  for (let i = order.length - 1; i > 0; i--) {
    const j = Math.floor(next() * (i + 1))
    ;[order[i], order[j]] = [order[j], order[i]]
  }
  const left = [...FULL]
  return order.map((item, i) => {
    const at = 9 * 60 + 6 + Math.round((i / order.length) * 8.4 * 60 + next() * 9)
    return { item, left: --left[item], time: `${Math.floor(at / 60)}:${String(at % 60).padStart(2, '0')}` }
  })
})()

/** The shelf after the first `n` sales. */
export const shelfAfter = (n: number) => {
  const left = [...FULL]
  for (const s of SALES.slice(0, n)) left[s.item]--
  return left
}
