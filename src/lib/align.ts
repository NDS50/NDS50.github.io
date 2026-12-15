/** Needleman-Wunsch global alignment. Same scoring and tie-breaking as
 *  algorithm/needleman_wunsch.py in DNA_Sequence_Aligner-. */
export type Alignment = {
  top: string
  side: string
  score: number
  matrix: number[][]
  /** Matrix cells on the traceback, from the last cell to the origin. */
  path: [row: number, col: number][]
}

export function align(a: string, b: string, match = 1, mismatch = -1, gap = -2): Alignment {
  const n = a.length
  const m = b.length
  const s = Array.from({ length: m + 1 }, () => new Array<number>(n + 1).fill(0))
  for (let j = 1; j <= n; j++) s[0][j] = j * gap
  for (let i = 1; i <= m; i++) s[i][0] = i * gap

  for (let i = 1; i <= m; i++)
    for (let j = 1; j <= n; j++)
      s[i][j] = Math.max(
        s[i - 1][j - 1] + (a[j - 1] === b[i - 1] ? match : mismatch),
        s[i - 1][j] + gap,
        s[i][j - 1] + gap,
      )

  let top = ''
  let side = ''
  let i = m
  let j = n
  const path: [number, number][] = [[i, j]]
  while (i > 0 || j > 0) {
    const step = a[j - 1] === b[i - 1] ? match : mismatch
    if (i > 0 && j > 0 && s[i][j] === s[i - 1][j - 1] + step) {
      top = a[--j] + top
      side = b[--i] + side
    } else if (i > 0 && (j === 0 || s[i][j] === s[i - 1][j] + gap)) {
      top = '-' + top
      side = b[--i] + side
    } else {
      top = a[--j] + top
      side = '-' + side
    }
    path.push([i, j])
  }
  return { top, side, score: s[m][n], matrix: s, path }
}
