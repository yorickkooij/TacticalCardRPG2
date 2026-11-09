import { describe, expect, it } from 'vitest';
import { apply, canActFrom, findRoute, getTile, groupAllowance, hasMovesLeft, movementLeft, routesFrom, stepCost, unitStats, validate, withinReach } from '../src/core';
import type { Action, GameState, Pos } from '../src/core';
import { P1, P2, game, put } from './helpers';

/** A game already in P1's move phase. */
function moveGame(): GameState {
  const s = game();
  s.turn.phase = 'move';
  return s;
}

const p = (x: number, y: number): Pos => ({ x, y });
const uids = (s: GameState, pos: Pos) => getTile(s, pos)!.units.map((u) => u.uid);
const move = (from: Pos, to: Pos, units: number[]): Action => ({ type: 'move', player: P1, from, to, units });

describe('step costs', () => {
  it('uses the tile travel cost, with a minimum of 1', () => {
    const s = moveGame();
    put(s, P1, p(0, 0), 'Fields');
    put(s, P1, p(1, 0), 'Forest');
    put(s, P1, p(2, 0), 'Mountains');
    put(s, P1, p(3, 0), 'Mountains', 'Road');
    put(s, P1, p(4, 0), 'Fields', 'Road'); // travel cost 0 → 1
    expect([0, 1, 2, 3, 4].map((x) => stepCost(s, p(x, 0), P1))).toEqual([1, 2, 5, 2, 1]);
  });

  it('enemy, neutral, empty and impassable tiles block', () => {
    const s = moveGame();
    put(s, P2, p(0, 0), 'Fields');
    put(s, null, p(1, 0), 'Fields');
    put(s, P1, p(2, 0), 'Ocean');
    expect([0, 1, 2, 3].map((x) => stepCost(s, p(x, 0), P1))).toEqual([null, null, null, null]);
  });
});

describe('routes', () => {
  it('finds the cheapest route, not the shortest', () => {
    // Row 0: Village – Mountains – Fields   (direct: 5 + 1 = 6)
    // Row 1: Fields  – Fields    – Fields   (around: 1 + 1 + 1 + 1 = 4)
    const s = moveGame();
    put(s, P1, p(0, 0), 'Village');
    put(s, P1, p(1, 0), 'Mountains');
    put(s, P1, p(2, 0), 'Fields');
    for (const x of [0, 1, 2]) put(s, P1, p(x, 1), 'Fields');
    const r = findRoute(s, p(0, 0), p(2, 0), P1)!;
    expect(r.cost).toBe(4);
    expect(r.path).toEqual([p(0, 0), p(0, 1), p(1, 1), p(2, 1), p(2, 0)]);
  });

  it('the start tile is free, the destination is paid', () => {
    const s = moveGame();
    put(s, P1, p(0, 0), 'Mountains');
    put(s, P1, p(1, 0), 'Forest');
    expect(findRoute(s, p(0, 0), p(1, 0), P1)!.cost).toBe(2);
    expect(findRoute(s, p(1, 0), p(0, 0), P1)!.cost).toBe(5);
  });

  it('no route across enemy territory', () => {
    const s = moveGame();
    put(s, P1, p(0, 0), 'Village');
    put(s, P2, p(1, 0), 'Fields');
    put(s, P1, p(2, 0), 'Fields');
    expect(findRoute(s, p(0, 0), p(2, 0), P1)).toBeNull();
  });

  it('routesFrom lists every reachable tile and respects a cost budget', () => {
    const s = moveGame();
    put(s, P1, p(0, 0), 'Village');
    put(s, P1, p(1, 0), 'Fields');
    put(s, P1, p(2, 0), 'Forest');
    put(s, P1, p(3, 0), 'Fields');
    const all = routesFrom(s, p(0, 0), P1);
    expect([...all.keys()].sort()).toEqual(['1,0', '2,0', '3,0']);
    expect(all.get('3,0')!.cost).toBe(4);
    expect([...routesFrom(s, p(0, 0), P1, 3).keys()].sort()).toEqual(['1,0', '2,0']);
  });
});

