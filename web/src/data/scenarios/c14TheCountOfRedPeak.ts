import type { Scenario } from '../../core/types';

/**
 * Campaign 14 (end of Act III). Behind the curse: the Count, a Vampire (stealth 6/5) in a
 * keep on Red Peak (Mountains + Road + Castle: walls 5, every defender +1 attack).
 * Teaches: regeneration. The Vampire heals fully at the end of every turn, so chipping at
 * it does nothing: it has to die within one of your turns. Melee beats stealth: a Knight
 * deals 3 × 2 = 6 and kills it in one blow (and dies to its 7 back). The keep is reached
 * over Mountains (travel 3, no room for units without a Road), so Roads matter.
 * The Count dying ends the game (the enemy's `unitDefeated: Vampire`). He is played by the
 * greedy computer (`ai`): his thralls and wolves strike out, and he guards himself.
 *
 * Map (^ = neutral Mountains, Th = thralls, Townsfolk + Assassin):
 *   . . . . W(Forest) . .
 *   F . . . .         ^ .
 *   V M . Th(Village) . . Count + Werewolf (Mountains keep)
 *   W . . . .         ^ .
 *   . . . . S(Fields) . .
 */
export const c14TheCountOfRedPeak: Scenario = {
  id: 'c14-the-count-of-red-peak',
  name: 'The Count of Red Peak',
  description: 'The Count of Red Peak is behind the curse. His wounds close at the end of every turn: strike him down in one go.',
  story:
    'The trail of the curse leads to Red Peak, a crag of red stone where an old castle hangs over the valley. Its lord, the Count, has not been seen by daylight in a hundred years. The Witch says he cast the curse, and that the King, who rode north to find its source, never came back from his gate.\n\n' +
    'The Count does not die like other men. Every wound you give him has closed by nightfall, so chipping at him is useless: break through and kill him in a single assault.\n\n' +
    'His thralls and wolves will not wait for you to come. Red Peak is steep, so build your Roads before you march.',
  width: 7,
  height: 5,
  playerNames: ['You', 'The Count'],
  ai: { 2: 'greedy' },
  startingResources: { food: 6, wood: 6, metal: 6, ap: 0 },
  deck: { Knight: 1, Archer: 1, Assassin: 1, Witch: 1, PlagueDoctor: 1, Fields: 2, Road: 2, Forest: 1, Church: 1 },
  deckTop: ['Knight', 'Road', 'Fields'],
  startingHand: [],
  tiles: [
    { pos: { x: 0, y: 2 }, card: 'Village', owner: 1 },
    { pos: { x: 0, y: 1 }, card: 'Fields', owner: 1, contents: ['Farmer'] },
    { pos: { x: 0, y: 3 }, card: 'Forest', owner: 1, contents: ['Lumberjack'] },
    { pos: { x: 1, y: 2 }, card: 'Volcano', owner: 1, contents: ['Miner'] },
    { pos: { x: 5, y: 1 }, card: 'Mountains', owner: null },
    { pos: { x: 5, y: 3 }, card: 'Mountains', owner: null },
    { pos: { x: 4, y: 0 }, card: 'Forest', owner: 2, contents: ['Werewolf'] },
    { pos: { x: 3, y: 2 }, card: 'Village', owner: 2, contents: ['Townsfolk', 'Assassin'] },
    { pos: { x: 4, y: 4 }, card: 'Fields', owner: 2, contents: ['Assassin'] },
    { pos: { x: 6, y: 2 }, card: 'Mountains', owner: 2, contents: ['Road', 'Castle', 'Vampire', 'Werewolf'] },
  ],
  start: { type: 'immediate' },
  goals: {
    win: [{ type: 'eliminate', players: [1] }],
    lose: [
      { type: 'unitDefeated', card: 'Vampire', players: [2] },
      { type: 'turnLimit', days: 36, players: [1] },
    ],
  },
};
