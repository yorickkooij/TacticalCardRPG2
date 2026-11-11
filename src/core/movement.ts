import { getTile, neighbourPositions } from './board';
import { getCard } from './cards';
import { DEFAULT_MOVEMENT, MIN_STEP_COST } from './rules';
import { tileStats } from './stats';
import type { GameState, PlayerId, Pos, UnitInstance } from './types';

// Movement (XNA Field.PathFind / AStar / MoveWindow):
// - units only travel through tiles owned by the moving player
// - each step costs the travel cost of the tile entered (the start tile is free)
// - every unit has movement points per turn (its card's `movement`); a route costs each
//   moving unit its path cost in points. Moving costs no AP.
// - a unit that hasn't moved yet this turn can always take a single step, however
//   expensive, so rough terrain slows units down but never walls them in
// Port change: XNA's A* treated cost ≤ 0 as a wall, so Fields + Road (cost 0) became
// impassable by accident. Now a step costs at least MIN_STEP_COST (0: Roads can make it free).

export interface Route {
  /** Positions from start to destination, inclusive. */
  path: Pos[];
  /** Movement points the route costs each unit that walks it. */
  cost: number;
}

/** A unit's movement points per turn. */
export function movementOf(unit: UnitInstance): number {
  return getCard(unit.card).movement ?? DEFAULT_MOVEMENT;
}

/** Movement points the unit has left this turn. */
export function movementLeft(unit: UnitInstance): number {
  return Math.max(0, movementOf(unit) - (unit.moved ?? 0));
}

/** What a group of units on one tile can still walk together this turn. */
export interface Allowance {
  /** Points the slowest unit has left. */
  points: number;
  /** No unit in the group has moved yet (so a single step is always allowed). */
  fresh: boolean;
}

export function groupAllowance(state: GameState, from: Pos, uids: readonly number[]): Allowance {
  const units = (getTile(state, from)?.units ?? []).filter((u) => uids.includes(u.uid));
  if (units.length === 0) return { points: 0, fresh: false };
  return {
    points: Math.min(...units.map(movementLeft)),
    fresh: units.every((u) => (u.moved ?? 0) === 0),
  };
}

/** Can a group with this allowance walk the route? */
export function withinReach(route: Route, allowance: Allowance): boolean {
  return route.cost <= allowance.points || (allowance.fresh && route.path.length === 2);
}

const key = (p: Pos) => `${p.x},${p.y}`;

/** Movement cost to step onto `pos` for `player`, or null if it can't be entered. */
export function stepCost(state: GameState, pos: Pos, player: PlayerId): number | null {
  const tile = getTile(state, pos);
  if (!tile || tile.owner !== player) return null;
  const cost = tileStats(state, pos).travelCost;
  return cost === null ? null : Math.max(MIN_STEP_COST, cost);
}

/**
 * Cheapest route from `from` to every tile reachable through `player`'s territory
 * (Dijkstra; boards are tiny). Excludes `from` itself. `maxCost` prunes the search.
 */
export function routesFrom(state: GameState, from: Pos, player: PlayerId, maxCost = Infinity): Map<string, Route> {
  const start = getTile(state, from);
  const result = new Map<string, Route>();
  if (!start || start.owner !== player) return result;

  const startRoute: Route = { path: [from], cost: 0 };
  const best = new Map<string, Route>([[key(from), startRoute]]);
  const open: Route[] = [startRoute];
  // Step costs are cached: tileStats is pure but not free.
  const costCache = new Map<string, number | null>();
  const cost = (p: Pos) => {
    const k = key(p);
    if (!costCache.has(k)) costCache.set(k, stepCost(state, p, player));
    return costCache.get(k)!;
  };

  while (open.length) {
    open.sort((a, b) => a.cost - b.cost);
    const current = open.shift()!;
    const here = current.path.at(-1)!;
    if (best.get(key(here)) !== current) continue; // stale entry
    for (const n of neighbourPositions(state, here)) {
      const c = cost(n);
      if (c === null) continue;
      const total = current.cost + c;
      if (total > maxCost) continue;
      const known = best.get(key(n));
      if (known && known.cost <= total) continue;
      const route = { path: [...current.path, n], cost: total };
      best.set(key(n), route);
      open.push(route);
    }
  }
  best.delete(key(from));
  for (const [k, r] of best) result.set(k, r);
  return result;
}

export function findRoute(state: GameState, from: Pos, to: Pos, player: PlayerId): Route | null {
  if (from.x === to.x && from.y === to.y) return null;
  return routesFrom(state, from, player).get(key(to)) ?? null;
}
