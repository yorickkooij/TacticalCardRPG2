import type { Scenario } from '../../core/types';

/**
 * Campaign 5 (end of Act I). The valley is fed; now it needs to grow busy.
 * Teaches: AP buildings and units; a small deck that runs out.
 * Solution: Village 3 + Town Square 1 + Inn 1 (in the slot the Square adds) + 2 Townsfolk
 * + a second Inn on the Fields or Forest = 8.
 */
export const c05MarketDay: Scenario = {
  id: 'c05-market-day',
  name: 'Market Day',
  description: 'Bring the village to life with an Inn, a Town Square and Townsfolk. Harvest 8 time in one day before your deck runs dry.',
  story:
    "A year on, the valley feeds itself. Smoke rises from the chimneys, children chase geese along the river, and the Queen's tax collector has sent you a letter that is almost friendly.\n\n" +
    'But a village that only farms stays small. Travellers need an Inn, traders need a Town Square, and both need busy Townsfolk. Today is the first market day in a generation. Make it one the valley talks about.\n\n' +
    'Your stores are limited, so spend them well. When the cart is empty, the day is over.',
  width: 5,
  height: 4,
  playerNames: ['You'],
  startingResources: { food: 3, wood: 3, metal: 1, ap: 0 },
  deck: { TownSquare: 1, Inn: 2, Townsfolk: 3, Fields: 2, Farmer: 1, Forest: 1, Lumberjack: 1 },
  startingHand: [],
  tiles: [
    { pos: { x: 2, y: 1 }, card: 'Village', owner: 1 },
    { pos: { x: 1, y: 1 }, card: 'Fields', owner: 1, contents: ['Farmer'] },
    { pos: { x: 3, y: 1 }, card: 'Forest', owner: 1, contents: ['Lumberjack'] },
  ],
  noMovePhase: true,
  start: { type: 'immediate' },
  goals: {
    win: [{ type: 'production', resource: 'ap', amount: 8 }],
    lose: [{ type: 'deckEmpty' }, { type: 'turnLimit', days: 12 }],
  },
};