describe('move action', () => {
  function twoTiles() {
    const s = moveGame();
    put(s, P1, p(0, 0), 'Village', 'Knight', 'Archer', 'Farmer');
    put(s, P1, p(1, 0), 'Forest'); // 2 unit slots, travel cost 2
    return s;
  }

  it('moves the chosen units for free; each spends the path cost in movement points', () => {
    const s0 = twoTiles();
    const [knight, archer, farmer] = uids(s0, p(0, 0));
    const { state, events } = apply(s0, move(p(0, 0), p(1, 0), [knight!, archer!]));
    expect(uids(state, p(0, 0))).toEqual([farmer]);
    expect(uids(state, p(1, 0))).toEqual([knight, archer]);
    expect(state.players[0]!.resources).toEqual(s0.players[0]!.resources); // no AP
    expect(getTile(state, p(1, 0))!.units.map(movementLeft)).toEqual([0, 0]); // Forest costs 2 of 2
    expect(events).toEqual([
      { type: 'moved', player: P1, from: p(0, 0), to: p(1, 0), units: [knight, archer], path: [p(0, 0), p(1, 0)], cost: 2 },
    ]);
  });

  it('unit synergies follow the units', () => {
    const s0 = twoTiles();
    const [knight, archer] = uids(s0, p(0, 0));
    expect(unitStats(s0, p(0, 0), knight!).attack).toBe(6); // Archer ally
    let { state } = apply(s0, move(p(0, 0), p(1, 0), [knight!]));
    expect(unitStats(state, p(1, 0), knight!).attack).toBe(5); // Archer stayed behind
    state = apply(state, move(p(0, 0), p(1, 0), [archer!])).state;
    expect(unitStats(state, p(1, 0), knight!).attack).toBe(6); // reunited
  });

  it('keeps damage on moved units', () => {
    const s0 = twoTiles();
    getTile(s0, p(0, 0))!.units[0]!.damage = 3;
    const { state } = apply(s0, move(p(0, 0), p(1, 0), [uids(s0, p(0, 0))[0]!]));
    expect(getTile(state, p(1, 0))!.units[0]!.damage).toBe(3);
  });

  it('rejects moves that do not fit the destination', () => {
    const s0 = twoTiles();
    expect(validate(s0, move(p(0, 0), p(1, 0), uids(s0, p(0, 0))))).toEqual({ ok: false, reason: 'noUnitSlot' });
  });

  it('a group moves as far as its slowest unit can', () => {
    const s = moveGame();
    put(s, P1, p(0, 0), 'Village', 'Assassin', 'Farmer'); // 3 and 2 movement
    for (const x of [1, 2, 3]) put(s, P1, p(x, 0), 'Volcano'); // cost 1, room for 2
    const [assassin, farmer] = uids(s, p(0, 0));
    expect(groupAllowance(s, p(0, 0), [assassin!, farmer!])).toEqual({ points: 2, fresh: true });
    expect(validate(s, move(p(0, 0), p(3, 0), [assassin!, farmer!]))).toEqual({ ok: false, reason: 'noMovementLeft' });
    expect(validate(s, move(p(0, 0), p(3, 0), [assassin!])).ok).toBe(true);
    expect(validate(s, move(p(0, 0), p(2, 0), [assassin!, farmer!])).ok).toBe(true);
  });

  it('a unit that has not moved yet can always take one step, however rough', () => {
    const one = { path: [p(0, 0), p(1, 0)], cost: 5 };
    const two = { path: [p(0, 0), p(1, 0), p(2, 0)], cost: 5 };
    expect(withinReach(one, { points: 2, fresh: true })).toBe(true); // single step, unmoved
    expect(withinReach(one, { points: 2, fresh: false })).toBe(false); // already moved this turn
    expect(withinReach(two, { points: 2, fresh: true })).toBe(false); // more than one step
    expect(withinReach({ ...two, cost: 2 }, { points: 2, fresh: false })).toBe(true); // within points
  });

  it('a unit with points left but not fresh is held to its points', () => {
    const s0 = moveGame();
    put(s0, P1, p(0, 0), 'Village', 'Farmer'); // 2 movement
    put(s0, P1, p(1, 0), 'Forest'); // cost 2
    const [farmer] = uids(s0, p(0, 0));
    getTile(s0, p(0, 0))!.units[0]!.moved = 1;
    expect(validate(s0, move(p(0, 0), p(1, 0), [farmer!]))).toEqual({ ok: false, reason: 'noMovementLeft' });
    getTile(s0, p(0, 0))!.units[0]!.moved = 0;
    expect(validate(s0, move(p(0, 0), p(1, 0), [farmer!])).ok).toBe(true);
  });

  it('rejects bad unit selections', () => {
    const s0 = twoTiles();
    const [knight] = uids(s0, p(0, 0));
    expect(validate(s0, move(p(0, 0), p(1, 0), []))).toEqual({ ok: false, reason: 'noUnitsSelected' });
    expect(validate(s0, move(p(0, 0), p(1, 0), [9999]))).toEqual({ ok: false, reason: 'unitNotHere' });
    expect(validate(s0, move(p(0, 0), p(1, 0), [knight!, knight!]))).toEqual({ ok: false, reason: 'unitNotHere' });
    expect(validate(s0, move(p(0, 0), p(0, 0), [knight!]))).toEqual({ ok: false, reason: 'sameTile' });
  });

  it('rejects moves to tiles that are not yours or not connected', () => {
    const s0 = twoTiles();
    put(s0, P2, p(0, 1), 'Fields');
    put(s0, P1, p(5, 5), 'Fields');
    const [knight] = uids(s0, p(0, 0));
    expect(validate(s0, move(p(0, 0), p(0, 1), [knight!]))).toEqual({ ok: false, reason: 'notOwner' });
    expect(validate(s0, move(p(0, 0), p(5, 5), [knight!]))).toEqual({ ok: false, reason: 'noPath' });
    expect(validate(s0, move(p(0, 0), p(3, 3), [knight!]))).toEqual({ ok: false, reason: 'noTile' });
  });

  it('only in the move phase', () => {
    const s0 = twoTiles();
    s0.turn.phase = 'place';
    expect(validate(s0, move(p(0, 0), p(1, 0), [uids(s0, p(0, 0))[0]!]))).toEqual({ ok: false, reason: 'wrongPhase' });
  });

  it('units can keep moving while their points last; points come back next turn', () => {
    let s = moveGame();
    put(s, P1, p(0, 0), 'Village', 'Knight');
    put(s, P1, p(1, 0), 'Fields');
    put(s, P1, p(2, 0), 'Fields');
    const [knight] = uids(s, p(0, 0));
    s = apply(s, move(p(0, 0), p(1, 0), [knight!])).state;
    s = apply(s, move(p(1, 0), p(2, 0), [knight!])).state; // 1 + 1 = 2 of 2
    expect(validate(s, move(p(2, 0), p(1, 0), [knight!]))).toEqual({ ok: false, reason: 'noMovementLeft' });
    // P2's turn and back: fresh points
    s = apply(s, { type: 'endPhase', player: P1 }).state;
    s = apply(s, { type: 'endPhase', player: P2 }).state;
    s = apply(s, { type: 'endPhase', player: P2 }).state;
    s = apply(s, { type: 'endPhase', player: P1 }).state;
    expect(movementLeft(getTile(s, p(2, 0))!.units[0]!)).toBe(2);
    expect(validate(s, move(p(2, 0), p(1, 0), [knight!])).ok).toBe(true);
  });
});

