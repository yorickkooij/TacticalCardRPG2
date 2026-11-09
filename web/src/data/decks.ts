// Starter deck used by every player until the deck builder exists.
// The XNA prototype used 7 copies of every card (133 cards); this is a smaller,
// economy-first mix so games actually reach combat. Tune freely.

export const STARTER_DECK: Record<string, number> = {
  // tiles (15)
  Village: 1,
  Fields: 3,
  Forest: 3,
  Volcano: 2,
  Mountains: 2,
  Lake: 2,
  Ocean: 2,
  // buildings (7)
  Road: 2,
  Inn: 1,
  Harbour: 1,
  Church: 1,
  School: 1,
  Castle: 1,
  // units (9)
  Farmer: 2,
  Lumberjack: 2,
  Miner: 2,
  Archer: 1,
  Knight: 1,
  Assassin: 1,
};

export function expandDeck(counts: Record<string, number>): string[] {
  return Object.entries(counts).flatMap(([card, n]) => Array.from({ length: n }, () => card));
}
