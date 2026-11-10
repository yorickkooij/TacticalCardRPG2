import type { Scenario } from '../../core/types';

/**
 * Campaign 18 (finale). Two full armies on a 9×7 field: your court in the west, the
 * usurper's in the east. Every card in the game is in play.
 * Win: the usurper's King dies (his `unitDefeated: King`) or every usurper tile is taken.
 * Lose: your King dies, your deck runs out, or day 48 ends.
 *
 * The usurper is played by the greedy computer (`ai`), so his army fights back and marches on you.
 *
 * His King sits in a City with Castle and Church (walls 8, heals 4) beside his Queen: 9
 * defense +2 = 11. Two Archer shots kill him (4 × 2 = 8 each, more with allies and your
 * King on the attacking tile); your Queen beside them keeps them alive (+1 / +2 defense).
 *
 * Map (^ = neutral Mountains, ~ = neutral Lake):
 *   x:  0      1        2 3 4 5        6              7        8
 *   y0  Lake+H .        . . . .        A(Mtn+Road)    .        .
 *   y1  F      .        . . ^ .        .              .        .
 *   y2  .      WW(Fst)  . . . S(F)     .              WW(Fst)  .
 *   y3  CITY   KN(Vol)  . . ~ .        KK(F+Road)     .        USURPER CITY
 *   y4  .      SA(F+R)  . . . A(F)     .              VA(Vil)  .
 *   y5  W      .        . . ^ .        .              .        .
 *   y6  .      .        . . . .        S(Mtn+Road)    .        .
 */
export const c18TheLastBattle: Scenario = {
  id: 'c18-the-last-battle',
  name: 'The Last Battle',
  description: "The finale. Your court against the usurper's army. Strike down his King and keep yours alive.",
  story:
    "The usurper is done waiting. His army marches out of the old city: knights, archers, assassins and, under a dark banner, another of the Count's kind. He has a king of his own now, with a queen and a crown he forged himself.\n\n" +
    'Your court marches to meet him: the King and Queen, the Witch of the Fen, the wolves of the forest and, against all good sense, a vampire who has decided that a living king is better for business than a dead one.\n\n' +
    'Everything you built in this valley comes down to this field. Strike down the false king, and keep the true one alive.',
  width: 9,
  height: 7,
  playerNames: ['You', 'The Usurper'],
  ai: { 2: 'greedy' },
  startingResources: { food: 10, wood: 10, metal: 10, ap: 0 },
  deck: {
    Knight: 2, Archer: 2, Assassin: 2, Witch: 1, Werewolf: 1, PlagueDoctor: 1, Vampire: 1, Townsfolk: 1,
    Fields: 3, Road: 3, Forest: 1, Castle: 1, Church: 1, TownSquare: 1, Inn: 1,
  },
  startingHand: [],
  tiles: [
    // your court
    { pos: { x: 0, y: 3 }, card: 'City', owner: 1, contents: ['Castle', 'Church', 'King', 'Queen', 'Jester', 'Knight', 'Archer', 'Witch'] },
    { pos: { x: 0, y: 0 }, card: 'Lake', owner: 1, contents: ['Harbour'] },
    { pos: { x: 0, y: 1 }, card: 'Fields', owner: 1, contents: ['Farmer'] },
    { pos: { x: 0, y: 5 }, card: 'Forest', owner: 1, contents: ['Lumberjack'] },
    { pos: { x: 1, y: 2 }, card: 'Forest', owner: 1, contents: ['Werewolf', 'Werewolf'] },
    { pos: { x: 1, y: 3 }, card: 'Volcano', owner: 1, contents: ['Miner', 'Knight'] },
    { pos: { x: 1, y: 4 }, card: 'Fields', owner: 1, contents: ['Road', 'Assassin', 'Archer'] },
    // no man's land
    { pos: { x: 4, y: 1 }, card: 'Mountains', owner: null },
    { pos: { x: 4, y: 3 }, card: 'Lake', owner: null },
    { pos: { x: 4, y: 5 }, card: 'Mountains', owner: null },
    // the usurper's army
    { pos: { x: 8, y: 3 }, card: 'City', owner: 2, contents: ['Castle', 'Church', 'King', 'Queen', 'Knight', 'Archer', 'Assassin', 'Witch'] },
    { pos: { x: 7, y: 2 }, card: 'Forest', owner: 2, contents: ['Werewolf', 'Werewolf'] },
    { pos: { x: 7, y: 4 }, card: 'Village', owner: 2, contents: ['Vampire', 'Archer'] },
    { pos: { x: 6, y: 3 }, card: 'Fields', owner: 2, contents: ['Road', 'Knight', 'Knight'] },
    { pos: { x: 6, y: 0 }, card: 'Mountains', owner: 2, contents: ['Road', 'Archer'] },
    { pos: { x: 6, y: 6 }, card: 'Mountains', owner: 2, contents: ['Road', 'Assassin'] },
    { pos: { x: 5, y: 2 }, card: 'Fields', owner: 2, contents: ['Assassin'] },
    { pos: { x: 5, y: 4 }, card: 'Fields', owner: 2, contents: ['Archer'] },
  ],
  start: { type: 'immediate' },
  goals: {
    win: [{ type: 'eliminate', players: [1] }],
    lose: [
      { type: 'unitDefeated', card: 'King' },
      { type: 'deckEmpty', players: [1] },
      { type: 'turnLimit', days: 48, players: [1] },
    ],
  },
};
