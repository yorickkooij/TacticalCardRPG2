import { getTile } from './board';
import { getCard } from './cards';
import { evaluate } from './conditions';
import type { CombatStats, Effect, GameState, Modifiers, Pos, Resources, Tile, UnitInstance } from './types';
import { RESOURCES } from './types';

// Effective stats are always *derived* from base card data + currently active effects.
// Nothing here mutates state, so bonuses can never drift out of sync (unlike the XNA
// version, which applied/undid bonuses by mutating card fields).

export interface ActiveEffect {
  /** Card id that owns the effect. */
  source: string;
  /** uid of the tile/unit/building instance that owns the effect. */
  sourceUid: number;
  effect: Effect;
}

export interface TileStats {
  yield: Resources;
  unitSlots: number;
  buildingSlots: number;
  /** Movement cost to enter this tile; null = impassable. */
  travelCost: number | null;
  /** Full fortification points (0 = undefended once its units are gone). */
  fortification: number;
  /** Healed per turn for each of the owner's units here and for the fortification. */
  regen: number;
  activeEffects: ActiveEffect[];
}

export interface UnitStats extends CombatStats {
  /** Full defense; `defense` is what is left after damage. */
  maxDefense: number;
  activeEffects: ActiveEffect[];
}

function zeroResources(): Resources {
  return { food: 0, wood: 0, metal: 0, ap: 0 };
}

function addResources(into: Resources, add: Partial<Resources> | undefined): void {
  if (!add) return;
  for (const r of RESOURCES) into[r] += add[r] ?? 0;
}

function requireTile(state: GameState, pos: Pos): Tile {
  const tile = getTile(state, pos);
  if (!tile) throw new Error(`No tile at ${pos.x},${pos.y}`);
  return tile;
}

/** Effects of every card on the tile whose condition currently holds. */
export function activeEffectsOnTile(state: GameState, pos: Pos): ActiveEffect[] {
  const tile = requireTile(state, pos);
  const sources: { card: string; uid: number }[] = [
    { card: tile.card, uid: tile.uid },
    ...tile.buildings.map((b) => ({ card: b.card, uid: b.uid })),
    ...tile.units.map((u) => ({ card: u.card, uid: u.uid })),
  ];
  const result: ActiveEffect[] = [];
  for (const { card, uid } of sources)
    for (const effect of getCard(card).effects ?? [])
      if (!effect.when || evaluate(effect.when, state, pos))
        result.push({ source: card, sourceUid: uid, effect });
  return result;
}

/** Active effects that modify the given unit: its own 'self' effects plus other cards' 'unitsHere' auras. */
export function effectsOnUnit(active: ActiveEffect[], unit: UnitInstance): ActiveEffect[] {
  return active.filter((a) =>
    (a.effect.target ?? 'self') === 'self' ? a.sourceUid === unit.uid : a.sourceUid !== unit.uid,
  );
}

export function tileStats(state: GameState, pos: Pos): TileStats {
  const tile = requireTile(state, pos);
  const def = getCard(tile.card);
  const active = activeEffectsOnTile(state, pos);

  const yields = zeroResources();
  let unitSlots = def.unitSlots ?? 0;
  let buildingSlots = def.buildingSlots ?? 0;
  let travel = def.travelCost ?? 1;
  let fortification = def.fortification ?? 0;
  let regen = def.regen ?? 0;

  addResources(yields, def.yield);
  for (const contained of [...tile.buildings, ...tile.units]) {
    const c = getCard(contained.card);
    addResources(yields, c.yield);
    unitSlots += c.unitSlots ?? 0;
    buildingSlots += c.buildingSlots ?? 0;
    travel += c.travelCost ?? 0;
    fortification += c.fortification ?? 0;
    regen += c.regen ?? 0;
  }

  // Every active effect contributes its tile-level modifiers once per recipient:
  // 'self' effects once, 'unitsHere' effects once per unit on the tile.
  const apply = (m: Modifiers) => {
    addResources(yields, m);
    unitSlots += m.unitSlots ?? 0;
    buildingSlots += m.buildingSlots ?? 0;
    travel += m.travelCost ?? 0;
  };
  for (const a of active) {
    const times = a.effect.target === 'unitsHere' ? tile.units.length : 1;
    for (let i = 0; i < times; i++) apply(a.effect.add);
  }

  for (const r of RESOURCES) yields[r] = Math.max(0, yields[r]);
  return {
    yield: yields,
    unitSlots: Math.max(0, unitSlots),
    buildingSlots: Math.max(0, buildingSlots),
    travelCost: def.impassable ? null : Math.max(0, travel),
    fortification: Math.max(0, fortification),
    regen: Math.max(0, regen),
    activeEffects: active,
  };
}

/** One contribution to a tile stat, for showing where the number comes from. */
export interface StatSource {
  label: string;
  amount: number;
}

/**
 * Where a tile's travel cost or fortification comes from: the tile itself, then everything
 * on it, then active effects. Sums to the tileStats value before the floor at 0.
 */
export function statSources(state: GameState, pos: Pos, stat: 'travelCost' | 'fortification' | 'regen'): StatSource[] {
  const tile = requireTile(state, pos);
  const def = getCard(tile.card);
  const sources: StatSource[] = [{ label: def.name, amount: def[stat] ?? (stat === 'travelCost' ? 1 : 0) }];
  for (const c of [...tile.buildings, ...tile.units]) {
    const d = getCard(c.card);
    if (d[stat]) sources.push({ label: d.name, amount: d[stat] });
  }
  if (stat === 'travelCost')
    for (const a of activeEffectsOnTile(state, pos)) {
      const times = a.effect.target === 'unitsHere' ? tile.units.length : 1;
      if (a.effect.add.travelCost && times) sources.push({ label: a.effect.label, amount: a.effect.add.travelCost * times });
    }
  return sources;
}

export function unitStats(state: GameState, pos: Pos, unitUid: number): UnitStats {
  const tile = requireTile(state, pos);
  const unit = tile.units.find((u) => u.uid === unitUid);
  if (!unit) throw new Error(`Unit ${unitUid} not on tile ${pos.x},${pos.y}`);
  const base: CombatStats = getCard(unit.card).combat ?? { type: 'melee', attack: 0, defense: 0 };
  const effects = effectsOnUnit(activeEffectsOnTile(state, pos), unit);

  let attack = base.attack;
  let defense = base.defense;
  for (const { effect } of effects) {
    attack += effect.add.attack ?? 0;
    defense += effect.add.defense ?? 0;
  }
  const maxDefense = Math.max(0, defense);
  return {
    type: base.type,
    attack: Math.max(0, attack),
    maxDefense,
    defense: Math.max(0, maxDefense - unit.damage),
    activeEffects: effects,
  };
}

/** Fortification points the tile has left. */
export function fortificationLeft(state: GameState, pos: Pos): number {
  const tile = requireTile(state, pos);
  return Math.max(0, tileStats(state, pos).fortification - (tile.fortificationDamage ?? 0));
}
