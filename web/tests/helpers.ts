import { createGame, forcePlace, getTile } from '../src/core';
import type { CardInstance, GameState, PlayerId, Pos } from '../src/core';

export const P1: PlayerId = 1;
export const P2: PlayerId = 2;

/** Resources every player gets in test games, so rule tests don't depend on the real starting values. */
export const TEST_PURSE = { food: 20, wood: 20, metal: 20, ap: 20 };

/** A 2-player test game in P1's placement phase, everyone holding TEST_PURSE (AP included). */
export function game(seed = 1): GameState {
  const s = createGame({ seed, startingResources: { ...TEST_PURSE } });
  for (const p of s.players) p.resources = { ...TEST_PURSE };
  return s;
}

/** Place a tile plus contents without rule checks or payment. */
export function put(state: GameState, owner: PlayerId | null, pos: Pos, tile: string, ...contents: string[]): GameState {
  forcePlace(state, owner, tile, pos);
  for (const c of contents) forcePlace(state, owner, c, pos);
  return state;
}

/** Replace a player's hand with fresh cards (test setup). Mutates and returns `state`. */
export function withHand(state: GameState, player: PlayerId, cards: string[]): GameState {
  state.players.find((p) => p.id === player)!.hand = cards.map((card) => ({ uid: state.nextUid++, card, plays: 0 }));
  return state;
}

/** uid of the first `card` in the player's hand. */
export function handUid(state: GameState, player: PlayerId, card: string): number {
  const c = state.players.find((p) => p.id === player)!.hand.find((h) => h.card === card);
  if (!c) throw new Error(`No ${card} in P${player}'s hand`);
  return c.uid;
}

/** Card ids of a hand or deck, for readable assertions. */
export const names = (cards: readonly CardInstance[]): string[] => cards.map((c) => c.card);

export function unitUid(state: GameState, pos: Pos, card: string): number {
  const unit = getTile(state, pos)?.units.find((u) => u.card === card);
  if (!unit) throw new Error(`No ${card} at ${pos.x},${pos.y}`);
  return unit.uid;
}
