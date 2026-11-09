import { describe, expect, it } from 'vitest';
import { apply, attackTargets, exchangeDamage, getTile, hasAdvantage, unitStats, validate, fortificationLeft } from '../src/core';
import type { Action, GameEvent, GameState, Pos } from '../src/core';
import { P1, P2, game, put, unitUid } from './helpers';

const A = { x: 2, y: 2 }; // attacker tile (P1)
const D = { x: 3, y: 2 }; // defender tile (P2)

/** P1 to move, with tiles at A and D. */
function battle(attackerTile: string[], defenderTile: string[]): GameState {
  const s = game();
  s.turn.phase = 'move';
  put(s, P1, A, attackerTile[0]!, ...attackerTile.slice(1));
  put(s, P2, D, defenderTile[0]!, ...defenderTile.slice(1));
  return s;
}

const attack = (from: Pos = A, to: Pos = D): Action => ({ type: 'attack', player: P1, from, to });
const pickU = (player: number, unit: number): Action => ({ type: 'pickUnit', player, unit });

function run(s: GameState, ...actions: Action[]): { state: GameState; events: GameEvent[] } {
  let state = s;
  const events: GameEvent[] = [];
  for (const a of actions) {
    const r = apply(state, a);
    state = r.state;
    events.push(...r.events);
  }
  return { state, events };
}
const types = (events: GameEvent[]) => events.map((e) => e.type);

describe('type advantage', () => {
  it.each([
    ['ranged', 'melee', true],
    ['melee', 'stealth', true],
    ['stealth', 'ranged', true],
    ['melee', 'ranged', false],
    ['stealth', 'melee', false],
    ['ranged', 'stealth', false],
    ['melee', 'melee', false],
  ] as const)('%s vs %s', (mine, theirs, edge) => {
    expect(hasAdvantage(mine, theirs)).toBe(edge);
  });

  it('the winning type deals +2', () => {
    expect(exchangeDamage({ type: 'melee', attack: 5, defense: 8 }, 'stealth')).toBe(7);
    expect(exchangeDamage({ type: 'melee', attack: 5, defense: 8 }, 'melee')).toBe(5);
    expect(exchangeDamage({ type: 'melee', attack: 5, defense: 8 }, 'ranged')).toBe(5);
  });
});

describe('starting a fight', () => {
  it('only in the move phase, from your tile with units, to an adjacent enemy tile', () => {
    const s = battle(['Village', 'Knight'], ['Fields', 'Farmer']);
    put(s, P1, { x: 2, y: 3 }, 'Fields');
    put(s, P2, { x: 5, y: 2 }, 'Fields', 'Farmer');
    expect(validate(s, attack()).ok).toBe(true);
    expect(validate(s, attack(A, { x: 5, y: 2 }))).toEqual({ ok: false, reason: 'notAdjacent' });
    expect(validate(s, attack(A, { x: 2, y: 3 }))).toEqual({ ok: false, reason: 'ownTile' });
    expect(validate(s, attack({ x: 2, y: 3 }, { x: 3, y: 3 }))).toEqual({ ok: false, reason: 'noTile' });
    s.turn.phase = 'place';
    expect(validate(s, attack())).toEqual({ ok: false, reason: 'wrongPhase' });
  });

  it('needs units on the attacking tile', () => {
    const s = battle(['Village'], ['Fields', 'Farmer']);
    expect(validate(s, attack())).toEqual({ ok: false, reason: 'noUnits' });
  });

  it('attackTargets lists adjacent enemy tiles', () => {
    const s = battle(['Village', 'Knight'], ['Fields']);
    put(s, null, { x: 2, y: 1 }, 'Forest');
    expect(attackTargets(s, P1, A)).toEqual([{ x: 2, y: 1 }, D]);
  });

  it('a tile can attack once per turn', () => {
    const s0 = battle(['Village', 'Knight', 'Archer'], ['Fields', 'Farmer']);
    const knight = unitUid(s0, A, 'Knight');
    // Knight (5 +1 Archer ally) vs the lone Farmer (4 defense): one exchange, tile captured
    let { state } = run(s0, attack(), pickU(P1, knight));
    expect(state.combat?.stage).toBe('occupy');
    ({ state } = run(state, { type: 'occupy', player: P1, units: [] }));
    put(state, P2, D, 'Fields', 'Farmer'); // retake for the test
    expect(validate(state, attack())).toEqual({ ok: false, reason: 'alreadyAttacked' });
  });

  it('nothing else can happen during a fight', () => {
    const s0 = battle(['Village', 'Knight', 'Archer'], ['Village', 'Assassin', 'Farmer']);
    const { state } = run(s0, attack());
    expect(state.combat).not.toBeNull();
    expect(validate(state, { type: 'endPhase', player: P1 })).toEqual({ ok: false, reason: 'inCombat' });
    expect(validate(state, { type: 'move', player: P1, from: A, to: D, units: [] })).toEqual({ ok: false, reason: 'inCombat' });
  });
});

