/** Helpers for figures that scroll plays. `t` counts steps: at 2 the third step is in place. */
export const clamp01 = (n: number) => Math.max(0, Math.min(1, n))
/** How far `t` has got from `a` to `b`, from 0 to 1. */
export const seg = (t: number, a: number, b: number) => clamp01((t - a) / (b - a))
export const lerp = (a: number, b: number, k: number) => a + (b - a) * k
export const ease = (k: number) => k * k * (3 - 2 * k)
/** A repeatable random number for a point, so a dot keeps its choice from frame to frame. */
export const grain = (x: number, y: number) => {
  const n = Math.sin(x * 12.9898 + y * 78.233) * 43758.5453
  return n - Math.floor(n)
}
