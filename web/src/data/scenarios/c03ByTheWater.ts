import type { Scenario } from '../../core/types';

/**
 * Campaign 3. A second band of settlers founds their own Village by the coast.
 * Teaches: founding a settlement, water tiles, buildings and their slots / placement rules.
 * Solution: Fields + Farmer (3) + Ocean (1) + Harbour (2) = 6.
 */
export const c03ByTheWater: Scenario = {
  id: 'c03-by-the-water',
  name: 'By the Water',
  description: 'Found a Village on the coast. Fish the Ocean, build a Harbour, and harvest 6 food in one turn.',
  width: 4,
  height: 4,
  playerNames: ['You'],
  startingResources: { food: 3, wood: 3, metal: 0, ap: 0 },
  // opening: Fields, Farmer, Ocean; the Harbour comes with turn 2's free draw
  deck: { Fields: 1, Farmer: 1, Ocean: 1, Lake: 2, Harbour: 1, Forest: 1, Lumberjack: 1 },
  deckTop: ['Fields', 'Farmer', 'Ocean', 'Harbour'],
  startingHand: [],
  start: { type: 'found', card: 'Village', exclusiveQuadrants: false },
  goals: {
    win: [{ type: 'production', resource: 'food', amount: 6 }],
    lose: [{ type: 'turnLimit', rounds: 10 }],
  },
};
