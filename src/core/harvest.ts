import { tiles } from './board';
import { tileStats } from './stats';
import type { GameState, PlayerId, Pos, Resources } from './types';
import { RESOURCES } from './types';

export interface TileYield {
  pos: Pos;
  yield: Resources;
}

/** What each of the player's tiles would produce right now (tiles producing nothing are omitted). */
export function harvestYields(state: GameState, player: PlayerId): TileYield[] {
  const result: TileYield[] = [];
  for (const { pos, tile } of tiles(state)) {
    if (tile.owner !== player) continue;
    const y = tileStats(state, pos).yield;
    if (RESOURCES.some((r) => y[r] > 0)) result.push({ pos, yield: y });
  }
  return result;
}

export function harvestTotal(state: GameState, player: PlayerId): Resources {
  const total: Resources = { food: 0, wood: 0, metal: 0, ap: 0 };
  for (const t of harvestYields(state, player)) for (const r of RESOURCES) total[r] += t.yield[r];
  return total;
}
