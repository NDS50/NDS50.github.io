/** Closed form of the circuit in quantum-pharma-simulation: H on q0, CNOT to q1, each gate
 *  followed by depolarising noise (src/noise_comparison.py), read by src/chsh_experiment.py. */
export const OUTCOMES = ['00', '01', '10', '11'] as const

/** Probability of each two-bit outcome. Noise on H cancels out in this basis. */
export function outcomeProbabilities(cnotNoise: number): [number, number, number, number] {
  const wrong = cnotNoise / 4
  const right = (1 - cnotNoise) / 2 + wrong
  return [right, wrong, wrong, right]
}

/** CHSH witness at measurement angle `theta`. Above 2 no classical model explains the data. */
export function chsh(hNoise: number, cnotNoise: number, theta = Math.PI / 4): number {
  const zz = 1 - cnotNoise
  const xx = (1 - cnotNoise) * (1 - hNoise)
  return (Math.cos(theta) + Math.sin(theta)) * (zz + xx)
}

/** The CNOT noise that gives this score, with everything else as it is. */
export const noiseFor = (score: number, hNoise: number) => 1 - score / (Math.SQRT2 * (2 - hNoise))

/** Small seeded generator, so a run can be repeated and server and client agree. */
export function rng(seed: number) {
  let a = seed >>> 0
  return () => {
    a = (a + 0x6d2b79f5) >>> 0
    let t = Math.imul(a ^ (a >>> 15), a | 1)
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61)
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

export function sample(p: readonly number[], shots: number, seed: number): number[] {
  const next = rng(seed)
  return Array.from({ length: shots }, () => {
    let r = next()
    for (let k = 0; k < p.length - 1; k++) if ((r -= p[k]) < 0) return k
    return p.length - 1
  })
}

/** Measured pairs that keep their luck as the noise changes, so raising it can only break more of them. */
export type Pair = { bit: 0 | 1; luck: number }
export function pairs(n: number, seed: number): Pair[] {
  const next = rng(seed)
  return Array.from({ length: n }, () => ({ bit: next() < 0.5 ? 0 : 1, luck: next() }))
}
/** Both halves of the two wrong outcomes together: a pair disagrees this often. */
export const splitChance = (cnotNoise: number) => cnotNoise / 2
export const isSplit = (p: Pair, cnotNoise: number) => p.luck < splitChance(cnotNoise)