describe('choosing fighters', () => {
  it('the attacker picks first, in the open; then the defender answers', () => {
    const s0 = battle(['Village', 'Knight', 'Archer'], ['Village', 'Assassin', 'Farmer']);
    let { state, events } = run(s0, attack());
    expect(types(events)).toEqual(['combatStarted']);
    expect(state.combat).toMatchObject({ stage: 'pickUnits', attackerUnit: null, defenderUnit: null });

    const assassin = unitUid(state, D, 'Assassin');
    expect(validate(state, pickU(P2, assassin))).toEqual({ ok: false, reason: 'waitForAttacker' });

    const knight = unitUid(state, A, 'Knight');
    expect(validate(state, pickU(P1, assassin))).toEqual({ ok: false, reason: 'invalidChoice' });
    ({ state, events } = run(state, pickU(P1, knight)));
    expect(events).toEqual([]);
    expect(state.combat).toMatchObject({ attackerUnit: knight, defenderUnit: null });
    expect(validate(state, pickU(P1, unitUid(state, A, 'Archer')))).toEqual({ ok: false, reason: 'alreadyChosen' });

    ({ state, events } = run(state, pickU(P2, assassin)));
    expect(events[0]).toEqual({ type: 'fightersChosen', attackerUnit: knight, defenderUnit: assassin });
  });

  it('players outside the fight cannot pick', () => {
    const s0 = battle(['Village', 'Knight', 'Archer'], ['Village', 'Farmer']);
    const s = run(s0, attack()).state;
    s.combat!.defender = 99;
    expect(validate(s, pickU(P2, unitUid(s, D, 'Farmer')))).toEqual({ ok: false, reason: 'notInCombat' });
  });

  it('a lone unit is picked automatically', () => {
    const s0 = battle(['Village', 'Knight', 'Archer'], ['Village', 'Farmer']);
    let { state } = run(s0, attack());
    expect(state.combat).toMatchObject({ attackerUnit: null, defenderUnit: null }); // attacker has a choice
    const r = run(state, pickU(P1, unitUid(state, A, 'Archer')));
    expect(types(r.events).slice(0, 2)).toEqual(['fightersChosen', 'exchange']); // lone Farmer answers by itself
  });
});

