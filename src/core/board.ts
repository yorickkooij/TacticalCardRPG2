import { getCard } from './cards';
import type { GameState, PlayerId, Pos, Tile } from './types';

export function inBounds(state: GameState, pos: Pos): boolean {
  return pos.x >= 0 && pos.y >= 0 && pos.x < state.width && pos.y < state.height;
}

export function getTile(state: GameState, pos: Pos): Tile | null {
  if (!inBounds(state, pos)) return null;
  return state.board[pos.y]?.[pos.x] ?? null;
}

export function setTile(state: GameState, pos: Pos, tile: Tile | null): void {
  const row = state.board[pos.y];
  if (!row || !inBounds(state, pos)) throw new Error(`Out of bounds: ${pos.x},${pos.y}`);
  row[pos.x] = tile;
}

export function manhattan(a: Pos, b: Pos): number {
  return Math.abs(a.x - b.x) + Math.abs(a.y - b.y);
}

/** Orthogonal neighbour positions that lie on the board. */
export function neighbourPositions(state: GameState, pos: Pos): Pos[] {
  return [
    { x: pos.x - 1, y: pos.y },
    { x: pos.x, y: pos.y - 1 },
    { x: pos.x + 1, y: pos.y },
    { x: pos.x, y: pos.y + 1 },
  ].filter((p) => inBounds(state, p));
}

/** All board positions within Manhattan `range` of `pos`, including `pos` itself. */
export function positionsInRange(state: GameState, pos: Pos, range: number): Pos[] {
  const result: Pos[] = [];
  for (let y = 0; y < state.height; y++)
    for (let x = 0; x < state.width; x++)
      if (manhattan(pos, { x, y }) <= range) result.push({ x, y });
  return result;
}

export function* tiles(state: GameState): Generator<{ pos: Pos; tile: Tile }> {
  for (let y = 0; y < state.height; y++)
    for (let x = 0; x < state.width; x++) {
      const tile = state.board[y]?.[x];
      if (tile) yield { pos: { x, y }, tile };
    }
}

export function ownsAnyTile(state: GameState, player: PlayerId): boolean {
  for (const { tile } of tiles(state)) if (tile.owner === player) return true;
  return false;
}

export function hasFriendlyNeighbour(state: GameState, pos: Pos, player: PlayerId): boolean {
  return neighbourPositions(state, pos).some((p) => getTile(state, p)?.owner === player);
}

/** Card ids of the tile itself plus everything placed on it. */
export function cardIdsOnTile(tile: Tile): string[] {
  return [tile.card, ...tile.buildings.map((b) => b.card), ...tile.units.map((u) => u.card)];
}

/**
 * Which quarter of the board `pos` lies in: 0 = top-left, 1 = top-right, 2 = bottom-left,
 * 3 = bottom-right. On odd sizes the middle row/column belongs to no quarter (null), so
 * all four quarters are the same size and the centre is no-man's-land.
 */
export function quadrantOf(state: GameState, pos: Pos): number | null {
  const col = half(pos.x, state.width);
  const row = half(pos.y, state.height);
  return col === null || row === null ? null : row * 2 + col;
}

/** 0 = first half, 1 = second half, null = the middle line of an odd size. */
function half(i: number, size: number): 0 | 1 | null {
  if (i < Math.floor(size / 2)) return 0;
  if (i >= Math.ceil(size / 2)) return 1;
  return null;
}

/** Cells covered by quarter `q`: x in [x0, x1), y in [y0, y1). */
export function quadrantBounds(state: GameState, q: number): { x0: number; x1: number; y0: number; y1: number } {
  const right = q % 2 === 1;
  const bottom = q >= 2;
  return {
    x0: right ? Math.ceil(state.width / 2) : 0,
    x1: right ? state.width : Math.floor(state.width / 2),
    y0: bottom ? Math.ceil(state.height / 2) : 0,
    y1: bottom ? state.height : Math.floor(state.height / 2),
  };
}

/** Quadrants that hold at least one tile owned by a player other than `player`. */
export function quadrantsTakenByOthers(state: GameState, player: PlayerId): Set<number> {
  const taken = new Set<number>();
  for (const { pos, tile } of tiles(state)) {
    const q = quadrantOf(state, pos);
    if (q !== null && tile.owner !== null && tile.owner !== player) taken.add(q);
  }
  return taken;
}

/** Day and night only matter with a nocturnal card (Werewolf, Vampire) on the board or in a deck or hand. */
export function hasNight(state: GameState): boolean {
  const ids = [...[...tiles(state)].flatMap(({ tile }) => cardIdsOnTile(tile)), ...state.players.flatMap((p) => [...p.deck, ...p.hand].map((c) => c.card))];
  return ids.some((id) => getCard(id).nocturnal);
}
