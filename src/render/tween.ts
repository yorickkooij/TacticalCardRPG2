import type { Ticker } from 'pixi.js';

export const easeOutCubic = (t: number) => 1 - (1 - t) ** 3;
export const easeInCubic = (t: number) => t ** 3;
export const easeOutBack = (t: number) => {
  const c1 = 1.70158;
  const c3 = c1 + 1;
  return 1 + c3 * (t - 1) ** 3 + c1 * (t - 1) ** 2;
};

/** Run `update(progress)` every frame for `seconds`; resolves when finished. */
export function tween(ticker: Ticker, seconds: number, update: (t: number) => void): Promise<void> {
  return new Promise((resolve) => {
    let elapsed = 0;
    const step = (t: Ticker) => {
      elapsed += t.deltaMS / 1000;
      const p = Math.min(1, elapsed / seconds);
      update(p);
      if (p >= 1) {
        ticker.remove(step);
        resolve();
      }
    };
    ticker.add(step);
  });
}

export const wait = (ticker: Ticker, seconds: number) => tween(ticker, seconds, () => {});
