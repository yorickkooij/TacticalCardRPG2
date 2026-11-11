import { describe, expect, it } from 'vitest';
import { BASE_AP, apply, createGame, createScenarioGame, getTile, quadrantOf, validate } from '../src/core';
import type { Scenario } from '../src/core';
import { SANDBOX, SCENARIOS } from '../src/data/scenarios';
import { emptyBoard4x4 } from '../src/data/scenarios/emptyBoard4x4';

import { P1, P2, handUid, names } from './helpers';

const found = (s: ReturnType<typeof createScenarioGame>, player: number, x: number, y: number) =>
  apply(s, { type: 'place', player, uid: handUid(s, player, 'Village'), pos: { x, y } });

describe('scenarios', () => {
  it('every registered scenario creates a valid game', () => {
    for (const sc of [...SCENARIOS, ...SANDBOX]) {
      const s = createScenarioGame(sc, { seed: 1 });
      expect(s.width).toBe(sc.width);
      expect(s.players).toHaveLength(sc.playerNames.length);
      expect(s.scenario).toBe(sc.id);
    }
  });

  it('empty 4×4 starts in the founding round with an empty board and just the Village in hand', () => {
    const s = createScenarioGame(emptyBoard4x4, { seed: 1 });
    expect(s.turn.phase).toBe('setup');
    expect(s.turn.player).toBe(P1);
    expect(s.setup).toEqual({ card: 'Village', exclusiveQuadrants: true });
    expect(s.board.flat().every((t) => t === null)).toBe(true);
    expect(s.players.every((p) => p.hand.length === 1 && p.hand[0]!.card === 'Village')).toBe(true);
  });

  it('deckTop cards are drawn first, in order, above the shuffled deck', () => {
    const sc: Scenario = { ...emptyBoard4x4, id: 'top', deck: { Fields: 5 }, deckTop: ['Farmer', 'Forest', 'Lake', 'Miner'] };
    const s = createScenarioGame(sc, { seed: 1 });
    const p = s.players[0]!;
    expect(p.deck).toHaveLength(9);
    expect(p.deck.slice(-4).map((c) => c.card).reverse()).toEqual(['Farmer', 'Forest', 'Lake', 'Miner']);
  });

  it('preset tiles and an immediate start', () => {
    const sc: Scenario = {
      ...emptyBoard4x4,
      id: 'preset',
      tiles: [
        { pos: { x: 0, y: 0 }, card: 'Village', owner: P1, contents: ['Farmer'] },
        { pos: { x: 3, y: 3 }, card: 'Forest', owner: null },
      ],
      start: { type: 'immediate' },
    };
    const s = createScenarioGame(sc, { seed: 1 });
    expect(s.turn.phase).toBe('place');
    expect(getTile(s, { x: 0, y: 0 })!.units).toHaveLength(1);
    expect(getTile(s, { x: 3, y: 3 })!.owner).toBeNull();
    // the first turn harvests like any other: base AP + Village's 3 AP
    expect(s.players[0]!.resources.ap).toBe(BASE_AP + 3);
  });
});

