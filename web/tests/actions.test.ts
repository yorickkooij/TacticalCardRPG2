import { describe, expect, it } from 'vitest';
import { BASE_AP, IllegalActionError, apply, getTile, harvest, harvestTotal, validate } from '../src/core';
import type { CardInstance, GameEvent } from '../src/core';
import { P1, P2, game, put, withHand, handUid, names } from './helpers';

const at = { x: 3, y: 3 };
const east = { x: 4, y: 3 };
const west = { x: 2, y: 3 };

const types = (events: GameEvent[]) => events.map((e) => e.type);

describe('apply: place', () => {
  it('places from hand, pays and emits paid + placed', () => {
    const s0 = withHand(put(game(), P1, at, 'Village'), P1, ['Knight', 'Farmer']);
    const { state, events } = apply(s0, { type: 'place', player: P1, uid: handUid(s0, P1, 'Knight'), pos: at });
    expect(getTile(state, at)!.units.map((u) => u.card)).toEqual(['Knight']);
    expect(names(state.players[0]!.hand)).toEqual(['Farmer']);
    expect(events).toEqual([
      { type: 'paid', player: P1, cost: { food: 2, metal: 2, ap: 1 } },
      { type: 'placed', player: P1, card: 'Knight', pos: at, uid: getTile(state, at)!.units[0]!.uid },
    ]);
    // input untouched
    expect(getTile(s0, at)!.units).toEqual([]);
    expect(names(s0.players[0]!.hand)).toEqual(['Knight', 'Farmer']);
  });

  it('removes only one copy of a duplicated card', () => {
    const s0 = withHand(game(), P1, ['Fields', 'Fields']);
    const { state } = apply(s0, { type: 'place', player: P1, uid: handUid(s0, P1, 'Fields'), pos: at });
    expect(names(state.players[0]!.hand)).toEqual(['Fields']);
  });

  it('free cards only pay the 1 AP play cost', () => {
    const s0 = withHand(game(), P1, ['Fields']);
    const { events } = apply(s0, { type: 'place', player: P1, uid: handUid(s0, P1, 'Fields'), pos: at });
    expect(events[0]).toEqual({ type: 'paid', player: P1, cost: { ap: 1 } });
    expect(types(events)).toEqual(['paid', 'placed']);
  });

  it('a unit costs 1 AP more for every earlier play of that same card', () => {
    const s = withHand(put(game(), P1, at, 'City'), P1, ['Farmer', 'Farmer']);
    const [first, second] = s.players[0]!.hand as [CardInstance, CardInstance];
    first.plays = 2; // e.g. died twice before
    const play = (uid: number) => apply(s, { type: 'place', player: P1, uid, pos: at });
    expect(play(first.uid).events[0]).toMatchObject({ cost: { food: 1, ap: 3 } });
    expect(play(second.uid).events[0]).toMatchObject({ cost: { food: 1, ap: 1 } }); // another copy: no extra
    expect(getTile(play(first.uid).state, at)!.units[0]).toMatchObject({ uid: first.uid, plays: 3 });
    s.players[0]!.resources.ap = 2;
    expect(validate(s, { type: 'place', player: P1, uid: first.uid, pos: at })).toEqual({ ok: false, reason: 'notEnoughAP' });
  });

  it('only units get dearer', () => {
    const s = withHand(game(), P1, ['Fields']);
    s.players[0]!.hand[0]!.plays = 3;
    const { events } = apply(s, { type: 'place', player: P1, uid: handUid(s, P1, 'Fields'), pos: at });
    expect(events[0]).toMatchObject({ cost: { ap: 1 } });
  });

  it('rejects cards that are not in hand', () => {
    const s0 = put(game(), P1, at, 'Village');
    expect(validate(s0, { type: 'place', player: P1, uid: 999, pos: at })).toEqual({
      ok: false,
      reason: 'notInHand',
    });
  });

  it('rejects illegal placement with the board reason', () => {
    const s0 = withHand(game(), P1, ['Farmer']);
    const action = { type: 'place', player: P1, uid: handUid(s0, P1, 'Farmer'), pos: at } as const;
    expect(validate(s0, action)).toEqual({ ok: false, reason: 'noTile' });
    expect(() => apply(s0, action)).toThrow(IllegalActionError);
  });
});

describe('harvest', () => {
  it('resets AP to the base value, then adds tile yields', () => {
    const s0 = put(game(), P1, at, 'Village', 'Farmer'); // 3 AP, 1 food
    put(s0, P1, east, 'Fields', 'Farmer'); // 3 food (synergy), 1 wood
    const { state } = harvest(s0, P1);
    expect(state.players[0]!.resources).toEqual({ food: 20 + 4, wood: 21, metal: 20, ap: BASE_AP + 3 });
  });

  it("only harvests the player's own tiles", () => {
    const s0 = put(game(), P1, at, 'Fields');
    put(s0, P2, east, 'Volcano');
    put(s0, null, west, 'Forest');
    expect(harvestTotal(s0, P1)).toEqual({ food: 1, wood: 1, metal: 0, ap: 0 });
    const { state } = harvest(s0, P1);
    expect(state.players[1]!.resources).toEqual(s0.players[1]!.resources);
  });

  it('emits apReset, then one event per tile per resource, grouped by resource', () => {
    const s0 = put(game(), P1, at, 'Village');
    put(s0, P1, east, 'Fields');
    const { events } = harvest(s0, P1);
    expect(events).toEqual([
      { type: 'apReset', player: P1, ap: BASE_AP },
      { type: 'harvested', player: P1, pos: east, resource: 'food', amount: 1 },
      { type: 'harvested', player: P1, pos: east, resource: 'wood', amount: 1 },
      { type: 'harvested', player: P1, pos: at, resource: 'ap', amount: 3 },
    ]);
  });

  it('harvest with no tiles only resets AP', () => {
    const { state, events } = harvest(game(), P1);
    expect(types(events)).toEqual(['apReset']);
    expect(state.players[0]!.resources.ap).toBe(BASE_AP);
  });

  it('includes the Miner bonus on Mountains', () => {
    const s0 = put(game(), P1, at, 'Mountains', 'Road', 'Miner');
    expect(harvestTotal(s0, P1).metal).toBe(1 + 1 + 1);
  });
});

describe('apply: City upgrade', () => {
  it('replaces the Village, keeps its contents and returns the Village to hand', () => {
    const s0 = withHand(put(game(), P1, at, 'Village', 'Knight', 'TownSquare'), P1, ['City']);
    const { state } = apply(s0, { type: 'place', player: P1, uid: handUid(s0, P1, 'City'), pos: at });
    const tile = getTile(state, at)!;
    expect(tile.card).toBe('City');
    expect(tile.units.map((u) => u.card)).toEqual(['Knight']);
    expect(tile.buildings.map((b) => b.card)).toEqual(['TownSquare']);
    expect(names(state.players[0]!.hand)).toEqual(['Village']);
  });
});
