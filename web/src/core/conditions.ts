import { cardIdsOnTile, getTile, positionsInRange } from './board';
import { getCard } from './cards';
import type { Condition, GameState, Pos } from './types';

/**
 * Evaluate a condition relative to the tile at `pos` (which may be empty, e.g. when
 * checking whether a tile card may be placed there).
 */
export function evaluate(condition: Condition, state: GameState, pos: Pos): boolean {
  const tile = getTile(state, pos);
  switch (condition.type) {
    case 'tileHas':
      return tile !== null && cardIdsOnTile(tile).includes(condition.card);
    case 'tileLacks':
      return tile === null || !cardIdsOnTile(tile).includes(condition.card);
    case 'tileIs':
      return tile !== null && getCard(tile.card).kind === condition.kind;
    case 'inRange': {
      const range = condition.range ?? 1;
      const count = condition.count ?? 1;
      const friendlyOnly = condition.friendlyOnly ?? true;
      const owner = tile?.owner ?? null;
      let found = 0;
      for (const p of positionsInRange(state, pos, range)) {
        const other = getTile(state, p);
        if (!other) continue;
        if (friendlyOnly && other.owner !== owner) continue;
        if (cardIdsOnTile(other).includes(condition.card)) found++;
      }
      return found >= count;
    }
    case 'all':
      return condition.of.every((c) => evaluate(c, state, pos));
    case 'any':
      return condition.of.some((c) => evaluate(c, state, pos));
  }
}
