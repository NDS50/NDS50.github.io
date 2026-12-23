/** Field matching from mosip-ocr-system (app/modules/verification/engine.py).
 *  `ratio` reproduces rapidfuzz.fuzz.ratio: normalised insert/delete similarity. */
export function ratio(a: string, b: string): number {
  const total = a.length + b.length
  if (total === 0) return 100
  let prev = new Array<number>(b.length + 1).fill(0)
  for (let i = 1; i <= a.length; i++) {
    const row = [0]
    for (let j = 1; j <= b.length; j++)
      row[j] = a[i - 1] === b[j - 1] ? prev[j - 1] + 1 : Math.max(prev[j], row[j - 1])
    prev = row
  }
  return (200 * prev[b.length]) / total
}

export const normalise = (s: string) => s.replace(/[^a-zA-Z0-9\s]/g, '').trim().toUpperCase()
export const sortTokens = (s: string) => s.split(/\s+/).filter(Boolean).sort().join(' ')

const MONTHS = ['jan', 'feb', 'mar', 'apr', 'may', 'jun', 'jul', 'aug', 'sep', 'oct', 'nov', 'dec']

/** A month and year with an unreadable day, or a three-digit year. dateutil still reads a date
 *  from these, just not the right one. */
const PARTIAL = /(^|[^\da-z])\d{1,2}[-/.]\d{4}\b|\b\d{1,2}[-/.]\d{1,2}[-/.]\d{3}(?!\d)|\b\d{4}[-/.]\d{1,2}[-/.]\d{1,2}\b/i

/** Reads the date layouts the demo can show, month first when ambiguous, as dateutil does. */
export function parseDate(s: string): string | null {
  const iso = s.match(/\b(\d{4})[-/.](\d{1,2})[-/.](\d{1,2})\b/)
  const num = s.match(/\b(\d{1,2})[-/.](\d{1,2})[-/.](\d{4})\b/)
  const mon = s.match(/\b([a-z]{3})[a-z]*[\s.,-]+(\d{1,2})[\s.,-]+(\d{4})\b/i)
  const dmon = s.match(/\b(\d{1,2})[\s.,-]+([a-z]{3})[a-z]*[\s.,-]+(\d{4})\b/i)
  let y: number, m: number, d: number
  if (iso) [y, m, d] = [+iso[1], +iso[2], +iso[3]]
  else if (num) [y, m, d] = +num[1] > 12 ? [+num[3], +num[2], +num[1]] : [+num[3], +num[1], +num[2]]
  else if (mon) [y, m, d] = [+mon[3], MONTHS.indexOf(mon[1].toLowerCase()) + 1, +mon[2]]
  else if (dmon) [y, m, d] = [+dmon[3], MONTHS.indexOf(dmon[2].toLowerCase()) + 1, +dmon[1]]
  else return s.match(PARTIAL) ? 'partial' : null
  const t = new Date(Date.UTC(y, m - 1, d))
  return t.getUTCMonth() === m - 1 && t.getUTCDate() === d ? `${y}-${m}-${d}` : null
}

export function scoreField(field: string, ocr: string, user: string): number {
  if (/dob|date/i.test(field)) {
    const [a, b] = [parseDate(ocr), parseDate(user)]
    return a && b ? (a === b && a !== 'partial' ? 100 : 0) : ratio(ocr, user)
  }
  if (/address/i.test(field)) return ratio(sortTokens(normalise(ocr)), sortTokens(normalise(user)))
  return ratio(normalise(ocr), normalise(user))
}

export type Verdict = 'PASS' | 'WARN' | 'FAIL'

export function verify(ocr: Record<string, string>, user: Record<string, string>) {
  const fields = Object.keys(user).map((key) => {
    const score = scoreField(key, ocr[key] ?? '', user[key])
    return { key, score, match: score >= 85 }
  })
  const average = fields.reduce((n, f) => n + f.score, 0) / (fields.length || 1)
  const verdict: Verdict = average >= 90 ? 'PASS' : average >= 70 ? 'WARN' : 'FAIL'
  return { fields, average, verdict }
}
