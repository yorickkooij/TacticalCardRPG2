import type { Scenario } from '../../core/types';

/**
 * Test bench for combat: two Villages side by side, each already holding a full garrison,
 * and plenty of resources to recruit replacements. Red can attack on turn 1. Board positions
 * are preset, so the founding rules (quarters, settlement distance) don't apply.
 */
export const combatTest2x1: Scenario = {
  id: 'combat-test-2x1',
  name: 'Test: Combat 2×1',
  description: 'Two garrisoned Villages side by side. Attack straight away to try out fights and fortification.',
  width: 2,
  height: 1,
  playerNames: ['Red', 'Blue'],
  startingResources: { food: 20, wood: 20, metal: 20, ap: 0 },
  deck: {
    Knight: 4, Archer: 4, Assassin: 4, Farmer: 2, Castle: 1, Church: 1,
    King: 1, Queen: 1, Jester: 1, Witch: 2, PlagueDoctor: 1, Townsfolk: 1, Werewolf: 2, Vampire: 2,
  },
  startingHand: [],
  tiles: [
    { pos: { x: 0, y: 0 }, card: 'Village', owner: 1, contents: ['Knight', 'Archer', 'Assassin'] },
    { pos: { x: 1, y: 0 }, card: 'Village', owner: 2, contents: ['Knight', 'Archer', 'Farmer'] },
  ],
  start: { type: 'immediate' },
  goals: { win: [{ type: 'eliminate' }], lose: [{ type: 'deckEmpty' }] },
};
