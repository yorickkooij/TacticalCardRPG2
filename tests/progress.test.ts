import { describe, expect, it } from 'vitest';
import { isUnlocked } from '../src/data/progress';

describe('scenario unlocks', () => {
  const ids = ['a', 'b', 'c', 'd'];
  const open = (cleared: string[]) => ids.map((_, i) => isUnlocked(ids, new Set(cleared), i));

  it('only the first scenario is open on a fresh save', () => {
    expect(open([])).toEqual([true, false, false, false]);
  });

  it('cleared scenarios and the one after them are open', () => {
    expect(open(['a', 'b'])).toEqual([true, true, true, false]);
  });
});
