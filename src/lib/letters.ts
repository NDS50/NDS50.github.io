/** Pairs up the letters that `ratio` counts as shared, so a score can be shown letter by letter. */
export type Pair = { a: string; b: string; same: boolean }

export function pairLetters(a: string, b: string): Pair[] {
  const L = Array.from({ length: a.length + 1 }, () => new Array<number>(b.length + 1).fill(0))
  for (let i = a.length - 1; i >= 0; i--)
    for (let j = b.length - 1; j >= 0; j--)
      L[i][j] = a[i] === b[j] ? L[i + 1][j + 1] + 1 : Math.max(L[i + 1][j], L[i][j + 1])
  const out: Pair[] = []
  let i = 0
  let j = 0
  let lostA = ''
  let lostB = ''
  const flush = () => {
    for (let k = 0; k < Math.max(lostA.length, lostB.length); k++) out.push({ a: lostA[k] ?? '', b: lostB[k] ?? '', same: false })
    lostA = lostB = ''
  }
  while (i < a.length || j < b.length) {
    if (i < a.length && j < b.length && a[i] === b[j]) {
      flush()
      out.push({ a: a[i++], b: b[j++], same: true })
    } else if (j >= b.length || (i < a.length && L[i + 1][j] >= L[i][j + 1])) lostA += a[i++]
    else lostB += b[j++]
  }
  flush()
  return out
}
