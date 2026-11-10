import type { Scenario } from '../../core/types';

/**
 * Campaign 10 (Act II exam). Nothing new: every bandit camp left in the valley, a shuffled
 * deck, and a time limit. Camps mix all three fighting types, one sits on Mountains
 * (walls 2, costly to reach) and the chief's hall has a Castle. The bandits are played by the
 * random computer (`ai`): they attack and recruit, but without a plan.
 *
 * Map:
 *   . . . A . . .
 *   F . . . . A(Mountains + Road) .
 *   V M . . . . .
 *   W . . . . . KAS(Village + Castle)
 *   . . . KS(Forest) . . .
 */
export const c10ClearingTheRoads: Scenario = {
  id: 'c10-clearing-the-roads',
  name: 'Clearing the Roads',
  description: 'Act II finale. Wipe out every bandit camp in the valley within 32 days, with whatever your deck gives you.',
  story:
    'The chief is in chains, but his captains are not. They have scattered across the valley: one in the hills, one in the woods, and one in a fortified hall that calls itself the new keep.\n\n' +
    'They no longer wait behind their walls. They raid, they recruit, and they strike wherever they see weakness. The traders will not come back until every camp is gone, and the season is short. Take whatever soldiers the muster gives you and clear the roads for good.',
  width: 7,
  height: 5,
  playerNames: ['You', 'Bandits'],
  ai: { 2: 'random' },
  startingResources: { food: 6, wood: 6, metal: 4, ap: 0 },
  deck: { Knight: 3, Archer: 3, Assassin: 3, Castle: 1, Fields: 4, Road: 3, Forest: 2, Inn: 1 },
  startingHand: [],
  tiles: [
    { pos: { x: 0, y: 2 }, card: 'Village', owner: 1 },
    { pos: { x: 0, y: 1 }, card: 'Fields', owner: 1, contents: ['Farmer'] },
    { pos: { x: 0, y: 3 }, card: 'Forest', owner: 1, contents: ['Lumberjack'] },
    { pos: { x: 1, y: 2 }, card: 'Volcano', owner: 1, contents: ['Miner'] },
    { pos: { x: 3, y: 0 }, card: 'Fields', owner: 2, contents: ['Archer'] },
    { pos: { x: 5, y: 1 }, card: 'Mountains', owner: 2, contents: ['Road', 'Archer'] },
    { pos: { x: 3, y: 4 }, card: 'Forest', owner: 2, contents: ['Knight', 'Assassin'] },
    { pos: { x: 6, y: 3 }, card: 'Village', owner: 2, contents: ['Castle', 'Knight', 'Archer', 'Assassin'] },
  ],
  start: { type: 'immediate' },
  goals: {
    win: [{ type: 'eliminate', players: [1] }],
    lose: [{ type: 'deckEmpty', players: [1] }, { type: 'turnLimit', days: 32, players: [1] }],
  },
};
