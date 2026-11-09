import type { Scenario } from '../../core/types';

/**
 * Campaign 2. Winter is coming and the Village needs wood.
 * Teaches: workers recruited straight onto their own land; extra draws cost AP.
 * Solution: Forest with 2 Lumberjacks (1 + 2×2 = 5) plus the Fields' wood, or
 * 2 Forests with a Lumberjack each.
 */
export const c02Timber: Scenario = {
  id: 'c02-timber',
  name: 'Timber',
  description: 'Winter is coming. Clear Forest, send in Lumberjacks, and harvest 6 wood in one turn.',
  width: 4,
  height: 3,
  playerNames: ['You'],
  startingResources: { food: 2, wood: 0, metal: 0, ap: 0 },
  // opening: Forest, Lumberjack, Fields; the second Lumberjack comes with turn 2's free draw
  deck: { Forest: 3, Lumberjack: 2, Fields: 1 },
  deckTop: ['Forest', 'Lumberjack', 'Fields', 'Lumberjack'],
  startingHand: [],
  tiles: [
    { pos: { x: 1, y: 1 }, card: 'Village', owner: 1 },
    { pos: { x: 0, y: 1 }, card: 'Fields', owner: 1, contents: ['Farmer'] },
  ],
  start: { type: 'immediate' },
  goals: {
    win: [{ type: 'production', resource: 'wood', amount: 6 }],
    lose: [{ type: 'turnLimit', rounds: 8 }],
  },
};
