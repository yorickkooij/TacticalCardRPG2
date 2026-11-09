import { describe, expect, it } from 'vitest';
import { apply, attackTargets, exchangeDamage, getTile, hasAdvantage, unitStats, validate, fortificationLeft } from '../src/core';
import type { Action, GameEvent, GameState, Pos } from '../src/core';
import { P1, P2, game, put, unitUid, withHand } from './helpers';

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
const hit = (unit: number, target: number | null): Action => ({ type: 'strike', player: P1, unit, target });
const endBattle: Action = { type: 'endBattle', player: P1 };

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
    ['neutral', 'melee', false],
    ['neutral', 'stealth', false],
    ['ranged', 'neutral', false],
    ['melee', 'neutral', false],
    ['stealth', 'neutral', false],
  ] as const)('%s vs %s', (mine, theirs, edge) => {
    expect(hasAdvantage(mine, theirs)).toBe(edge);
  });

  it('the winning type deals double; no penalty for the losing type', () => {
    expect(exchangeDamage({ type: 'melee', attack: 5, defense: 8 }, 'stealth')).toBe(10);
    expect(exchangeDamage({ type: 'melee', attack: 5, defense: 8 }, 'neutral')).toBe(5);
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
    let { state } = run(s0, attack(), hit(knight, unitUid(s0, D, 'Farmer')));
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

describe('the battle round', () => {
  it('only the attacker acts; each unit attacks once, at a target of its choice', () => {
    const s0 = battle(['Village', 'Knight', 'Archer'], ['Village', 'Assassin', 'Farmer']);
    let { state, events } = run(s0, attack());
    expect(types(events)).toEqual(['combatStarted']);
    expect(state.combat).toMatchObject({ stage: 'attack', spent: [] });

    const knight = unitUid(state, A, 'Knight');
    const farmer = unitUid(state, D, 'Farmer');
    expect(validate(state, { type: 'strike', player: P2, unit: farmer, target: knight })).toEqual({ ok: false, reason: 'notInCombat' });
    expect(validate(state, hit(farmer, knight))).toEqual({ ok: false, reason: 'invalidChoice' });
    expect(validate(state, hit(knight, null))).toEqual({ ok: false, reason: 'defendersRemain' });

    ({ state, events } = run(state, hit(knight, farmer)));
    expect(types(events)).toEqual(['exchange', 'unitDied']);
    expect(state.combat!.spent).toEqual([knight]);
    expect(validate(state, hit(knight, unitUid(state, D, 'Assassin')))).toEqual({ ok: false, reason: 'unitSpent' });
  });

  it('strike + counter: both hit once; the winning type deals double', () => {
    // Witch (ranged 2/6) at a Knight (melee 3/6): ranged beats melee, 2×2; both survive
    const s0 = battle(['Village', 'Witch', 'Farmer'], ['Village', 'Knight']);
    const { state, events } = run(s0, attack(), hit(unitUid(s0, A, 'Witch'), unitUid(s0, D, 'Knight')));
    expect(events.find((e) => e.type === 'exchange')).toMatchObject({
      attackerType: 'ranged',
      defenderType: 'melee',
      attackerAdvantage: true,
      defenderAdvantage: false,
      damageToDefender: 4,
      damageToAttacker: 3,
      attackerDefense: 3,
      defenderDefense: 2,
    });
    expect(state.combat).not.toBeNull(); // the Farmer can still attack
  });

  it('a bad match-up gets punished by the counter', () => {
    // Archer at the Assassin (stealth beats ranged, +1 Knight ally): (3+1)×2 kills the 4-defense Archer
    const s0 = battle(['Village', 'Archer'], ['Village', 'Knight', 'Assassin']);
    const { state, events } = run(s0, attack(), hit(unitUid(s0, A, 'Archer'), unitUid(s0, D, 'Assassin')));
    expect(events.find((e) => e.type === 'exchange')).toMatchObject({ damageToAttacker: 8, defenderAdvantage: true });
    expect(events.at(-1)).toMatchObject({ type: 'combatEnded', result: 'repelled' });
    expect(getTile(state, A)!.units).toEqual([]);
  });

  it('no fight to the death: one exchange, damage stays after the battle', () => {
    const s0 = battle(['Village', 'Knight'], ['Village', 'Knight']); // 3 each, defense 6
    const { state, events } = run(s0, attack(), hit(unitUid(s0, A, 'Knight'), unitUid(s0, D, 'Knight')));
    expect(types(events)).toEqual(['combatStarted', 'exchange', 'combatEnded']);
    expect(events.at(-1)).toMatchObject({ result: 'held' }); // every attacker has attacked
    expect(state.combat).toBeNull();
    const k = getTile(state, D)!.units[0]!;
    expect(unitStats(state, D, k.uid)).toMatchObject({ maxDefense: 6, defense: 3 });
  });

  it('a Witch hits every defender; only her target strikes back', () => {
    // Witch (ranged 2/6) at the Knight: ×2 vs melee, ×1 vs the neutral Queen (whose aura gives the Knight +1)
    const s0 = battle(['Village', 'Witch'], ['Village', 'Knight', 'Queen']);
    const knight = unitUid(s0, D, 'Knight');
    const queen = unitUid(s0, D, 'Queen');
    const { state, events } = run(s0, attack(), hit(unitUid(s0, A, 'Witch'), knight));
    const hits = events.filter((e) => e.type === 'exchange');
    expect(hits).toEqual([
      expect.objectContaining({ defenderUnit: knight, damageToDefender: 4, damageToAttacker: 3, attackerDefense: 3 }),
      expect.objectContaining({ defenderUnit: queen, damageToDefender: 2, damageToAttacker: 0, splash: true, attackerAdvantage: false }),
    ]);
    expect(types(events)).not.toContain('unitDied');
    expect(getTile(state, D)!.units.map((u) => u.damage)).toEqual([4, 2]);
  });

  it('several attackers can gang up on one defender', () => {
    const s0 = battle(['Village', 'Knight', 'Assassin'], ['Village', 'Knight']);
    const target = unitUid(s0, D, 'Knight');
    // Knight 3 + Assassin (3+1 with a Knight) = 7 against defense 6; neither kills it alone
    const { state } = run(s0, attack(), hit(unitUid(s0, A, 'Knight'), target), hit(unitUid(s0, A, 'Assassin'), target));
    expect(getTile(state, D)!.units).toEqual([]);
  });

  it('the attacker may end the battle early', () => {
    const s0 = battle(['Village', 'Knight', 'Archer'], ['Village', 'Farmer']);
    const { state, events } = run(s0, attack(), endBattle);
    expect(types(events)).toEqual(['combatStarted', 'combatEnded']);
    expect(events.at(-1)).toMatchObject({ result: 'held' });
    expect(state.combat).toBeNull();
    expect(validate(state, endBattle)).toEqual({ ok: false, reason: 'noCombat' });
  });

  it('synergies count in combat (Castle defends)', () => {
    const s0 = battle(['Village', 'Farmer'], ['Village', 'Castle', 'Farmer']);
    const { events } = run(s0, attack(), hit(unitUid(s0, A, 'Farmer'), unitUid(s0, D, 'Farmer')));
    // attacker deals 1, defender (castle +1) deals 2
    expect(events.find((e) => e.type === 'exchange')).toMatchObject({ damageToDefender: 1, damageToAttacker: 2 });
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

  it('defeating the last defender of an unfortified tile captures it', () => {
    const s0 = battle(['Village', 'Knight'], ['Fields', 'Farmer']);
    const { state, events } = run(s0, attack(), hit(unitUid(s0, A, 'Knight'), unitUid(s0, D, 'Farmer')));
    expect(types(events)).toEqual(['combatStarted', 'exchange', 'unitDied', 'captured']);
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
    const { state, events } = run(s, attack(), hit(unitUid(s, A, 'Knight'), null)); // Forest: fortification 1
    expect(events[0]).toMatchObject({ type: 'combatStarted', defender: null });
    expect(getTile(state, D)!.owner).toBe(P1);
  });
});

function uids(s: GameState, pos: Pos) {
  return getTile(s, pos)!.units.map((u) => u.uid);
}

describe('fortification', () => {
  it('with the defenders gone, an attack hits the fortification (no return fire)', () => {
    const s0 = battle(['Village', 'Farmer'], ['Village']); // Farmer attack 1; Village fortification 3
    let { state, events } = run(s0, attack());
    expect(types(events)).toEqual(['combatStarted']); // the fortification is still up
    ({ state, events } = run(state, hit(unitUid(state, A, 'Farmer'), null)));
    expect(types(events)).toEqual(['siege', 'combatEnded']);
    expect(events[0]).toMatchObject({ damage: 1, left: 2, max: 3 });
    expect(events.at(-1)).toMatchObject({ type: 'combatEnded', result: 'held' });
    expect(getTile(state, D)!.owner).toBe(P2);
    expect(getTile(state, A)!.units[0]!.damage).toBe(0);
  });

  it('strikes add up; at 0 the tile is captured', () => {
    const s0 = battle(['Village', 'Townsfolk', 'Farmer'], ['Village']); // 2 + 1
    const { state, events } = run(s0, attack(), hit(unitUid(s0, A, 'Townsfolk'), null), hit(unitUid(s0, A, 'Farmer'), null));
    expect(types(events)).toEqual(['combatStarted', 'siege', 'siege', 'fortificationFell', 'captured']);
    expect(getTile(state, D)!.owner).toBe(P1);
    expect(state.combat!.stage).toBe('occupy');
  });

  it('only attacks left over after the defenders fall can hit the fortification', () => {
    const s0 = battle(['Village', 'Knight', 'Farmer'], ['Village', 'Farmer']);
    const { state, events } = run(
      s0,
      attack(),
      hit(unitUid(s0, A, 'Knight'), unitUid(s0, D, 'Farmer')),
      hit(unitUid(s0, A, 'Farmer'), null),
    );
    expect(types(events)).toEqual(['combatStarted', 'exchange', 'unitDied', 'siege', 'combatEnded']);
    expect(fortificationLeft(state, D)).toBe(2);
    expect(getTile(state, D)!.owner).toBe(P2);
  });

  it('a Castle adds fortification; land tiles have none', () => {
    const s = battle(['Village', 'Knight'], ['Village', 'Castle']);
    expect(fortificationLeft(s, D)).toBe(6);
    put(s, P2, { x: 3, y: 3 }, 'Fields');
    expect(fortificationLeft(s, { x: 3, y: 3 })).toBe(0);
  });

  it("the owner's tiles heal by their regen when the owner's turn starts (Village: 2)", () => {
    const s0 = battle(['Village', 'Townsfolk'], ['Village', 'Knight']);
    // the Townsfolk dies, the Knight takes 2
    const { state } = run(s0, attack(), hit(unitUid(s0, A, 'Townsfolk'), unitUid(s0, D, 'Knight')));
    const knight = getTile(state, D)!.units[0]!;
    getTile(state, D)!.fortificationDamage = 2;
    const { state: next, events } = apply(state, { type: 'endPhase', player: P1 }); // to P2's turn
    expect(next.turn.player).toBe(P2);
    expect(getTile(next, D)!.units[0]!.damage).toBe(0);
    expect(fortificationLeft(next, D)).toBe(3);
    expect(events.find((e) => e.type === 'healed')).toEqual({ type: 'healed', pos: D, units: 2, fortification: 2 });
    expect(knight.damage).toBe(2); // the old state is untouched
  });

  it('damage beyond the regen stays; tiles only heal on their own turn', () => {
    const s0 = battle(['Village', 'Knight'], ['Fields', 'Knight']); // Village heals 2, Fields 1
    getTile(s0, A)!.units[0]!.damage = 5;
    getTile(s0, D)!.units[0]!.damage = 5;
    const { state } = apply(s0, { type: 'endPhase', player: P1 }); // to P2's turn
    expect(getTile(state, A)!.units[0]!.damage).toBe(5); // P1's tile waits for P1's turn
    expect(getTile(state, D)!.units[0]!.damage).toBe(4);
  });

  it('a tile without regen does not heal', () => {
    const s0 = battle(['Village'], ['Forest', 'Knight']);
    getTile(s0, D)!.units[0]!.damage = 3;
    const { state, events } = apply(s0, { type: 'endPhase', player: P1 });
    expect(getTile(state, D)!.units[0]!.damage).toBe(3);
    expect(types(events)).not.toContain('healed');
  });
});

describe('killed units', () => {
  it("return to their owner's hand", () => {
    const s0 = battle(['Village', 'Archer'], ['Village', 'Knight']); // 6 dmg on the Knight
    getTile(s0, D)!.units[0]!.damage = 2;
    const { state } = run(s0, attack(), hit(unitUid(s0, A, 'Archer'), unitUid(s0, D, 'Knight')));
    expect(getTile(state, D)!.units).toEqual([]);
    // the same card (same uid), so its play count comes back with it
    expect(state.players[1]!.hand.at(-1)).toEqual({ uid: unitUid(s0, D, 'Knight'), card: 'Knight', plays: 0 });
  });

  it('a unit that dies and is replayed costs 1 AP more each time', () => {
    let s = battle(['Village', 'Knight'], ['Village']);
    withHand(s, P1, ['Archer']);
    s.turn.phase = 'place';
    const archer = s.players[0]!.hand[0]!.uid;
    const place = (): Action => ({ type: 'place', player: P1, uid: archer, pos: A });
    let r = run(s, place());
    expect(r.events[0]).toMatchObject({ type: 'paid', cost: { ap: 1 } });
    expect(unitUid(r.state, A, 'Archer')).toBe(archer); // on the board it keeps its card's uid
    s = r.state;
    s.turn.phase = 'move';
    const knight = unitUid(s, A, 'Knight');
    put(s, P2, D, 'Village', 'Assassin', 'Knight'); // Assassin (3+1)×2 kills the Archer
    getTile(s, A)!.units = getTile(s, A)!.units.filter((u) => u.uid !== knight);
    r = run(s, attack(), hit(archer, unitUid(s, D, 'Assassin')));
    expect(r.state.players[0]!.hand).toEqual([{ uid: archer, card: 'Archer', plays: 1 }]);
    s = r.state;
    s.turn.phase = 'place';
    r = run(s, place());
    expect(r.events[0]).toMatchObject({ type: 'paid', cost: { ap: 2 } });
  });
});
