// Deterministic PRNG so server and client render identical mock data.
export function mulberry32(seed: number) {
  let a = seed >>> 0
  return function () {
    a = (a + 0x6d2b79f5) >>> 0
    let t = a
    t = Math.imul(t ^ (t >>> 15), t | 1)
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61)
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

export type Rand = () => number

/** Approximately standard-normal using only arithmetic (Irwin–Hall, n=6). */
export const normal = (r: Rand) => (r() + r() + r() + r() + r() + r() - 3) / 0.7071

export const between = (r: Rand, min: number, max: number) => min + (max - min) * r()
export const intBetween = (r: Rand, min: number, max: number) => Math.floor(between(r, min, max + 1))
export const pick = <T,>(r: Rand, arr: readonly T[]) => arr[Math.floor(r() * arr.length)]
export const round = (n: number, d = 2) => Math.round(n * 10 ** d) / 10 ** d
