import { getTile, hasFriendlyNeighbour, inBounds, ownsAnyTile, quadrantOf, quadrantsTakenByOthers, setTile } from './board';
import { getCard } from './cards';
import { evaluate } from './conditions';
import { nextInt } from './rng';
import { tileStats } from './stats';
import type { CardDef, CardInstance, GameState, PlayerId, Pos, Resources } from './types';
import { RESOURCES, isTileKind } from './types';

export type PlaceError =
  | 'unknownPlayer'
  | 'outOfBounds'
  | 'cannotAfford'
  | 'occupied'
  | 'notAdjacent'
  | 'noTile'
  | 'notOwner'
  | 'noUnitSlot'
  | 'noBuildingSlot'
  | 'placeRequirement'
  | 'hostRequirement'
  | 'quadrantTaken'
  | 'noQuadrant'
  | 'recruitLocation'
  | 'alreadyFounded'
  | 'settlementTooClose';

export type PlaceCheck = { ok: true } | { ok: false; reason: PlaceError };

const fail = (reason: PlaceError): PlaceCheck => ({ ok: false, reason });

export function canAfford(resources: Resources, def: CardDef): boolean {
  return RESOURCES.every((r) => resources[r] >= (def.cost?.[r] ?? 0));
}

export function canPlace(state: GameState, player: PlayerId, cardId: string, pos: Pos): PlaceCheck {
  const def = getCard(cardId);
  const p = state.players.find((pl) => pl.id === player);
  if (!p) return fail('unknownPlayer');
  if (!inBounds(state, pos)) return fail('outOfBounds');
  if (!canAfford(p.resources, def)) return fail('cannotAfford');

  const target = getTile(state, pos);

  if (def.upgrades) {
    if (!target) return fail('noTile');
    if (target.owner !== player) return fail('notOwner');
    if (target.card !== def.upgrades) return fail('placeRequirement');
    if (def.placeRequires && !evaluate(def.placeRequires, state, pos)) return fail('placeRequirement');
    return { ok: true };
  }

  if (isTileKind(def.kind)) {
    if (target) return fail('occupied');
    // Your first tile may go anywhere; after that it must touch one of yours.
    if (ownsAnyTile(state, player) && !hasFriendlyNeighbour(state, pos, player)) return fail('notAdjacent');
    if (def.placeRequires && !evaluate(def.placeRequires, state, pos)) return fail('placeRequirement');
    if (def.kind === 'settlement' && enemySettlementNear(state, player, pos)) return fail('settlementTooClose');
    return { ok: true };
  }

  // Unit or building: goes onto one of your tiles.
  if (!target) return fail('noTile');
  if (target.owner !== player) return fail('notOwner');

  const hostDef = getCard(target.card);
  // Units are recruited in settlements, or straight onto the tiles their card lists.
  if (def.kind === 'unit' && hostDef.kind !== 'settlement' && !(def.recruitOn ?? []).includes(target.card))
    return fail('recruitLocation');

  const stats = tileStats(state, pos);
  if (def.kind === 'unit' && target.units.length >= stats.unitSlots) return fail('noUnitSlot');
  if (def.kind === 'building' && target.buildings.length >= stats.buildingSlots) return fail('noBuildingSlot');

  if (hostDef.hostRequires && hostDef.hostRequires.length > 0) {
    const allowed = hostDef.hostRequires.some(
      (rule) => rule.incoming === cardId || (rule.tile !== undefined && evaluate(rule.tile, state, pos)),
    );
    if (!allowed) return fail('hostRequirement');
  }
  if (def.placeRequires && !evaluate(def.placeRequires, state, pos)) return fail('placeRequirement');
  return { ok: true };
}

/**
 * Setup phase: may `player` found their settlement (the free setup card) at `pos`?
 * Any empty spot, except (with the quarter rule on) quarters another player already
 * settled and the middle row/column of odd-sized boards.
 */
export function canFound(state: GameState, player: PlayerId, pos: Pos): PlaceCheck {
  const setup = state.setup;
  if (!setup) return fail('placeRequirement');
  if (!inBounds(state, pos)) return fail('outOfBounds');
  if (getTile(state, pos)) return fail('occupied');
  if (ownsAnyTile(state, player)) return fail('alreadyFounded');
  if (setup.exclusiveQuadrants) {
    const q = quadrantOf(state, pos);
    if (q === null) return fail('noQuadrant');
    if (quadrantsTakenByOthers(state, player).has(q)) return fail('quadrantTaken');
  }
  const def = getCard(setup.card);
  if (def.placeRequires && !evaluate(def.placeRequires, state, pos)) return fail('placeRequirement');
  // founding: only side by side is too close; touching corners is fine
  if (enemySettlementNear(state, player, pos, false)) return fail('settlementTooClose');
  return { ok: true };
}

/**
 * Is another player's settlement next to `pos` (with `diagonals`, also on the corners)?
 * Settlements may not share a side, so capitals never start within a single attack's reach.
 */
export function enemySettlementNear(state: GameState, player: PlayerId, pos: Pos, diagonals = true): boolean {
  for (let dy = -1; dy <= 1; dy++)
    for (let dx = -1; dx <= 1; dx++) {
      if (!dx && !dy) continue;
      if (!diagonals && dx && dy) continue;
      const t = getTile(state, { x: pos.x + dx, y: pos.y + dy });
      if (t && t.owner !== null && t.owner !== player && getCard(t.card).kind === 'settlement') return true;
    }
  return false;
}

/** Validate, pay and place. Returns a new state; the input is not modified. */
export function place(state: GameState, player: PlayerId, cardId: string, pos: Pos): GameState {
  const check = canPlace(state, player, cardId, pos);
  if (!check.ok) throw new Error(`Cannot place ${cardId} at ${pos.x},${pos.y}: ${check.reason}`);
  return forcePlace(structuredClone(state), player, cardId, pos, true);
}

/**
 * Place without rule checks (scenario setup, tests). Mutates `state` and returns it.
 * `pay` deducts the card's cost from the owner (ignored for neutral tiles).
 */
export function forcePlace(
  state: GameState,
  owner: PlayerId | null,
  cardId: string,
  pos: Pos,
  pay = false,
  /** The hand card being played: the board instance takes over its uid and play count. */
  from?: CardInstance,
): GameState {
  const def = getCard(cardId);
  const sprites = [def.sprite, ...(def.spriteVariants ?? [])];
  const [index, rng] = nextInt(state.rng, sprites.length);
  state.rng = rng;
  const sprite = sprites[index] ?? def.sprite;
  const uid = from?.uid ?? state.nextUid++;

  if (pay && owner !== null) {
    const p = state.players.find((pl) => pl.id === owner);
    if (!p) throw new Error(`Unknown player ${owner}`);
    for (const r of RESOURCES) p.resources[r] -= def.cost?.[r] ?? 0;
  }

  if (isTileKind(def.kind)) {
    // an upgrade keeps what stood on the old tile (and its damage)
    const old = def.upgrades ? getTile(state, pos) : null;
    setTile(state, pos, { units: [], buildings: [], ...old, uid, card: cardId, owner, sprite, plays: from?.plays ?? 0 });
    return state;
  }

  const tile = getTile(state, pos);
  if (!tile) throw new Error(`No tile at ${pos.x},${pos.y} to place ${cardId} on`);
  if (owner === null) throw new Error('Units and buildings need an owner');
  if (def.kind === 'unit') tile.units.push({ uid, card: cardId, owner, sprite, damage: 0, plays: from?.plays ?? 0 });
  else tile.buildings.push({ uid, card: cardId, owner, sprite });
  return state;
}
