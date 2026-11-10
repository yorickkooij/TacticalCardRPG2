import { describe, expect, it } from 'vitest';
import { BASE_AP, HAND_LIMIT, OPENING_DRAW, STARTING_RESOURCES, apply, createGame, getTile, hasPlaysLeft, validate } from '../src/core';
import type { Action, GameEvent, GameState } from '../src/core';
import { STARTER_DECK, expandDeck } from '../src/data/decks';
import { P1, P2, TEST_PURSE, game, put, withHand, handUid, names } from './helpers';

const types = (events: GameEvent[]) => events.map((e) => e.type);
const run = (s: GameState, ...actions: Action[]) => actions.reduce((st, a) => apply(st, a).state, s);
const end = (player: number): Action => ({ type: 'endPhase', player });
const draw = (player: number): Action => ({ type: 'draw', player });

describe('new game', () => {
  it("starts in the first player's placement phase", () => {
    const s = game();
    expect(s.turn).toEqual({ player: P1, phase: 'place', round: 1, day: 1, drawn: 0, shuffled: 0, attackedFrom: [] });
  });

  it('everyone starts with a small purse; the first turn harvests like any other', () => {
    expect(STARTING_RESOURCES).toEqual({ food: 3, wood: 2, metal: 1, ap: 0 });
    const s = createGame({ seed: 1 });
    expect(s.players[0]!.resources).toEqual({ ...STARTING_RESOURCES, ap: BASE_AP });
    expect(s.players[1]!.resources).toEqual(STARTING_RESOURCES);
  });

  it('everyone starts with a Village in hand and a shuffled starter deck', () => {
    const s = game();
    const expected = expandDeck(STARTER_DECK).sort();
    for (const p of s.players) {
      expect(p.hand[0]!.card).toBe('Village');
      expect(names([...p.deck, ...p.hand.slice(1)]).sort()).toEqual(expected);
    }
    expect(names(s.players[0]!.deck)).not.toEqual(names(s.players[1]!.deck));
  });

  it(`the first turn opens with ${OPENING_DRAW} free cards drawn`, () => {
    const s = game();
    expect(s.players[0]!.hand).toHaveLength(1 + OPENING_DRAW);
    expect(names(s.players[1]!.hand)).toEqual(['Village']); // P2 draws when their turn starts
    expect(s.turn.drawn).toBe(0); // the turn's first paid draw is still free

    const r = apply(run(s, end(P1)), end(P1));
    expect(r.state.players[1]!.hand).toHaveLength(1 + OPENING_DRAW);
    expect(r.events.filter((e) => e.type === 'drew')).toHaveLength(OPENING_DRAW);

    // no free cards from round 2 on
    const later = run(r.state, end(P2), end(P2));
    expect(later.turn).toMatchObject({ player: P1, round: 2 });
    expect(later.players[0]!.hand).toHaveLength(1 + OPENING_DRAW);
  });

  it('the opening draw stops at the deck size', () => {
    const s = createGame({ seed: 1, deck: ['Fields'] });
    expect(names(s.players[0]!.hand)).toEqual(['Village', 'Fields']);
    expect(s.players[0]!.deck).toEqual([]);
  });

  it('shuffling is deterministic per seed', () => {
    expect(createGame({ seed: 7 }).players[0]!.deck).toEqual(createGame({ seed: 7 }).players[0]!.deck);
    expect(names(createGame({ seed: 7 }).players[0]!.deck)).not.toEqual(names(createGame({ seed: 8 }).players[0]!.deck));
  });

  it('rejects unknown cards in a custom deck', () => {
    expect(() => createGame({ deck: ['Dragon'] })).toThrow(/Unknown card/);
  });
});

