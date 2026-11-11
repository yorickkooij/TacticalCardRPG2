import type { Scenario } from '../../core/types';

/**
 * Campaign 15 (Act IV opens). The King was the Count's prisoner. With the curse lifted, a
 * Werewolf guards him, but a usurper has cut the valley in two with a line of outposts.
 * Bring the King home to the capital.
 * Teaches: the King. He gives every other unit on his tile +1 attack, so he is worth taking
 * into battle, but if he dies you lose (`unitDefeated: King`). He only gets hurt when he
 * strikes (the usurper's men are idle and only strike back).
 * Win: the King stands in the capital at (0,2) (`units` with `at`).
 *
 * Map (usurper line in column 3; capital C, King's hamlet H):
 *   .  . . A(Mountains + Road) . . .
 *   F  . . K(Fields)            . . M
 *   C  . . KA(Village + Castle) . . H(King + Werewolf)
 *   W  . . SK(Forest)           . . .
 *   .  . . A(Lake)              . . .
 * The Fields Knight is the weak spot: one Archer shot (8 vs 6 defense).
 */
export const c15TheKingsRoad: Scenario = {
  id: 'c15-the-kings-road',
  name: "The King's Road",
  description: "The King is free, but a usurper's outposts stand between him and the capital. Break through and bring him home alive.",
  story:
    'The Count is dust and the curse is broken. In the castle dungeon you find the King, thin but alive. Beside him stands one of the werewolves, a man again, who swears to guard the King for the rest of his days.\n\n' +
    'But while the King sat in chains, someone else took his crown. A usurper has drawn a line of outposts across the valley, between the King and his capital.\n\n' +
    'Bring the King home. He fights like a lion and every soldier beside him fights harder, but if he falls, everything you fought for falls with him.',
  width: 7,
  height: 5,
  playerNames: ['You', 'The Usurper'],
  idle: [2],
  startingResources: { food: 6, wood: 6, metal: 6, ap: 0 },
  deck: { Archer: 1, Knight: 2, Assassin: 1, Witch: 1, PlagueDoctor: 1, Fields: 2, Road: 2 },
  deckTop: ['Road', 'Fields', 'Archer', 'Werewolf', 'Fields', 'Road'],
  startingHand: [],
  tiles: [
    // the capital
    { pos: { x: 0, y: 2 }, card: 'Village', owner: 1 },
    { pos: { x: 0, y: 1 }, card: 'Fields', owner: 1, contents: ['Farmer'] },
    { pos: { x: 0, y: 3 }, card: 'Forest', owner: 1, contents: ['Lumberjack'] },
    // the King's hamlet
    { pos: { x: 6, y: 2 }, card: 'Village', owner: 1, contents: ['King', 'Werewolf'] },
    { pos: { x: 6, y: 1 }, card: 'Volcano', owner: 1, contents: ['Miner'] },
    // the usurper's line
    { pos: { x: 3, y: 0 }, card: 'Mountains', owner: 2, contents: ['Road', 'Archer'] },
    { pos: { x: 3, y: 1 }, card: 'Fields', owner: 2, contents: ['Knight'] },
    { pos: { x: 3, y: 2 }, card: 'Village', owner: 2, contents: ['Castle', 'Knight', 'Archer'] },
    { pos: { x: 3, y: 3 }, card: 'Forest', owner: 2, contents: ['Assassin', 'Knight'] },
    { pos: { x: 3, y: 4 }, card: 'Lake', owner: 2, contents: ['Archer'] },
  ],
  start: { type: 'immediate' },
  goals: {
    win: [{ type: 'units', count: 1, card: 'King', at: { x: 0, y: 2 }, players: [1] }],
    lose: [
      { type: 'unitDefeated', card: 'King', players: [1] },
      { type: 'turnLimit', days: 32, players: [1] },
    ],
  },
};
