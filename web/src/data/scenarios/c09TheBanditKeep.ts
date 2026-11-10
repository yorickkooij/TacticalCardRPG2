import type { Scenario } from '../../core/types';

/**
 * Campaign 9. The bandit chief sits in a walled keep: Village + Castle, 6 walls, every
 * defender +1 attack, and the Village heals 2 a turn.
 * Teaches: fortifications and wearing a tile down over several turns (damage is permanent,
 * but the owner heals by the tile's regen), attacking one tile from several sides.
 *
 * Map (T = Townsfolk outpost, keep = Knight + Archer + Assassin, woods = Archer + Knight):
 *   . . . T . .
 *   F . . . . .
 *   V M . . . keep
 *   W . . . . .
 *   . . . . woods .
 * Intended line: build up to two or three tiles around the keep ((4,2), (5,1), (5,3)), kill
 * its three defenders with the matching types in one turn, break the walls over the next,
 * then hold it.
 */
export const c09TheBanditKeep: Scenario = {
  id: 'c09-the-bandit-keep',
  name: 'The Bandit Keep',
  description: "Take the bandit chief's walled keep and hold it for 2 turns. Walls don't fall in a day: attack from several sides.",
  story:
    'With his camps gone, the bandit chief has shut himself up in the old border keep. Its walls were built to stop armies, and his best fighters stand behind them: Knight, Archer and Assassin side by side.\n\n' +
    "No keep falls in a day. Every blow you land stays landed, but the chief's men patch the walls and bind their wounds every night. Close in from several sides, strike hard, and keep striking until the gate is yours. Then hold it, so the whole valley sees that the chief has fallen.",
  width: 6,
  height: 5,
  playerNames: ['You', 'Bandits'],
  idle: [2],
  startingResources: { food: 6, wood: 6, metal: 6, ap: 0 },
  deck: { Knight: 1, Archer: 1, Assassin: 1, Fields: 2, Road: 2, Forest: 1 },
  deckTop: ['Knight', 'Archer', 'Assassin', 'Fields', 'Road', 'Castle'],
  startingHand: [],
  tiles: [
    { pos: { x: 0, y: 2 }, card: 'Village', owner: 1 },
    { pos: { x: 0, y: 1 }, card: 'Fields', owner: 1, contents: ['Farmer'] },
    { pos: { x: 0, y: 3 }, card: 'Forest', owner: 1, contents: ['Lumberjack'] },
    { pos: { x: 1, y: 2 }, card: 'Volcano', owner: 1, contents: ['Miner'] },
    { pos: { x: 3, y: 0 }, card: 'Fields', owner: 2, contents: ['Townsfolk'] },
    { pos: { x: 5, y: 2 }, card: 'Village', owner: 2, contents: ['Castle', 'Knight', 'Archer', 'Assassin'] },
    { pos: { x: 4, y: 4 }, card: 'Forest', owner: 2, contents: ['Archer', 'Knight'] },
  ],
  start: { type: 'immediate' },
  goals: {
    win: [{ type: 'holdTile', pos: { x: 5, y: 2 }, turns: 2, players: [1] }, { type: 'eliminate', players: [1] }],
    lose: [{ type: 'turnLimit', days: 36, players: [1] }],
  },
};