describe('duels', () => {
  it('both hit at once; the winning type deals +2', () => {
    // lone Archer (ranged 4) is answered by a Knight (melee 5): ranged beats melee
    const s0 = battle(['Village', 'Archer'], ['Village', 'Knight', 'Assassin']);
    const { events } = run(s0, attack(), pickU(P2, unitUid(s0, D, 'Knight')));
    expect(events.find((e) => e.type === 'exchange')).toMatchObject({
      attackerType: 'ranged',
      defenderType: 'melee',
      attackerAdvantage: true,
      defenderAdvantage: false,
      damageToDefender: 6,
      damageToAttacker: 5,
      attackerDefense: 1,
      defenderDefense: 2,
    });
  });

  it('the defender can counter the attacker’s pick', () => {
    // lone Archer: the Assassin (stealth beats ranged, +1 Knight ally) deals 5+1+2 and kills it at once
    const s0 = battle(['Village', 'Archer'], ['Village', 'Knight', 'Assassin']);
    const { state, events } = run(s0, attack(), pickU(P2, unitUid(s0, D, 'Assassin')));
    expect(events.find((e) => e.type === 'exchange')).toMatchObject({ damageToAttacker: 8, defenderAdvantage: true });
    expect(events.at(-1)).toMatchObject({ type: 'combatEnded', result: 'repelled' });
    expect(getTile(state, A)!.units).toEqual([]);
  });

  it('fighters keep exchanging until one dies; damage stays after the fight', () => {
    const s0 = battle(['Village', 'Farmer'], ['Village', 'Knight']); // 2 vs 5, defense 4 vs 8
    const { state, events } = run(s0, attack());
    expect(types(events)).toEqual(['combatStarted', 'fightersChosen', 'exchange', 'unitDied', 'combatEnded']);
    expect(events.at(-1)).toMatchObject({ result: 'repelled' });
    const knight = getTile(state, D)!.units[0]!;
    expect(unitStats(state, D, knight.uid)).toMatchObject({ maxDefense: 8, defense: 6 });
  });

  it('a duel can take several exchanges, and both can fall', () => {
    const s0 = battle(['Village', 'Knight'], ['Village', 'Knight']); // 5 each, defense 8
    const { state, events } = run(s0, attack());
    expect(types(events)).toEqual(['combatStarted', 'fightersChosen', 'exchange', 'exchange', 'unitDied', 'unitDied', 'combatEnded']);
    expect(events.at(-1)).toMatchObject({ result: 'repelled' }); // nobody left to strike the fortification
    expect(getTile(state, D)!.owner).toBe(P2);
  });

  it('a death means picking new fighters, attacker first', () => {
    const s0 = battle(['Village', 'Knight', 'Archer'], ['Village', 'Assassin', 'Farmer']);
    const knight = unitUid(s0, A, 'Knight');
    // Knight (5 +1 ally +2 melee beats stealth) kills the Assassin in one exchange, taking 5
    const { state, events } = run(s0, attack(), pickU(P1, knight), pickU(P2, unitUid(s0, D, 'Assassin')));
    expect(types(events)).toEqual(['combatStarted', 'fightersChosen', 'exchange', 'unitDied']);
    expect(state.combat).toMatchObject({ stage: 'pickUnits', attackerUnit: null, defenderUnit: null });
    expect(unitStats(state, A, knight).defense).toBe(8 - 5);
  });

  it('synergies count in combat (Castle defends)', () => {
    const s0 = battle(['Village', 'Farmer'], ['Village', 'Castle', 'Farmer']);
    const { events } = run(s0, attack());
    // attacker deals 2, defender (castle +1) deals 3
    expect(events.find((e) => e.type === 'exchange')).toMatchObject({ damageToDefender: 2, damageToAttacker: 3 });
  });
});

