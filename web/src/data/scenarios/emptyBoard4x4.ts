import type { Scenario } from '../../core/types';

/**
 * Starter deck for the 4×4 demo (17 cards): mostly land, the three worker units, and two
 * buildings. No fighting units: fights happen with workers, so the economy matters more.
 *
 * - Land (9): enough to fill your own quarter plus some of the middle; on a 16-cell board
 *   more land would just clog the hand once the board is full.
 * - Workers (6): each costs 1 food. Farmers come first because food pays for everything.
 * - Harbour: +1 food, on or next to the Lakes/Ocean.
 * - Castle: the one thing to spend Volcano metal on; +1 unit slot and +1 attack for
 *   defenders, which matters in an elimination game.
 *
 * With the deck-runs-out rule, 17 cards last roughly 8–10 turns.
 */
export const DEMO_4X4_DECK: Record<string, number> = {
  // land (9)
  Fields: 3,
  Forest: 2,
  Lake: 2,
  Volcano: 1,
  Ocean: 1,
  // workers (6)
  Farmer: 3,
  Lumberjack: 2,
  Miner: 1,
  // buildings (2)
  Harbour: 1,
  Castle: 1,
};

/**
 * Two players on an empty 4×4 board. Each founds a free Village first; the second
 * player can't settle in the quarter of the board the first one picked.
 */
export const emptyBoard4x4: Scenario = {
  id: 'empty-4x4',
  name: 'Empty 4×4',
  description: 'A small empty board. Each player founds a free Village in their own quarter, then the game begins.',
  width: 4,
  height: 4,
  playerNames: ['Red', 'Blue'],
  deck: DEMO_4X4_DECK,
  startingHand: [],
  start: { type: 'found', card: 'Village', exclusiveQuadrants: true },
  goals: {
    win: [{ type: 'eliminate' }],
    lose: [{ type: 'deckEmpty' }],
  },
};
