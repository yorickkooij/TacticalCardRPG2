// Scenario registry. To add a scenario: create a file next to this one that exports a
// `Scenario` (see core/types.ts), then add it to SCENARIOS (the campaign, in order; see
// CAMPAIGN.md) or SANDBOX below.

import type { Scenario } from '../../core/types';
import { c01FirstFurrows } from './c01FirstFurrows';
import { c02Timber } from './c02Timber';
import { c03ByTheWater } from './c03ByTheWater';
import { c04IronInTheHills } from './c04IronInTheHills';
import { c05MarketDay } from './c05MarketDay';
import { c06StrangersOnTheRoad } from './c06StrangersOnTheRoad';
import { c07ArrowsFromTheRidge } from './c07ArrowsFromTheRidge';
import { c08KnivesInTheDark } from './c08KnivesInTheDark';
import { c09TheBanditKeep } from './c09TheBanditKeep';
import { c10ClearingTheRoads } from './c10ClearingTheRoads';
import { c11SicknessInMillbrook } from './c11SicknessInMillbrook';
import { c12TheWitchOfTheFen } from './c12TheWitchOfTheFen';
import { c13HowlsInTheForest } from './c13HowlsInTheForest';
import { c14TheCountOfRedPeak } from './c14TheCountOfRedPeak';
import { c15TheKingsRoad } from './c15TheKingsRoad';
import { c16ACourtInExile } from './c16ACourtInExile';
import { c17TheFoolsErrand } from './c17TheFoolsErrand';
import { c18TheLastBattle } from './c18TheLastBattle';
import { combatTest2x1 } from './combatTest2x1';
import { emptyBoard4x4 } from './emptyBoard4x4';
import { kingOfTheHill5x5 } from './kingOfTheHill5x5';

/** The campaign's four chapters, one per season (the season styles the scenario list). */
export const CHAPTERS = [
  { name: 'Act I: The Frontier', season: 'spring', scenarios: [c01FirstFurrows, c02Timber, c03ByTheWater, c04IronInTheHills, c05MarketDay] },
  { name: 'Act II: The Bandit Roads', season: 'summer', scenarios: [c06StrangersOnTheRoad, c07ArrowsFromTheRidge, c08KnivesInTheDark, c09TheBanditKeep, c10ClearingTheRoads] },
  { name: 'Act III: The Cursed Wood', season: 'autumn', scenarios: [c11SicknessInMillbrook, c12TheWitchOfTheFen, c13HowlsInTheForest, c14TheCountOfRedPeak] },
  { name: 'Act IV: The Crown', season: 'winter', scenarios: [c15TheKingsRoad, c16ACourtInExile, c17TheFoolsErrand, c18TheLastBattle] },
] as const;

/** The campaign, in play order: each unlocks the next. */
export const SCENARIOS: readonly Scenario[] = CHAPTERS.flatMap((c) => c.scenarios);

/** Free-play and test boards: always open, not part of progress. */
export const SANDBOX: readonly Scenario[] = [combatTest2x1, emptyBoard4x4, kingOfTheHill5x5];

// combat test bench while combat is being worked on; switch back to emptyBoard4x4 later
export const DEFAULT_SCENARIO = combatTest2x1;

export function getScenario(id: string): Scenario {
  const s = [...SCENARIOS, ...SANDBOX].find((x) => x.id === id);
  if (!s) throw new Error(`Unknown scenario: ${id}`);
  return s;
}
