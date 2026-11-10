import type { Scenario } from '../../core/types';

/**
 * Campaign 4. Ploughs and axes need iron.
 * Teaches: Volcano and Mountains; Mountains hold nothing until a Road is built on them.
 * Solution: Mountains + Road + Miner (1 + 2 = 3) + Volcano (1), or Volcano + Miner (3) + Mountains.
 */
export const c04IronInTheHills: Scenario = {
  id: 'c04-iron-in-the-hills',
  name: 'Iron in the Hills',
  description: 'Tools need iron. Build a Road into the Mountains, send Miners, and harvest 4 metal in one turn.',
  story:
    'The ploughs are wearing thin and the axes are chipped. The smith has a forge, but nothing to put in it.\n\n' +
    "Old miners' tales speak of iron in the eastern hills, where a smoking mountain warms the stone. The slopes are too steep for a cart, so the Mountains need a Road before anyone can work them.",
  width: 5,
  height: 4,
  playerNames: ['You'],
  startingResources: { food: 2, wood: 2, metal: 0, ap: 0 },
  // opening: Mountains, Miner, Road, so the Miner can't go on the Mountains until the Road
  // is down; the Volcano comes with turn 2's free draw
  deck: { Mountains: 1, Volcano: 1, Road: 2, Miner: 2, Fields: 1 },
  deckTop: ['Mountains', 'Miner', 'Road', 'Volcano'],
  startingHand: [],
  tiles: [
    { pos: { x: 1, y: 1 }, card: 'Village', owner: 1 },
    { pos: { x: 0, y: 1 }, card: 'Fields', owner: 1, contents: ['Farmer'] },
    { pos: { x: 1, y: 2 }, card: 'Forest', owner: 1, contents: ['Lumberjack'] },
  ],
  noMovePhase: true,
  start: { type: 'immediate' },
  goals: {
    win: [{ type: 'production', resource: 'metal', amount: 4 }],
    lose: [{ type: 'turnLimit', days: 10 }],
  },
};
