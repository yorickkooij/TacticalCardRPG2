import { getTile, neighbourPositions } from './board';
import { tileStats, unitStats, fortificationLeft } from './stats';
import type { AttackType, CombatState, CombatStats, GameState, PlayerId, Pos } from './types';
import type { GameEvent, Validation } from './actions';

// Combat:
// 1. The attacker picks a fighter, in the open.
// 2. The defender sees it and answers with one of their units (so they can counter it).
// 3. The two duel: both hit at once, every exchange, until one (or both) is dead.
//    Damage = attack, +ADVANTAGE_BONUS when your type beats theirs:
//      ranged  beats melee    (keep your distance)
//      melee   beats stealth  (caught in close quarters)
//      stealth beats ranged   (can't shoot what you can't see)
// 4. A death: pick new fighters (attacker first again).
// 5. Ends when one tile has no units. If the defender's tile is empty and the attacker
//    still has units, the fortification is struck (see below), else the tile is captured
//    and the attacker may move units in.
// Damage persists after the fight (there is no healing yet).
//
// Fortification: settlements (and a Castle or Church) have fortification points. Once the
// defending units are gone, every attacking unit strikes the fortification once for its
// attack (no picks, no return fire). At 0 the fortification has fallen and the tile is
// captured; otherwise it held and the attack ends. Damage stays and is repaired
// FORTIFICATION_REPAIR per turn at the start of the owner's turn.

export const FORTIFICATION_REPAIR = 1;
export const ADVANTAGE_BONUS = 2;

/** The type each type beats. */
export const BEATS: Record<AttackType, AttackType> = {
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
  return stats.attack + (hasAdvantage(stats.type, theirs) ? ADVANTAGE_BONUS : 0);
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
  | 'alreadyChosen'
  | 'waitForAttacker'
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

function side(c: CombatState, player: PlayerId): 'attacker' | 'defender' | null {
  if (player === c.attacker) return 'attacker';
  if (player === c.defender) return 'defender';
  return null;
}

export function validatePickUnit(state: GameState, player: PlayerId, uid: number): Validation {
  const c = state.combat;
  if (!c) return fail('noCombat');
  const s = side(c, player);
  if (!s) return fail('notInCombat');
  if (c.stage !== 'pickUnits') return { ok: false, reason: 'wrongPhase' };
  if ((s === 'attacker' ? c.attackerUnit : c.defenderUnit) !== null) return fail('alreadyChosen');
  if (s === 'defender' && c.attackerUnit === null) return fail('waitForAttacker');
  const tile = getTile(state, s === 'attacker' ? c.from : c.to)!;
  if (!tile.units.some((u) => u.uid === uid)) return fail('invalidChoice');
  return { ok: true };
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
    stage: 'pickUnits',
    exchanges: 0,
    attackerUnit: null,
    defenderUnit: null,
  };
  events.push({ type: 'combatStarted', attacker: player, defender: target.owner, from, to });
  advance(state, events);
}

