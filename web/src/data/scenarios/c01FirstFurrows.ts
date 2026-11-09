import type { Scenario } from '../../core/types';

/**
 * Campaign 1. The reeve's cart reaches an empty valley with one Village already standing.
 * Teaches: playing land next to your tiles, recruiting, the turn-start harvest.
 * Solution: Fields + Farmer on it (3 food) + one more Fields (1), or a Farmer in the Village.
 */
export const c01FirstFurrows: Scenario = {
  id: 'c01-first-furrows',
  name: 'First Furrows',
  description: 'The settlers are hungry. Plough Fields, put Farmers to work, and harvest 4 food in one turn.',
  story:
    "The reeve's cart creaks to a halt in an empty valley. A single Village stands by the river, its granary bare.\n\n" +
    'Winter is three moons off. Turn the soil, set the settlers to work, and fill the stores before the frost.',
  width: 3,
  height: 3,
  playerNames: ['You'],
  startingResources: { food: 2, wood: 0, metal: 0, ap: 0 },
  // the opening hand is the whole solution
  deck: { Fields: 2, Farmer: 2 },
  deckTop: ['Fields', 'Farmer', 'Fields'],
  startingHand: [],
  tiles: [{ pos: { x: 1, y: 1 }, card: 'Village', owner: 1 }],
  start: { type: 'immediate' },
  goals: {
    win: [{ type: 'production', resource: 'food', amount: 4 }],
    lose: [{ type: 'turnLimit', rounds: 8 }],
  },
};
