import { getTile, neighbourPositions } from './board';
import { getCard } from './cards';
import { tileStats, unitStats, fortificationLeft } from './stats';
import type { AttackType, CombatState, CombatStats, GameState, PlayerId, Pos, Tile, UnitInstance } from './types';
import type { GameEvent, Validation } from './actions';

// Combat is one round, laid out like a card-game field (enemy tile, enemy units, your
// units, your tile). Only the attacker makes choices:
// 1. Each attacking unit may attack once, in any order, at a defending unit of its choice.
//    Both hit at once (strike + counter): damage = attack, ×ADVANTAGE_MULTIPLIER when your
//    type beats theirs (no penalty for the losing type):
//      ranged  beats melee    (keep your distance)
//      melee   beats stealth  (caught in close quarters)
//      stealth beats ranged   (can't shoot what you can't see)
//    Neutral units (workers, townsfolk) neither get nor give the bonus.
// 2. Once no defending units are left, the remaining attacks may go at the tile itself:
//    each strikes its fortification for its attack (no return fire). With no fortification
//    left (or none to begin with) the tile is captured and the attacker may move units in.
// 3. The battle ends when the tile is captured, every attacker has attacked or died, or
//    the attacker ends it early.
// Damage is permanent: a tile heals its owner's units and its fortification by its regen at
// the start of the owner's turn, so a tile can be worn down over several turns. A killed
// unit's card returns to its owner's hand (and costs 1 AP more each time it is played).
// Idea (not implemented): conditions that let a unit attack the tile directly.

export const ADVANTAGE_MULTIPLIER = 2;

/** The type each type beats (neutral beats nothing, and nothing beats it). */
export const BEATS: Partial<Record<AttackType, AttackType>> = {
  ranged: 'melee',
  melee: 'stealth',
  stealth: 'ranged',
};

/** Does a `mine` fighter have the advantage over a `theirs` fighter? */
export function hasAdvantage(mine: AttackType, theirs: AttackType): boolean {
  return BEATS[mine] === theirs;
}

/** Damage a fighter with `stats` deals per exchange to an opponent of type `theirs`. */
export function exchangeDamage(stats: CombatStats, theirs: AttackType): number {
  return stats.attack * (hasAdvantage(stats.type, theirs) ? ADVANTAGE_MULTIPLIER : 1);
}

/** Damage one unit does to a fortification: its attack. */
export function siegeDamage(state: GameState, pos: Pos, uid: number): number {
  return unitStats(state, pos, uid).attack;
}

const key = (p: Pos) => `${p.x},${p.y}`;
const fail = (reason: CombatError): Validation => ({ ok: false, reason });

export type CombatError =
  | 'inCombat'
  | 'noCombat'
  | 'notInCombat'
  | 'ownTile'
  | 'noUnits'
  | 'alreadyAttacked'
  | 'unitSpent'
  | 'defendersRemain'
  | 'invalidChoice'
  | 'tooManyUnits';

export function canAttackFrom(state: GameState, player: PlayerId, from: Pos): boolean {
  const t = getTile(state, from);
  return !!t && t.owner === player && t.units.length > 0 && !state.turn.attackedFrom.includes(key(from));
}

/** Enemy (or neutral) tiles orthogonally next to `from`. */
export function attackTargets(state: GameState, player: PlayerId, from: Pos): Pos[] {
  if (!canAttackFrom(state, player, from)) return [];
  return neighbourPositions(state, from).filter((p) => {
    const t = getTile(state, p);
    return !!t && t.owner !== player;
  });
}

// ------------------------------------------------------------------ validation

export function validateAttack(state: GameState, player: PlayerId, from: Pos, to: Pos): Validation {
  if (state.turn.phase !== 'move') return { ok: false, reason: 'wrongPhase' };
  const source = getTile(state, from);
  const target = getTile(state, to);
  if (!source || !target) return { ok: false, reason: 'noTile' };
  if (source.owner !== player) return { ok: false, reason: 'notOwner' };
  if (target.owner === player) return fail('ownTile');
  if (!neighbourPositions(state, from).some((p) => p.x === to.x && p.y === to.y))
    return { ok: false, reason: 'notAdjacent' };
  if (source.units.length === 0) return fail('noUnits');
  if (state.turn.attackedFrom.includes(key(from))) return fail('alreadyAttacked');
  return { ok: true };
}

