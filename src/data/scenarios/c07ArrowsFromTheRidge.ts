import type { Scenario } from '../../core/types';

/**
 * Campaign 7. The bandits have armoured up and hold the Volcano ridge with Knights.
 * Teaches: ranged beats melee. An Archer deals 4 × 2 = 8 to a Knight (6 defense) and takes
 * only 3 back; your own Knight needs two hits for one of theirs. Walls (Volcano: 2) only
 * take hits once every defender is gone.
 *
 * Map (K = bandit Knights):
 *   F . . K .
 *   V . . . KK (Volcano)
 *   W . . . .
 * Intended line: reach (3,1) (Fields + Road = room for 2), two Archers kill both Knights on
 * the Volcano in one battle, then break its walls the next turn. (3,1) also borders the
 * lone Knight at (3,0).
 */
export const c07ArrowsFromTheRidge: Scenario = {
  id: 'c07-arrows-from-the-ridge',
  name: 'Arrows from the Ridge',
  description: 'Armoured bandits hold the ridge. Knights shrug off swords, but not arrows: bring Archers.',
  story:
    'The bandits learn fast. The survivors fled to the volcanic ridge, stripped the armour from dead soldiers, and now sit behind the warm black rock in plate.\n\n' +
    'Swords ring off their breastplates. Your Knights would need two blows for every one of theirs. But a well-aimed arrow finds the gaps in any armour, and the ridge has no roof. Bring Archers.',
  width: 5,
  height: 3,
  playerNames: ['You', 'Bandits'],
  idle: [2],
  startingResources: { food: 4, wood: 4, metal: 2, ap: 0 },
  deck: { Archer: 1, Knight: 1, Fields: 1, Road: 1, Forest: 1 },
  deckTop: ['Archer', 'Fields', 'Fields', 'Archer', 'Road'],
  startingHand: [],
  tiles: [
    { pos: { x: 0, y: 1 }, card: 'Village', owner: 1 },
    { pos: { x: 0, y: 0 }, card: 'Fields', owner: 1, contents: ['Farmer'] },
    { pos: { x: 0, y: 2 }, card: 'Forest', owner: 1, contents: ['Lumberjack'] },
    { pos: { x: 3, y: 0 }, card: 'Fields', owner: 2, contents: ['Knight'] },
    { pos: { x: 4, y: 1 }, card: 'Volcano', owner: 2, contents: ['Knight', 'Knight'] },
  ],
  start: { type: 'immediate' },
  goals: {
    win: [{ type: 'eliminate', players: [1] }],
    lose: [{ type: 'turnLimit', days: 24, players: [1] }],
  },
};
