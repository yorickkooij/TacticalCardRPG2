import type { RngState } from './types';

/** mulberry32 — small, fast, good enough for games. Pure: returns the next state. */
export function nextFloat(rng: RngState): [number, RngState] {
  let t = (rng.seed + 0x6d2b79f5) | 0;
  const seed = t;
  t = Math.imul(t ^ (t >>> 15), t | 1);
  t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
  const value = ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  return [value, { seed }];
}

/** Integer in [0, maxExclusive). */
export function nextInt(rng: RngState, maxExclusive: number): [number, RngState] {
  const [f, next] = nextFloat(rng);
  return [Math.floor(f * maxExclusive), next];
}

export function createRng(seed: number): RngState {
  return { seed: seed | 0 };
}

/** Fisher–Yates shuffle driven by the game RNG. Returns the shuffled copy and the new RNG state. */
export function shuffle<T>(items: readonly T[], rng: RngState): [T[], RngState] {
  const result = [...items];
  let r = rng;
  for (let i = result.length - 1; i > 0; i--) {
    let j: number;
    [j, r] = nextInt(r, i + 1);
    [result[i], result[j]] = [result[j]!, result[i]!];
  }
  return [result, r];
}
