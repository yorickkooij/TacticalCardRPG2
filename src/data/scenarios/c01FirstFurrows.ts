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
    'The Grey Plague emptied the border provinces a generation ago. The fields went to thistle, the roads went to bramble, and the people who were left went south and never came back.\n\n' +
    'Now the Queen wants her borderlands back. She has made you her reeve and given you a cart of seed, a handful of settlers and a writ with her seal. The cart creaks to a halt in an empty valley. Only one Village still stands by the river, and its granary is bare.\n\n' +
    'The settlers are hungry and tired from the road. Before anything else, the soil must be turned.',
  width: 3,
  height: 3,
  playerNames: ['You'],
  startingResources: { food: 2, wood: 0, metal: 0, ap: 0 },
  // the opening hand is the whole solution
  deck: { Fields: 2, Farmer: 2 },
  deckTop: ['Fields', 'Farmer', 'Fields'],
  startingHand: [],
  tiles: [{ pos: { x: 1, y: 1 }, card: 'Village', owner: 1 }],
  noMovePhase: true,
  start: { type: 'immediate' },
  goals: {
    win: [{ type: 'production', resource: 'food', amount: 4 }],
    lose: [{ type: 'turnLimit', days: 8 }],
  },
};