export function pickUnit(state: GameState, player: PlayerId, uid: number, events: GameEvent[]): void {
  const c = state.combat!;
  if (side(c, player) === 'attacker') c.attackerUnit = uid;
  else c.defenderUnit = uid;
  advance(state, events);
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

/** Make forced choices, resolve duels and transitions until a real decision is needed. */
function advance(state: GameState, events: GameEvent[]): void {
  for (;;) {
    const c = state.combat;
    if (!c || c.stage === 'occupy') return;
    const from = getTile(state, c.from)!;
    const to = getTile(state, c.to)!;

    if (to.units.length === 0) {
      // the defenders are gone: what's left is the fortification
      if (fortificationLeft(state, c.to) > 0 && from.units.length > 0) siege(state, events);
      if (fortificationLeft(state, c.to) > 0) return end(state, events, from.units.length ? 'held' : 'repelled');
      return capture(state, events);
    }
    if (from.units.length === 0) return end(state, events, 'repelled');
    // the attacker picks first (in the open), then the defender answers
    if (c.attackerUnit === null && from.units.length === 1) c.attackerUnit = from.units[0]!.uid;
    if (c.attackerUnit === null) return;
    if (c.defenderUnit === null && to.units.length === 1) c.defenderUnit = to.units[0]!.uid;
    if (c.defenderUnit === null) return;
    events.push({ type: 'fightersChosen', attackerUnit: c.attackerUnit, defenderUnit: c.defenderUnit });
    if (!duel(state, events)) return end(state, events, 'stalemate');
    c.attackerUnit = c.defenderUnit = null;
  }
}

/** Exchange blows until one of the two fighters dies; false if neither can hurt the other. */
function duel(state: GameState, events: GameEvent[]): boolean {
  const c = state.combat!;
  const from = getTile(state, c.from)!;
  const to = getTile(state, c.to)!;
  for (;;) {
    const aUnit = from.units.find((u) => u.uid === c.attackerUnit);
    const dUnit = to.units.find((u) => u.uid === c.defenderUnit);
    if (!aUnit || !dUnit) return true;
    if (resolveExchange(state, events) === 0) return false;
  }
}

/** Resolve one simultaneous exchange; returns total damage dealt. */
function resolveExchange(state: GameState, events: GameEvent[]): number {
  const c = state.combat!;
  const aStats = unitStats(state, c.from, c.attackerUnit!);
  const dStats = unitStats(state, c.to, c.defenderUnit!);
  const toDefender = exchangeDamage(aStats, dStats.type);
  const toAttacker = exchangeDamage(dStats, aStats.type);

  const from = getTile(state, c.from)!;
  const to = getTile(state, c.to)!;
  const aUnit = from.units.find((u) => u.uid === c.attackerUnit)!;
  const dUnit = to.units.find((u) => u.uid === c.defenderUnit)!;
  aUnit.damage += toAttacker;
  dUnit.damage += toDefender;
  c.exchanges++;

  const aLeft = Math.max(0, aStats.maxDefense - aUnit.damage);
  const dLeft = Math.max(0, dStats.maxDefense - dUnit.damage);
  events.push({
    type: 'exchange',
    attackerUnit: aUnit.uid,
    defenderUnit: dUnit.uid,
    attackerType: aStats.type,
    defenderType: dStats.type,
    attackerAdvantage: hasAdvantage(aStats.type, dStats.type),
    defenderAdvantage: hasAdvantage(dStats.type, aStats.type),
    damageToAttacker: toAttacker,
    damageToDefender: toDefender,
    attackerDefense: aLeft,
    defenderDefense: dLeft,
  });

  for (const [tile, unit, left, pos] of [
    [from, aUnit, aLeft, c.from],
    [to, dUnit, dLeft, c.to],
  ] as const) {
    if (left > 0) continue;
    tile.units = tile.units.filter((u) => u.uid !== unit.uid);
    events.push({ type: 'unitDied', uid: unit.uid, card: unit.card, owner: unit.owner, pos });
  }
  return toAttacker + toDefender;
}

/** Every attacking unit strikes the fortification once (mutates `state`). */
function siege(state: GameState, events: GameEvent[]): void {
  const c = state.combat!;
  const to = getTile(state, c.to)!;
  const max = tileStats(state, c.to).fortification;
  const strikes = getTile(state, c.from)!.units.map((u) => ({ uid: u.uid, damage: siegeDamage(state, c.from, u.uid) }));
  const damage = strikes.reduce((sum, s) => sum + s.damage, 0);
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
    c.attackerUnit = c.defenderUnit = null;
  } else {
    events.push({ type: 'combatEnded', result: 'captured', attacker: c.attacker, defender: c.defender, from: c.from, to: c.to });
    state.combat = null;
  }
}

function end(state: GameState, events: GameEvent[], result: 'repelled' | 'stalemate' | 'held'): void {
  const c = state.combat!;
  events.push({ type: 'combatEnded', result, attacker: c.attacker, defender: c.defender, from: c.from, to: c.to });
  state.combat = null;
}
