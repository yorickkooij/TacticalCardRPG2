import type { Scenario } from '../../core/types';

/**
 * Campaign 17. War costs orders, and orders cost AP. A court jester keeps the royals in good
 * spirits, and good spirits get things done.
 * Teaches: the Jester, 1 AP with a Queen on his tile and 1 more with a King. Follows the
 * Jester rule: the King is on the board from the start and the Queen is in the deck.
 * Win: harvest 10 AP in one turn. Solution: City 5 + two Jesters beside King and Queen
 * (2 each) + Town Square 1 = 10; Inns and Townsfolk in a second settlement work too.
 */
export const c17TheFoolsErrand: Scenario = {
  id: 'c17-the-fools-errand',
  name: "The Fool's Errand",
  description: 'Jesters work hardest for an audience of royals. Harvest 10 time in one day to fund the war.',
  story:
    "An army runs on orders, and orders need messengers, clerks and cooks, all of whom want paying. The treasury is empty and the King's temper is short.\n\n" +
    'A travelling fool offers a remedy. A cheerful court, he says, is a busy court: put jesters beside the King and Queen, and the whole capital works twice as hard. It sounds like nonsense. But the King laughed for the first time in a year, and suddenly everyone wants to be useful.\n\n' +
    'Fill the war chest. The usurper will not wait forever.',
  width: 5,
  height: 4,
  playerNames: ['You'],
  startingResources: { food: 5, wood: 5, metal: 3, ap: 0 },
  deck: { Jester: 1, Townsfolk: 2, Inn: 1, School: 1, Fields: 1, Village: 1 },
  deckTop: ['Jester', 'Queen', 'TownSquare'],
  startingHand: [],
  tiles: [
    { pos: { x: 2, y: 1 }, card: 'City', owner: 1, contents: ['King'] },
    { pos: { x: 1, y: 1 }, card: 'Fields', owner: 1, contents: ['Farmer'] },
    { pos: { x: 3, y: 1 }, card: 'Forest', owner: 1, contents: ['Lumberjack'] },
    { pos: { x: 2, y: 2 }, card: 'Volcano', owner: 1, contents: ['Miner'] },
  ],
  start: { type: 'immediate' },
  goals: {
    win: [{ type: 'production', resource: 'ap', amount: 10 }],
    lose: [{ type: 'turnLimit', days: 10 }],
  },
};
