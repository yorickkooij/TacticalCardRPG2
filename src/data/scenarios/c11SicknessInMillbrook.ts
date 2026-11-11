import type { Scenario } from '../../core/types';

/**
 * Campaign 11 (Act III opens). Millbrook, the next village up the valley, is sick; the
 * afflicted have turned on their neighbours. You start with a small garrison (Knight +
 * Archer) and few soldiers in the deck, so you heal between fights instead of replacing
 * the dead (a killed unit costs 1 AP more each time it is played again).
 * Teaches: healing. A tile heals its owner's units by its regen at the start of their turn:
 * Village 2, + Church 1, + Plague Doctor 1 (wherever it stands, so on the front line too).
 *
 * Map (K = Knight, S = Assassin, A = Archer):
 *   F    .  .  .         .  A(Fields)
 *   V KA M  .  KS(Forest) .  .
 *   W    .  .  .         .  KA(Village)
 */
export const c11SicknessInMillbrook: Scenario = {
  id: 'c11-sickness-in-millbrook',
  name: 'Sickness in Millbrook',
  description: 'The afflicted of Millbrook attack anyone who comes near. Your soldiers are few: let the Plague Doctor and a Church patch them up between fights.',
  story:
    'With the roads open, a rider comes down from Millbrook, the next village up the valley. He does not get far. He falls from his saddle with grey blotches on his skin, and he dies before he can say more than one word: plague.\n\n' +
    'At Millbrook the afflicted are waiting, hollow-eyed and feverish, and they attack anyone who comes near. Your garrison is small and no fresh recruits are coming.\n\n' +
    'A Plague Doctor rides with you, and swears that a Church and good care will keep your soldiers on their feet. Keep them alive. Every soldier you lose is hard to replace.',
  width: 6,
  height: 3,
  playerNames: ['You', 'The Afflicted'],
  idle: [2],
  startingResources: { food: 5, wood: 5, metal: 3, ap: 0 },
  deck: { Knight: 1, Archer: 1, Assassin: 1, Fields: 2, Road: 1, Forest: 1 },
  deckTop: ['PlagueDoctor', 'Fields', 'Church', 'Road', 'PlagueDoctor'],
  startingHand: [],
  tiles: [
    { pos: { x: 0, y: 1 }, card: 'Village', owner: 1, contents: ['Knight', 'Archer'] },
    { pos: { x: 0, y: 0 }, card: 'Fields', owner: 1, contents: ['Farmer'] },
    { pos: { x: 0, y: 2 }, card: 'Forest', owner: 1, contents: ['Lumberjack'] },
    { pos: { x: 1, y: 1 }, card: 'Volcano', owner: 1, contents: ['Miner'] },
    { pos: { x: 3, y: 1 }, card: 'Forest', owner: 2, contents: ['Knight', 'Assassin'] },
    { pos: { x: 5, y: 0 }, card: 'Fields', owner: 2, contents: ['Archer'] },
    { pos: { x: 5, y: 2 }, card: 'Village', owner: 2, contents: ['Knight', 'Archer'] },
  ],
  start: { type: 'immediate' },
  goals: {
    win: [{ type: 'eliminate', players: [1] }],
    lose: [{ type: 'turnLimit', days: 32, players: [1] }],
  },
};
