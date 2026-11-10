import type { Scenario } from '../../core/types';

/**
 * Campaign 8. The bandits learned: their archers now hold the woods and their camp.
 * Teaches: stealth beats ranged (Assassin 3 × 2 = 6 kills an Archer, 4 defense), which closes
 * the triangle, and ally bonuses (Archer +1 with an Assassin, Knight +1 with an Archer,
 * Assassin +1 with a Knight). Sending a Knight at Archers gets it shot (8 damage, 6 defense).
 *
 * Map (A = Archer, K = Knight):
 *   F . . . AA(Forest) .
 *   V M . . .          .
 *   W . . . .          AK(Village)
 *   . . . . .          .
 * Intended line: two Assassins clear the wood; an Assassin and an Archer side by side take
 * the camp (Archer with ally bonus: 5 × 2 = 10 on the Knight), then break the walls (3).
 */
export const c08KnivesInTheDark: Scenario = {
  id: 'c08-knives-in-the-dark',
  name: 'Knives in the Dark',
  description: 'Bandit archers hold the woods. Arrows beat swords, but nobody can shoot what they cannot see: send Assassins.',
  story:
    'Now every bandit with a sword is a bandit with a bow. They have pulled back into the deep woods and the camp beyond, and anyone who walks up the path is shot full of holes before they see who shot them.\n\n' +
    'An archer has to see what he shoots. Some of your settlers have quiet feet and sharp knives, and no wish to explain where they learned to use them. Send them through the trees at night.\n\n' +
    'Steel, arrows and knives each beat one and lose to another. Send them together, and they cover for each other.',
  width: 6,
  height: 4,
  playerNames: ['You', 'Bandits'],
  idle: [2],
  startingResources: { food: 5, wood: 4, metal: 2, ap: 0 },
  deck: { Assassin: 1, Archer: 1, Knight: 1, Fields: 2, Road: 1, Forest: 1 },
  deckTop: ['Assassin', 'Fields', 'Assassin', 'Road', 'Archer', 'Fields'],
  startingHand: [],
  tiles: [
    { pos: { x: 0, y: 1 }, card: 'Village', owner: 1 },
    { pos: { x: 0, y: 0 }, card: 'Fields', owner: 1, contents: ['Farmer'] },
    { pos: { x: 0, y: 2 }, card: 'Forest', owner: 1, contents: ['Lumberjack'] },
    { pos: { x: 1, y: 1 }, card: 'Volcano', owner: 1, contents: ['Miner'] },
    { pos: { x: 4, y: 0 }, card: 'Forest', owner: 2, contents: ['Archer', 'Archer'] },
    { pos: { x: 5, y: 2 }, card: 'Village', owner: 2, contents: ['Archer', 'Knight'] },
  ],
  start: { type: 'immediate' },
  goals: {
    win: [{ type: 'eliminate', players: [1] }],
    lose: [{ type: 'turnLimit', days: 28, players: [1] }],
  },
};