describe('capture', () => {
  it('an undefended tile is captured at once; buildings change owner; units may move in', () => {
    const s0 = battle(['Village', 'Knight', 'Archer'], ['Village', 'Inn']);
    getTile(s0, D)!.fortificationDamage = 3; // fortification already down
    let { state, events } = run(s0, attack());
    expect(types(events)).toEqual(['combatStarted', 'captured']);
    const tile = getTile(state, D)!;
    expect(tile.owner).toBe(P1);
    expect(tile.buildings.map((b) => b.owner)).toEqual([P1]);
    expect(state.combat!.stage).toBe('occupy');

    const knight = unitUid(state, A, 'Knight');
    ({ state, events } = run(state, { type: 'occupy', player: P1, units: [knight] }));
    expect(types(events)).toEqual(['occupied', 'combatEnded']);
    expect(getTile(state, D)!.units.map((u) => u.card)).toEqual(['Knight']);
    expect(getTile(state, A)!.units.map((u) => u.card)).toEqual(['Archer']);
    expect(state.combat).toBeNull();
  });

  it('winning the last fight captures the tile', () => {
    const s0 = battle(['Village', 'Knight'], ['Fields', 'Farmer']);
    const { state, events } = run(s0, attack());
    expect(types(events)).toEqual(['combatStarted', 'fightersChosen', 'exchange', 'unitDied', 'captured']);
    expect(getTile(state, D)!.owner).toBe(P1);
  });

  it('cannot move in more units than fit', () => {
    const s0 = battle(['Village', 'Knight', 'Archer'], ['Fields']);
    const { state } = run(s0, attack());
    expect(validate(state, { type: 'occupy', player: P1, units: uids(state, A) })).toEqual({
      ok: false,
      reason: 'tooManyUnits',
    });
    expect(validate(state, { type: 'occupy', player: P2, units: [] })).toEqual({ ok: false, reason: 'notInCombat' });
  });

  it('tiles without unit slots are captured without an occupy step', () => {
    const s0 = battle(['Village', 'Knight'], ['Ocean']);
    const { state, events } = run(s0, attack());
    expect(types(events)).toEqual(['combatStarted', 'captured', 'combatEnded']);
    expect(getTile(state, D)!.owner).toBe(P1);
    expect(state.combat).toBeNull();
  });

  it('neutral tiles can be taken', () => {
    const s = game();
    s.turn.phase = 'move';
    put(s, P1, A, 'Village', 'Knight');
    put(s, null, D, 'Forest');
    const { state, events } = run(s, attack());
    expect(events[0]).toMatchObject({ type: 'combatStarted', defender: null });
    expect(getTile(state, D)!.owner).toBe(P1);
  });
});

function uids(s: GameState, pos: Pos) {
  return getTile(s, pos)!.units.map((u) => u.uid);
}

describe('fortification', () => {
  it('an empty settlement holds out: every attacking unit strikes its fortification once', () => {
    const s0 = battle(['Village', 'Farmer'], ['Village']); // Farmer melee 2; Village fortification 3
    const { state, events } = run(s0, attack());
    expect(types(events)).toEqual(['combatStarted', 'siege', 'combatEnded']);
    expect(events.find((e) => e.type === 'siege')).toMatchObject({ damage: 2, left: 1, max: 3 });
    expect(events.at(-1)).toMatchObject({ type: 'combatEnded', result: 'held' });
    expect(getTile(state, D)!.owner).toBe(P2);
    expect(getTile(state, A)!.units[0]!.damage).toBe(0); // no return fire
  });

  it('strikes add up, each unit striking for its attack; at 0 the tile is captured', () => {
    const s0 = battle(['Village', 'Farmer', 'Miner'], ['Village']); // 2 + 1
    const { state, events } = run(s0, attack());
    expect(types(events)).toEqual(['combatStarted', 'siege', 'fortificationFell', 'captured']);
    expect(getTile(state, D)!.owner).toBe(P1);
    expect(state.combat!.stage).toBe('occupy');
  });

  it('defending units are fought first; the fortification only once they are gone', () => {
    const s0 = battle(['Village', 'Knight'], ['Village', 'Farmer']);
    const { state, events } = run(s0, attack());
    expect(types(events)).toEqual(['combatStarted', 'fightersChosen', 'exchange', 'unitDied', 'siege', 'fortificationFell', 'captured']);
    expect(getTile(state, D)!.owner).toBe(P1);
  });

  it('a Castle adds fortification; land tiles have none', () => {
    const s = battle(['Village', 'Knight'], ['Village', 'Castle']);
    expect(fortificationLeft(s, D)).toBe(6);
    put(s, P2, { x: 3, y: 3 }, 'Fields');
    expect(fortificationLeft(s, { x: 3, y: 3 })).toBe(0);
  });

  it("damage stays and is repaired 1 at the start of the owner's turn", () => {
    const s0 = battle(['Village', 'Farmer'], ['Village']);
    let { state } = run(s0, attack());
    expect(fortificationLeft(state, D)).toBe(1);
    state = apply(state, { type: 'endPhase', player: P1 }).state; // to P2's turn
    expect(state.turn.player).toBe(P2);
    expect(fortificationLeft(state, D)).toBe(2);
  });
});