describe('anything left to do in the movement phase', () => {
  it('no units means nothing to do', () => {
    const s = moveGame();
    put(s, P1, p(0, 0), 'Village');
    put(s, P1, p(1, 0), 'Fields');
    expect(hasMovesLeft(s, P1)).toBe(false);
  });

  it('a unit with somewhere to go can move; once spent it cannot', () => {
    const s = moveGame();
    put(s, P1, p(0, 0), 'Village', 'Farmer');
    put(s, P1, p(1, 0), 'Fields');
    expect(hasMovesLeft(s, P1)).toBe(true);
    expect(canActFrom(s, P1, p(1, 0))).toBe(false); // no units there
    getTile(s, p(0, 0))!.units[0]!.moved = 2;
    expect(hasMovesLeft(s, P1)).toBe(false);
  });

  it('a unit with nowhere to go has nothing to do', () => {
    const s = moveGame();
    put(s, P1, p(0, 0), 'Village', 'Farmer');
    expect(hasMovesLeft(s, P1)).toBe(false);
  });

  it('an attack still counts, also when asked during placement', () => {
    const s = moveGame();
    put(s, P1, p(0, 0), 'Village', 'Farmer');
    put(s, P2, p(1, 0), 'Fields');
    getTile(s, p(0, 0))!.units[0]!.moved = 2;
    expect(hasMovesLeft(s, P1)).toBe(true);
    s.turn.phase = 'place';
    expect(hasMovesLeft(s, P1)).toBe(true);
    s.turn.attackedFrom.push('0,0');
    expect(hasMovesLeft(s, P1)).toBe(false);
  });
});