describe('turn order and phases', () => {
  it('only the active player may act', () => {
    const s = game();
    expect(validate(s, draw(P2))).toEqual({ ok: false, reason: 'notYourTurn' });
    expect(validate(s, end(P2))).toEqual({ ok: false, reason: 'notYourTurn' });
    expect(validate(s, { type: 'place', player: P2, uid: handUid(s, P2, 'Village'), pos: { x: 0, y: 0 } })).toEqual({
      ok: false,
      reason: 'notYourTurn',
    });
  });

  it('place → move → next player', () => {
    let s = game();
    let r = apply(s, end(P1));
    expect(r.state.turn.phase).toBe('move');
    expect(r.events).toEqual([{ type: 'phaseChanged', player: P1, phase: 'move' }]);

    r = apply(r.state, end(P1));
    s = r.state;
    expect(s.turn).toEqual({ player: P2, phase: 'place', round: 1, day: 2, drawn: 0, shuffled: 0, attackedFrom: [] });
    expect(types(r.events)).toEqual(['apExpired', 'turnStarted', 'apReset', 'drew', 'drew', 'drew', 'phaseChanged']);
  });

  it('cards cannot be placed or drawn during the move phase', () => {
    const s = run(game(), end(P1));
    expect(validate(s, draw(P1))).toEqual({ ok: false, reason: 'wrongPhase' });
    expect(validate(s, { type: 'place', player: P1, uid: handUid(s, P1, 'Village'), pos: { x: 0, y: 0 } })).toEqual({
      ok: false,
      reason: 'wrongPhase',
    });
  });

  it('round increments when play returns to the first player', () => {
    const s = run(game(), end(P1), end(P1), end(P2), end(P2));
    expect(s.turn).toMatchObject({ player: P1, phase: 'place', round: 2 });
  });

  it('the new player harvests at the start of their turn', () => {
    const s0 = put(game(), P2, { x: 5, y: 2 }, 'Fields', 'Farmer');
    const { state, events } = apply(run(s0, end(P1)), end(P1));
    // AP resets to BASE_AP (the Fields/Farmer make food and wood, no AP)
    expect(state.players[1]!.resources).toEqual({ food: 23, wood: 21, metal: 20, ap: BASE_AP });
    expect(types(events)).toEqual(['apExpired', 'turnStarted', 'apReset', 'harvested', 'harvested', 'drew', 'drew', 'drew', 'phaseChanged']);
  });

  it('unspent AP is lost when the turn ends; other resources are kept', () => {
    const { state, events } = apply(run(game(), end(P1)), end(P1));
    expect(state.players[0]!.resources).toEqual({ ...TEST_PURSE, ap: 0 });
    expect(events[0]).toEqual({ type: 'apExpired', player: P1, amount: TEST_PURSE.ap });
  });

  it('no apExpired event when all AP was spent', () => {
    const s = run(game(), end(P1));
    s.players[0]!.resources.ap = 0;
    expect(types(apply(s, end(P1)).events)).not.toContain('apExpired');
  });
});

describe('drawing cards', () => {
  it('moves the top card of the deck into the hand; the first draw is free', () => {
    const s0 = game();
    const top = s0.players[0]!.deck.at(-1)!;
    const { state, events } = apply(s0, draw(P1));
    expect(state.players[0]!.hand).toEqual([...s0.players[0]!.hand, top]);
    expect(state.players[0]!.deck).toHaveLength(s0.players[0]!.deck.length - 1);
    expect(state.players[0]!.resources.ap).toBe(TEST_PURSE.ap);
    expect(state.turn.drawn).toBe(1);
    expect(events).toEqual([{ type: 'drew', player: P1, card: top }]);
  });

  it('the n-th draw of a turn costs n - 1 AP; the count resets next turn', () => {
    let s = game();
    s.players[0]!.resources.ap = 2;
    s = run(s, draw(P1), draw(P1)); // 0 + 1
    expect(s.players[0]!.resources.ap).toBe(1);
    expect(validate(s, draw(P1))).toEqual({ ok: false, reason: 'notEnoughAP' }); // 3rd costs 2, 1 left
    s = run(s, end(P1), end(P1), end(P2), end(P2));
    expect(s.turn.drawn).toBe(0);
    s.players[0]!.resources.ap = 0;
    expect(validate(s, draw(P1)).ok).toBe(true);
  });

  it(`stops at a hand of ${HAND_LIMIT}`, () => {
    const s = withHand(game(), P1, Array.from({ length: HAND_LIMIT }, () => 'Fields'));
    expect(validate(s, draw(P1))).toEqual({ ok: false, reason: 'handFull' });
  });

  it('cannot draw from an empty deck', () => {
    const s = createGame({ seed: 1, deck: ['Fields', 'Fields', 'Fields', 'Fields'], startingResources: TEST_PURSE });
    s.players[0]!.resources.ap = 5;
    const after = run(s, draw(P1)); // 3 opening cards + 1
    expect(validate(after, draw(P1))).toEqual({ ok: false, reason: 'deckEmpty' });
  });
});

