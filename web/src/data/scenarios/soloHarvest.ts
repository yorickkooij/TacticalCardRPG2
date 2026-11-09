import type { Scenario } from '../../core/types';
import { STARTER_DECK } from '../decks';

/** Solo puzzle: grow a village that feeds itself. Reach 5 food per harvest within 10 rounds. */
export const soloHarvest: Scenario = {
  id: 'solo-harvest',
  name: 'Solo: Harvest festival',
  description: 'One player. Harvest 5 food in a single turn before round 10 ends.',
  width: 4,
  height: 4,
  playerNames: ['You'],
  deck: STARTER_DECK,
  startingHand: [],
  start: { type: 'found', card: 'Village' },
  goals: {
    win: [{ type: 'production', resource: 'food', amount: 5 }],
    lose: [{ type: 'deckEmpty' }, { type: 'turnLimit', rounds: 10 }],
  },
};