function attackerTurn(state: GameState, player: PlayerId): Validation {
  const c = state.combat;
  if (!c) return fail('noCombat');
  if (player !== c.attacker) return fail('notInCombat');
  if (c.stage !== 'attack') return { ok: false, reason: 'wrongPhase' };
  return { ok: true };
}

/** `target`: a defending unit's uid, or null for the tile (once its units are gone). */
export function validateStrike(state: GameState, player: PlayerId, unit: number, target: number | null): Validation {
  const v = attackerTurn(state, player);
  if (!v.ok) return v;
  const c = state.combat!;
  if (!getTile(state, c.from)!.units.some((u) => u.uid === unit)) return fail('invalidChoice');
  if (c.spent.includes(unit)) return fail('unitSpent');
  const defenders = getTile(state, c.to)!.units;
  if (target === null) return defenders.length ? fail('defendersRemain') : { ok: true };
  return defenders.some((u) => u.uid === target) ? { ok: true } : fail('invalidChoice');
}

export function validateEndBattle(state: GameState, player: PlayerId): Validation {
  return attackerTurn(state, player);
}

export function validateOccupy(state: GameState, player: PlayerId, units: number[]): Validation {
  const c = state.combat;
  if (!c) return fail('noCombat');
  if (player !== c.attacker) return fail('notInCombat');
  if (c.stage !== 'occupy') return { ok: false, reason: 'wrongPhase' };
  const source = getTile(state, c.from)!;
  if (new Set(units).size !== units.length) return fail('invalidChoice');
  if (!units.every((uid) => source.units.some((u) => u.uid === uid))) return fail('invalidChoice');
  if (units.length > tileStats(state, c.to).unitSlots - getTile(state, c.to)!.units.length) return fail('tooManyUnits');
  return { ok: true };
}

// ------------------------------------------------------------------ state changes (mutate a cloned state)

export function startCombat(state: GameState, player: PlayerId, from: Pos, to: Pos, events: GameEvent[]): void {
  const target = getTile(state, to)!;
  state.turn.attackedFrom.push(key(from));
  state.combat = {
    attacker: player,
    defender: target.owner,
    from,
    to,
    stage: 'attack',
    spent: [],
  };
  events.push({ type: 'combatStarted', attacker: player, defender: target.owner, from, to });
  advance(state, events);
}

export function strike(state: GameState, unit: number, target: number | null, events: GameEvent[]): void {
  state.combat!.spent.push(unit);
  if (target === null) siege(state, unit, events);
  else resolveExchange(state, unit, target, events);
  advance(state, events);
}

export function endBattle(state: GameState, events: GameEvent[]): void {
  end(state, events, 'held');
}

export function occupy(state: GameState, player: PlayerId, units: number[], events: GameEvent[]): void {
  const c = state.combat!;
  const source = getTile(state, c.from)!;
  const dest = getTile(state, c.to)!;
  const moving = new Set(units);
  dest.units.push(...source.units.filter((u) => moving.has(u.uid)));
  source.units = source.units.filter((u) => !moving.has(u.uid));
  events.push({ type: 'occupied', player, from: c.from, to: c.to, units: [...units] });
  events.push({ type: 'combatEnded', result: 'captured', attacker: c.attacker, defender: c.defender, from: c.from, to: c.to });
  state.combat = null;
}

/** Capture or end the battle once nothing is left to decide. */
function advance(state: GameState, events: GameEvent[]): void {
  const c = state.combat!;
  const from = getTile(state, c.from)!;
  const to = getTile(state, c.to)!;
  if (to.units.length === 0 && fortificationLeft(state, c.to) <= 0) return capture(state, events);
  if (from.units.length === 0) return end(state, events, 'repelled');
  if (from.units.every((u) => c.spent.includes(u.uid))) return end(state, events, 'held');
}

/**
 * Resolve one strike + counter between attacking unit `a` and defending unit `d`. A unit
 * that hits all (Witch) also strikes every other defender, who don't strike back. All hits
 * land at once: stats are read before any damage is dealt.
 */
