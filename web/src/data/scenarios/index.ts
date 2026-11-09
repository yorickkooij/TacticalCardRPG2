// Scenario registry. To add a scenario: create a file next to this one that exports a
// `Scenario` (see core/types.ts), then add it to SCENARIOS (the campaign, in order; see
// CAMPAIGN.md) or SANDBOX below.

import type { Scenario } from '../../core/types';
import { c01FirstFurrows } from './c01FirstFurrows';
import { c02Timber } from './c02Timber';
import { c03ByTheWater } from './c03ByTheWater';
import { c04IronInTheHills } from './c04IronInTheHills';
import { c05MarketDay } from './c05MarketDay';
import { combatTest2x1 } from './combatTest2x1';
import { emptyBoard4x4 } from './emptyBoard4x4';
import { kingOfTheHill5x5 } from './kingOfTheHill5x5';

/** The campaign, in play order: each unlocks the next. */
export const SCENARIOS: readonly Scenario[] = [c01FirstFurrows, c02Timber, c03ByTheWater, c04IronInTheHills, c05MarketDay];

/** Free-play and test boards: always open, not part of progress. */
export const SANDBOX: readonly Scenario[] = [combatTest2x1, emptyBoard4x4, kingOfTheHill5x5];

// combat test bench while combat is being worked on; switch back to emptyBoard4x4 later
export const DEFAULT_SCENARIO = combatTest2x1;

export function getScenario(id: string): Scenario {
  const s = [...SCENARIOS, ...SANDBOX].find((x) => x.id === id);
  if (!s) throw new Error(`Unknown scenario: ${id}`);
  return s;
}
