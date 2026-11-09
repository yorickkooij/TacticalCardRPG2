import type { Scenario } from '../../core/types';
import { STARTER_DECK } from '../decks';

/**
 * A neutral Volcano sits in the middle of a 5×5 board. Take it and keep it through
 * three of your turns, or wipe the other player off the board. Draw after 20 rounds.
 * The middle row and column belong to no quarter, so nobody can found next to the hill:
 * both players start equally far away from it.
 */
export const kingOfTheHill5x5: Scenario = {
  id: 'hill-5x5',
  name: 'King of the Hill 5×5',
  description: 'Capture the neutral Volcano in the centre and hold it for 3 turns, or eliminate your opponent.',
  width: 5,
  height: 5,
  playerNames: ['Red', 'Blue'],
  deck: STARTER_DECK,
  startingHand: [],
  tiles: [{ pos: { x: 2, y: 2 }, card: 'Volcano', owner: null }],
  start: { type: 'found', card: 'Village', exclusiveQuadrants: true },
  goals: {
    win: [{ type: 'holdTile', pos: { x: 2, y: 2 }, turns: 3 }, { type: 'eliminate' }],
    lose: [{ type: 'deckEmpty' }, { type: 'turnLimit', rounds: 20 }],
  },
};