function resolveExchange(state: GameState, a: number, d: number, events: GameEvent[]): void {
  const c = state.combat!;
  const from = getTile(state, c.from)!;
  const to = getTile(state, c.to)!;
  const aUnit = from.units.find((u) => u.uid === a)!;
  const aStats = unitStats(state, c.from, a);
  const targets = getCard(aUnit.card).hitsAll ? [d, ...to.units.map((u) => u.uid).filter((u) => u !== d)] : [d];
  const blows = targets.map((uid) => {
    const dStats = unitStats(state, c.to, uid);
    return {
      uid,
      dUnit: to.units.find((u) => u.uid === uid)!,
      dStats,
      toDefender: exchangeDamage(aStats, dStats.type),
      toAttacker: uid === d ? exchangeDamage(dStats, aStats.type) : 0,
    };
  });

  const dead: [Tile, UnitInstance, Pos][] = [];
  for (const { uid, dUnit, dStats, toDefender, toAttacker } of blows) {
    aUnit.damage += toAttacker;
    dUnit.damage += toDefender;
    const dLeft = Math.max(0, dStats.maxDefense - dUnit.damage);
    events.push({
      type: 'exchange',
      attackerUnit: aUnit.uid,
      defenderUnit: dUnit.uid,
      attackerType: aStats.type,
      defenderType: dStats.type,
      attackerAdvantage: hasAdvantage(aStats.type, dStats.type),
      defenderAdvantage: toAttacker > 0 && hasAdvantage(dStats.type, aStats.type),
      damageToAttacker: toAttacker,
      damageToDefender: toDefender,
      attackerDefense: Math.max(0, aStats.maxDefense - aUnit.damage),
      defenderDefense: dLeft,
      ...(uid !== d ? { splash: true as const } : {}),    });
    if (dLeft <= 0) dead.push([to, dUnit, c.to]);
  }
  if (aUnit.damage >= aStats.maxDefense) dead.unshift([from, aUnit, c.from]);

  for (const [tile, unit, pos] of dead) {
    tile.units = tile.units.filter((u) => u.uid !== unit.uid);
    // the same card returns to hand
    state.players.find((p) => p.id === unit.owner)?.hand.push({ uid: unit.uid, card: unit.card, plays: unit.plays ?? 0 });
    events.push({ type: 'unitDied', uid: unit.uid, card: unit.card, owner: unit.owner, pos });
  }
}

/** Attacking unit `uid` strikes the fortification (mutates `state`). */
function siege(state: GameState, uid: number, events: GameEvent[]): void {
  const c = state.combat!;
  const to = getTile(state, c.to)!;
  const max = tileStats(state, c.to).fortification;
  const damage = siegeDamage(state, c.from, uid);
  const strikes = [{ uid, damage }];
  to.fortificationDamage = Math.min(max, (to.fortificationDamage ?? 0) + damage);
  const left = fortificationLeft(state, c.to);
  events.push({ type: 'siege', pos: c.to, strikes, damage, left, max });
  if (left <= 0) events.push({ type: 'fortificationFell', pos: c.to });
}

function capture(state: GameState, events: GameEvent[]): void {
  const c = state.combat!;
  const tile = getTile(state, c.to)!;
  const previous = tile.owner;
  tile.owner = c.attacker;
  for (const b of tile.buildings) b.owner = c.attacker;
  events.push({ type: 'captured', player: c.attacker, previousOwner: previous, pos: c.to, card: tile.card });
  const room = tileStats(state, c.to).unitSlots;
  if (room > 0 && getTile(state, c.from)!.units.length > 0) {
    c.stage = 'occupy';
  } else {
    events.push({ type: 'combatEnded', result: 'captured', attacker: c.attacker, defender: c.defender, from: c.from, to: c.to });
    state.combat = null;
  }
}

function end(state: GameState, events: GameEvent[], result: 'repelled' | 'held'): void {
  const c = state.combat!;
  events.push({ type: 'combatEnded', result, attacker: c.attacker, defender: c.defender, from: c.from, to: c.to });
  state.combat = null;
}
