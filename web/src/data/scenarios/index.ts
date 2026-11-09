// Scenario registry. To add a scenario: create a file next to this one that exports a
// `Scenario` (see core/types.ts), then add it to SCENARIOS below.

import type { Scenario } from '../../core/types';
import { combatTest2x1 } from './combatTest2x1';
import { emptyBoard4x4 } from './emptyBoard4x4';
import { kingOfTheHill5x5 } from './kingOfTheHill5x5';
import { soloHarvest } from './soloHarvest';

export const SCENARIOS: readonly Scenario[] = [combatTest2x1, emptyBoard4x4, kingOfTheHill5x5, soloHarvest];

// combat test bench while combat is being worked on; switch back to emptyBoard4x4 later
export const DEFAULT_SCENARIO = combatTest2x1;

export function getScenario(id: string): Scenario {
  const s = SCENARIOS.find((x) => x.id === id);
  if (!s) throw new Error(`Unknown scenario: ${id}`);
  return s;
}