describe('a short game', () => {
  it('from nothing: found, then live off the harvest', () => {
    // The real start: no resources, no base AP, a free founding round.
    let s = createGame({
      seed: 3,
      deck: Array.from({ length: 20 }, () => 'Fields'),
      startingHand: [],
      setup: { card: 'Village', exclusiveQuadrants: true },
    });
    s = run(
      s,
      { type: 'place', player: P1, uid: handUid(s, P1, 'Village'), pos: { x: 1, y: 1 } },
      { type: 'place', player: P2, uid: handUid(s, P2, 'Village'), pos: { x: 6, y: 4 } },
    );
    // P1's first turn: the Village yields 3 AP
    expect(s.turn).toMatchObject({ player: P1, phase: 'place', round: 1 });
    expect(s.players[0]!.resources).toEqual({ ...STARTING_RESOURCES, ap: BASE_AP + 3 });
    expect(names(s.players[0]!.hand)).toEqual(['Fields', 'Fields', 'Fields']); // the free opening draw
    s = run(s, draw(P1), { type: 'place', player: P1, uid: handUid(s, P1, 'Fields'), pos: { x: 2, y: 1 } }); // 0 + 1 AP
    expect(s.players[0]!.resources.ap).toBe(BASE_AP + 2);
    s = run(s, end(P1), end(P1), end(P2), end(P2));
    // P1's second turn: Village (3 AP) + Fields (1 food, 1 wood); last turn's leftover AP expired
    expect(s.turn).toMatchObject({ player: P1, round: 2 });
    expect(s.players[0]!.resources).toEqual({ food: 4, wood: 3, metal: 1, ap: BASE_AP + 3 });
    expect(names(s.players[0]!.hand)).toEqual(['Fields', 'Fields', 'Fields']);
    expect(s.players[1]!.resources.ap).toBe(0);
  });
});

describe('shuffling the deck', () => {
  const shuffle = (player: number): Action => ({ type: 'shuffle', player });

  it('the first shuffle of a turn is free and keeps the same cards', () => {
    const s0 = game();
    const { state, events } = apply(s0, shuffle(P1));
    expect(state.players[0]!.resources.ap).toBe(TEST_PURSE.ap);
    expect(names(state.players[0]!.deck).sort()).toEqual(names(s0.players[0]!.deck).sort());
    expect(state.players[0]!.deck).not.toEqual(s0.players[0]!.deck);
    expect(types(events)).toEqual(['shuffled']);
  });

  it('the n-th shuffle costs n - 1 AP; the count resets next turn', () => {
    let s = run(game(), shuffle(P1), shuffle(P1), shuffle(P1)); // 0 + 1 + 2
    expect(s.players[0]!.resources.ap).toBe(TEST_PURSE.ap - 3);
    expect(apply(s, shuffle(P1)).events[0]).toEqual({ type: 'paid', player: P1, cost: { ap: 3 } });
    s = run(s, end(P1), end(P1), end(P2), end(P2));
    expect(s.turn.shuffled).toBe(0);
  });

  it('only in the placement phase, with AP, and a deck of 2+', () => {
    expect(validate(run(game(), end(P1)), shuffle(P1))).toEqual({ ok: false, reason: 'wrongPhase' });
    const poor = run(game(), shuffle(P1)); // the 2nd shuffle costs 1
    poor.players[0]!.resources.ap = 0;
    expect(validate(poor, shuffle(P1))).toEqual({ ok: false, reason: 'notEnoughAP' });
    expect(validate(createGame({ seed: 1, deck: ['Fields'] }), shuffle(P1))).toEqual({ ok: false, reason: 'deckTooSmall' });
  });
});

