import type { Scenario } from '../../core/types';

/**
 * Campaign 6 (Act II opens). Bandits have taken two farms at the end of the valley.
 * Teaches: units walk only over your own land (Roads make it cheaper), attacking a
 * neighbouring tile, capturing it. The bandits are idle: they only defend.
 *
 * Map (B = bandit Fields with Townsfolk, melee 2/3):
 *   F . . . B
 *   V . . . .
 *   W . . . B
 * Intended line: build land along the middle row to (4,1), walk a Knight there and attack
 * each farm in turn. Knight 3 attack kills Townsfolk (3 defense); Fields have no walls.
 */
export const c06StrangersOnTheRoad: Scenario = {
  id: 'c06-strangers-on-the-road',
  name: 'Strangers on the Road',
  description: 'Bandits hold the farms at the end of the valley. Build a way there, march a Knight over and drive them out.',
  story:
    'The first traders to come up the valley road arrive with empty carts and bloody noses. Bandits, they say: deserters and outlaws who took the two farms at the end of the valley and charge a toll in silver and teeth.\n\n' +
    "The settlers are no soldiers. But the Queen's writ lets you raise men-at-arms, and one Knight in good armour is worth a dozen frightened farmers. Build a way to the farms and show the bandits that the valley has a law again.",
  width: 5,
  height: 3,
  playerNames: ['You', 'Bandits'],
  idle: [2],
  startingResources: { food: 4, wood: 2, metal: 4, ap: 0 },
  deck: { Fields: 2, Road: 1, Knight: 1, Forest: 1 },
  deckTop: ['Knight', 'Fields', 'Fields', 'Road', 'Fields'],
  startingHand: [],
  tiles: [
    { pos: { x: 0, y: 1 }, card: 'Village', owner: 1 },
    { pos: { x: 0, y: 0 }, card: 'Fields', owner: 1, contents: ['Farmer'] },
    { pos: { x: 0, y: 2 }, card: 'Forest', owner: 1, contents: ['Lumberjack'] },
    { pos: { x: 4, y: 0 }, card: 'Fields', owner: 2, contents: ['Townsfolk'] },
    { pos: { x: 4, y: 2 }, card: 'Fields', owner: 2, contents: ['Townsfolk'] },
  ],
  start: { type: 'immediate' },
  goals: {
    win: [{ type: 'eliminate', players: [1] }],
    lose: [{ type: 'turnLimit', days: 24, players: [1] }],
  },
};