describe('founding round', () => {
  const start = () => createScenarioGame(emptyBoard4x4, { seed: 1 });

  it('quadrants split the board in four', () => {
    const s = start();
    expect(quadrantOf(s, { x: 1, y: 1 })).toBe(0);
    expect(quadrantOf(s, { x: 2, y: 0 })).toBe(1);
    expect(quadrantOf(s, { x: 0, y: 2 })).toBe(2);
    expect(quadrantOf(s, { x: 3, y: 3 })).toBe(3);
    const odd = createGame({ width: 5, height: 5, seed: 1 });
    // the middle row/column belongs to no quarter; all quarters are 2x2
    expect(quadrantOf(odd, { x: 2, y: 2 })).toBeNull();
    expect(quadrantOf(odd, { x: 2, y: 0 })).toBeNull();
    expect(quadrantOf(odd, { x: 0, y: 2 })).toBeNull();
    expect(quadrantOf(odd, { x: 1, y: 1 })).toBe(0);
    expect(quadrantOf(odd, { x: 3, y: 1 })).toBe(1);
    expect(quadrantOf(odd, { x: 4, y: 4 })).toBe(3);
  });

  it('the Village is played from the hand for free', () => {
    const s = start();
    const before = s.players[0]!.resources;
    const { state } = found(s, P1, 0, 0);
    expect(getTile(state, { x: 0, y: 0 })).toMatchObject({ card: 'Village', owner: P1 });
    expect(state.players[0]!.resources).toEqual(before);
    expect(state.players[0]!.hand).toEqual([]);
    expect(state.turn).toMatchObject({ phase: 'setup', player: P2 });
  });

  it("a later player can't settle in an occupied quadrant", () => {
    const { state } = found(start(), P1, 0, 0);
    const v = validate(state, { type: 'place', player: P2, uid: handUid(state, P2, 'Village'), pos: { x: 1, y: 1 } });
    expect(v).toEqual({ ok: false, reason: 'quadrantTaken' });
    expect(validate(state, { type: 'place', player: P2, uid: handUid(state, P2, 'Village'), pos: { x: 2, y: 1 } }).ok).toBe(true);
  });

  it('only the founding card, no skipping, no other actions', () => {
    const s = start();
    s.players[0]!.hand.push({ uid: 999, card: 'Fields', plays: 0 });
    expect(validate(s, { type: 'place', player: P1, uid: 999, pos: { x: 0, y: 0 } })).toEqual({ ok: false, reason: 'wrongPhase' });
    expect(validate(s, { type: 'endPhase', player: P1 }).ok).toBe(false);
    expect(validate(s, { type: 'draw', player: P1 }).ok).toBe(false);
    expect(validate(s, { type: 'place', player: P2, uid: handUid(s, P2, 'Village'), pos: { x: 3, y: 3 } })).toEqual({
      ok: false,
      reason: 'notYourTurn',
    });
  });

  it('after everyone founded, player 1 starts round 1 with a harvest', () => {
    const a = found(start(), P1, 0, 0).state;
    const { state, events } = found(a, P2, 3, 3);
    expect(state.setup).toBeNull();
    expect(state.turn).toMatchObject({ phase: 'place', player: P1, round: 1, drawn: 0, shuffled: 0 });
    expect(events.map((e) => e.type)).toContain('turnStarted');
    expect(state.players[0]!.resources.ap).toBe(BASE_AP + 3);
  });

  it('on odd boards nobody can found in the middle row or column', () => {
    const s = createGame({ width: 5, height: 5, seed: 1, setup: { card: 'Village', exclusiveQuadrants: true } });
    const at = (x: number, y: number) => validate(s, { type: 'place', player: P1, uid: handUid(s, P1, 'Village'), pos: { x, y } });
    expect(at(2, 0)).toEqual({ ok: false, reason: 'noQuadrant' });
    expect(at(4, 2)).toEqual({ ok: false, reason: 'noQuadrant' });
    expect(at(1, 1).ok).toBe(true);
    // without the quarter rule the middle is fine
    const free = createGame({ width: 5, height: 5, seed: 1, setup: { card: 'Village', exclusiveQuadrants: false } });
    expect(validate(free, { type: 'place', player: P1, uid: handUid(free, P1, 'Village'), pos: { x: 2, y: 0 } }).ok).toBe(true);
  });

  it('the quadrant rule can be switched off', () => {
    const board = { ...emptyBoard4x4, width: 6, height: 6 }; // quarters of 3×3
    const s = createScenarioGame({ ...board, start: { type: 'found', exclusiveQuadrants: false } }, { seed: 1 });
    const { state } = found(s, P1, 0, 0);
    expect(validate(state, { type: 'place', player: P2, uid: handUid(state, P2, 'Village'), pos: { x: 2, y: 2 } }).ok).toBe(true);
  });

  it('founded settlements may not share a side, but may touch corners', () => {
    const board = { ...emptyBoard4x4, width: 6, height: 6 };
    const s = createScenarioGame({ ...board, start: { type: 'found', exclusiveQuadrants: false } }, { seed: 1 });
    const { state } = found(s, P1, 2, 2);
    for (const pos of [{ x: 3, y: 2 }, { x: 2, y: 1 }])
      expect(validate(state, { type: 'place', player: P2, uid: handUid(state, P2, 'Village'), pos })).toEqual({ ok: false, reason: 'settlementTooClose' });
    for (const pos of [{ x: 3, y: 3 }, { x: 1, y: 1 }, { x: 4, y: 2 }])
      expect(validate(state, { type: 'place', player: P2, uid: handUid(state, P2, 'Village'), pos }).ok).toBe(true);
  });
});

describe('scenario decks', () => {
  it('the 4×4 demo deals its own deck: land, workers and two buildings, no fighters', () => {
    const s = createScenarioGame(emptyBoard4x4, { seed: 1 });
    for (const p of s.players) {
      expect(p.deck).toHaveLength(17);
      expect(names(p.deck).filter((c) => ['Knight', 'Archer', 'Assassin'].includes(c))).toEqual([]);
    }
    expect(names(s.players[0]!.deck)).not.toEqual(names(s.players[1]!.deck)); // shuffled per player
  });
});