describe('playing a card costs AP', () => {
  it('1 AP on top of the card cost', () => {
    const s0 = game();
    const { state, events } = apply(s0, { type: 'place', player: P1, uid: handUid(s0, P1, 'Village'), pos: { x: 0, y: 0 } });
    expect(state.players[0]!.resources.ap).toBe(TEST_PURSE.ap - 1);
    expect(events[0]).toEqual({ type: 'paid', player: P1, cost: { food: 2, wood: 2, ap: 1 } });
  });

  it('cannot play without AP', () => {
    const s = game();
    s.players[0]!.resources.ap = 0;
    expect(validate(s, { type: 'place', player: P1, uid: handUid(s, P1, 'Village'), pos: { x: 0, y: 0 } })).toEqual({
      ok: false,
      reason: 'notEnoughAP',
    });
  });
});

describe('anything left to do in the placement phase', () => {
  it('a draw counts; with no deck, only a card that fits somewhere does', () => {
    const s = game();
    put(s, P1, { x: 0, y: 0 }, 'Village');
    expect(hasPlaysLeft(s, P1)).toBe(true); // can draw
    s.players[0]!.deck = [];
    withHand(s, P1, ['Harbour']); // needs water: nowhere to put it
    expect(hasPlaysLeft(s, P1)).toBe(false);
    withHand(s, P1, ['Fields']);
    expect(hasPlaysLeft(s, P1)).toBe(true);
  });
});

describe('idle players', () => {
  it('an idle player heals and harvests, then the turn passes straight back', () => {
    const s = createGame({ seed: 1, idle: [2], startingHand: [], deck: ['Fields'] });
    put(s, P1, { x: 0, y: 0 }, 'Village');
    put(s, P2, { x: 3, y: 3 }, 'Village', 'Knight');
    getTile(s, { x: 3, y: 3 })!.units[0]!.damage = 3;
    let next = apply(s, { type: 'endPhase', player: P1 }).state;
    const { state, events } = apply(next, { type: 'endPhase', player: P1 });
    next = state;
    expect(next.turn).toMatchObject({ player: P1, round: 2, phase: 'place' });
    expect(next.players[1]!.idle).toBe(true);
    expect(getTile(next, { x: 3, y: 3 })!.units[0]!.damage).toBe(1); // Village heals 2
    expect(events.filter((e) => e.type === 'turnStarted').map((e) => e.player)).toEqual([P2, P1]);
  });

  it('player 1 cannot be idle', () => {
    expect(() => createGame({ idle: [1] })).toThrow();
  });
});

describe('regenerating units', () => {
  it('a Vampire loses all its damage at the end of any turn; others keep theirs', () => {
    const s = createGame({ seed: 1, startingHand: [], deck: ['Fields'] });
    put(s, P1, { x: 0, y: 0 }, 'Fields');
    put(s, P2, { x: 3, y: 3 }, 'Fields', 'Vampire');
    put(s, P2, { x: 3, y: 2 }, 'Forest', 'Knight');
    getTile(s, { x: 3, y: 3 })!.units[0]!.damage = 4;
    getTile(s, { x: 3, y: 2 })!.units[0]!.damage = 4;
    const next = run(s, { type: 'endPhase', player: P1 }, { type: 'endPhase', player: P1 });
    expect(next.turn.player).toBe(P2);
    expect(getTile(next, { x: 3, y: 3 })!.units[0]!.damage).toBe(0);
    expect(getTile(next, { x: 3, y: 2 })!.units[0]!.damage).toBe(4); // Forest has no regen
  });
});

describe('noMovePhase', () => {
  it('ending placement ends the turn', () => {
    const s = createGame({ seed: 1, noMovePhase: true });
    const next = run(s, end(P1));
    expect(next.turn.player).toBe(P2);
    expect(next.turn.phase).toBe('place');
  });
});
