import type { Scenario } from '../../core/types';

/**
 * Campaign 12. The sickness is a curse, and the outcast Witch of the Fen knows it. She joins
 * you to clear the cursed villagers crowding the marsh hamlets.
 * Teaches: hits-all attacks. The Witch's curse hits every defender at once (ranged beats
 * melee: 2 × 2 = 4, enough for Townsfolk with 3 defense), and only her target strikes back.
 * Also: neutral tiles. The fen (neutral Lakes, no walls) is taken by attacking it with any unit.
 *
 * Map (T = cursed Townsfolk, ~ = neutral Lake):
 *   F . ~ . T(Fields)  .
 *   V M ~ . .          TTT(Village + Church)
 *   W . ~ . .          .
 *   . . ~ . TT(Forest) .
 */
export const c12TheWitchOfTheFen: Scenario = {
  id: 'c12-the-witch-of-the-fen',
  name: 'The Witch of the Fen',
  description: 'A witch from the marsh joins you. Her curse strikes every defender at once: perfect against crowds of cursed villagers.',
  story:
    'The Plague Doctor has seen many plagues, and this is not one of them. No fever takes a village in a single night, and no sickness makes a mother forget her own children.\n\n' +
    'The answer comes out of the fen: a woman the villagers drove away years ago and called a witch. She says it is a curse, and she has her own reasons for wanting it broken. Her magic strikes a whole crowd at once, and the marsh hamlets are crowded with the cursed.\n\n' +
    'The fen itself belongs to no one. Walk in and take it.',
  width: 6,
  height: 4,
  playerNames: ['You', 'The Afflicted'],
  idle: [2],
  startingResources: { food: 5, wood: 4, metal: 3, ap: 0 },
  deck: { Witch: 1, Archer: 1, PlagueDoctor: 1, Fields: 2, Road: 1, Forest: 1 },
  deckTop: ['Witch', 'Road', 'Fields', 'Knight'],
  startingHand: [],
  tiles: [
    { pos: { x: 0, y: 1 }, card: 'Village', owner: 1 },
    { pos: { x: 0, y: 0 }, card: 'Fields', owner: 1, contents: ['Farmer'] },
    { pos: { x: 0, y: 2 }, card: 'Forest', owner: 1, contents: ['Lumberjack'] },
    { pos: { x: 1, y: 1 }, card: 'Volcano', owner: 1, contents: ['Miner'] },
    { pos: { x: 2, y: 0 }, card: 'Lake', owner: null },
    { pos: { x: 2, y: 1 }, card: 'Lake', owner: null },
    { pos: { x: 2, y: 2 }, card: 'Lake', owner: null },
    { pos: { x: 2, y: 3 }, card: 'Lake', owner: null },
    { pos: { x: 4, y: 0 }, card: 'Fields', owner: 2, contents: ['Townsfolk'] },
    { pos: { x: 5, y: 1 }, card: 'Village', owner: 2, contents: ['Church', 'Townsfolk', 'Townsfolk', 'Townsfolk'] },
    { pos: { x: 4, y: 3 }, card: 'Forest', owner: 2, contents: ['Townsfolk', 'Townsfolk'] },
  ],
  start: { type: 'immediate' },
  goals: {
    win: [{ type: 'eliminate', players: [1] }],
    lose: [{ type: 'turnLimit', days: 28, players: [1] }],
  },
};
