/** Two particles that only agreed on answers beforehand. Each has an answer for two questions.
 *  Same witness as src/chsh_experiment.py: S = AB + AB' + A'B - A'B'. */
export type Plan = [l1: boolean, l2: boolean, r1: boolean, r2: boolean]
export const PAIRS = [
  { l: 0, r: 2, wantSame: true }, { l: 0, r: 3, wantSame: true },
  { l: 1, r: 2, wantSame: true }, { l: 1, r: 3, wantSame: false },
] as const
export const planPairs = (p: Plan) => PAIRS.map((q) => (p[q.l] === p[q.r]) === q.wantSame)
export const planScore = (p: Plan) => planPairs(p).reduce((n, won) => n + (won ? 1 : -1), 0)
export const planId = (p: Plan) => p.reduce((n, on, i) => n + (on ? 1 << i : 0), 0)
export const planOf = (id: number) => [0, 1, 2, 3].map((i) => Boolean(id & (1 << i))) as Plan
