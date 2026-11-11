import { describe, expect, it } from 'vitest';
import { canPlace, createGame, getTile, place } from '../src/core';
import { P1, P2, game, put } from './helpers';

const at = { x: 3, y: 3 };
const east = { x: 4, y: 3 };
const farAway = { x: 7, y: 0 };

const reason = (r: ReturnType<typeof canPlace>) => (r.ok ? 'ok' : r.reason);

describe('placing tiles', () => {
  it('your first tile can go anywhere', () => {
    expect(reason(canPlace(game(), P1, 'Village', farAway))).toBe('ok');
  });

  it('later tiles must touch one of your tiles', () => {
    const s = put(game(), P1, at, 'Village');
    expect(reason(canPlace(s, P1, 'Fields', east))).toBe('ok');
    expect(reason(canPlace(s, P1, 'Fields', farAway))).toBe('notAdjacent');
  });

  it("touching only an enemy tile doesn't count", () => {
    const s = put(game(), P1, at, 'Village');
    put(s, P2, farAway, 'Village');
    expect(reason(canPlace(s, P1, 'Fields', { x: 6, y: 0 }))).toBe('notAdjacent');
  });

  it('cannot place on an occupied cell or off the board', () => {
    const s = put(game(), P1, at, 'Village');
    expect(reason(canPlace(s, P1, 'Fields', at))).toBe('occupied');
    expect(reason(canPlace(s, P1, 'Fields', { x: -1, y: 0 }))).toBe('outOfBounds');
    expect(reason(canPlace(s, P1, 'Fields', { x: 8, y: 0 }))).toBe('outOfBounds');
  });
});

describe('placing units and buildings', () => {
  it('needs one of your own tiles', () => {
    const s = put(game(), P1, at, 'Village');
    put(s, P2, east, 'Village');
    expect(reason(canPlace(s, P1, 'Farmer', { x: 0, y: 0 }))).toBe('noTile');
    expect(reason(canPlace(s, P1, 'Farmer', east))).toBe('notOwner');
    expect(reason(canPlace(s, P1, 'Farmer', at))).toBe('ok');
  });

  it('respects unit capacity, and buildings can raise it', () => {
    const s = put(game(), P1, at, 'Fields', 'Farmer');
    expect(reason(canPlace(s, P1, 'Farmer', at))).toBe('noUnitSlot');
    put(s, P1, east, 'Village', 'Farmer', 'Miner', 'Lumberjack');
    expect(reason(canPlace(s, P1, 'Knight', east))).toBe('noUnitSlot');
  });

  it('Church adds a unit slot to a full village', () => {
    let s = put(game(), P1, at, 'Village', 'Farmer', 'Miner');
    expect(reason(canPlace(s, P1, 'Knight', at))).toBe('noUnitSlot');
    s = place(s, P1, 'Church', at);
    expect(reason(canPlace(s, P1, 'Knight', at))).toBe('ok');
  });

  it('respects building capacity', () => {
    const s = put(game(), P1, at, 'Lake', 'Inn');
    expect(reason(canPlace(s, P1, 'Castle', at))).toBe('noBuildingSlot');
  });

  it('Ocean holds nothing', () => {
    const s = put(game(), P1, at, 'Ocean');
    expect(reason(canPlace(s, P1, 'Farmer', at))).toBe('recruitLocation');
    expect(reason(canPlace(s, P1, 'Road', at))).toBe('noBuildingSlot');
  });

  it('Church, School and Town Square must go in a settlement', () => {
    const s = put(game(), P1, at, 'Volcano');
    put(s, P1, east, 'Village');
    for (const card of ['Church', 'School', 'TownSquare']) {
      expect(reason(canPlace(s, P1, card, at))).toBe('placeRequirement');
      expect(reason(canPlace(s, P1, card, east))).toBe('ok');
    }
  });

  it('City only goes on your own Village', () => {
    const s = put(game(), P1, at, 'Village', 'Knight');
    put(s, P1, east, 'Fields');
    put(s, P2, { x: 0, y: 0 }, 'Village');
    expect(reason(canPlace(s, P1, 'City', east))).toBe('placeRequirement');
    expect(reason(canPlace(s, P1, 'City', { x: 3, y: 4 }))).toBe('noTile');
    expect(reason(canPlace(s, P1, 'City', { x: 0, y: 0 }))).toBe('notOwner');
    expect(reason(canPlace(s, P1, 'City', at))).toBe('ok');
  });

  it('Roads go on land only: not in a settlement, not on Ocean or Lake', () => {
    const s = put(game(), P1, at, 'Fields');
    put(s, P1, east, 'Village');
    put(s, P1, { x: 2, y: 3 }, 'Lake');
    expect(reason(canPlace(s, P1, 'Road', at))).toBe('ok');
    expect(reason(canPlace(s, P1, 'Road', east))).toBe('placeRequirement');
    expect(reason(canPlace(s, P1, 'Road', { x: 2, y: 3 }))).toBe('placeRequirement');
  });

  it('Mountains need a Road before anything else', () => {
    let s = put(game(), P1, at, 'Mountains');
    expect(reason(canPlace(s, P1, 'Inn', at))).toBe('hostRequirement');
    expect(reason(canPlace(s, P1, 'Road', at))).toBe('ok');
    s = place(s, P1, 'Road', at); // the Road also grants +1 building slot
    expect(reason(canPlace(s, P1, 'Inn', at))).toBe('ok');
  });

  it('Mountains: a Miner can be recruited there once a Road makes room', () => {
    const s = put(game(), P1, at, 'Mountains');
    expect(reason(canPlace(s, P1, 'Miner', at))).not.toBe('ok');
    put(s, P1, at, 'Road');
    expect(reason(canPlace(s, P1, 'Miner', at))).toBe('ok');
    expect(reason(canPlace(s, P1, 'Farmer', at))).toBe('recruitLocation');
  });

  it('units are recruited in settlements, or on the tiles their card names', () => {
    const s = put(game(), P1, at, 'Village');
    put(s, P1, east, 'Forest');
    put(s, P1, { x: 2, y: 3 }, 'Fields');
    put(s, P1, { x: 3, y: 2 }, 'Volcano');
    // anything goes in the Village
    for (const u of ['Knight', 'Farmer', 'Lumberjack']) expect(reason(canPlace(s, P1, u, at)), u).toBe('ok');
    // workers on their home tile, fighters nowhere else
    expect(reason(canPlace(s, P1, 'Lumberjack', east))).toBe('ok');
    expect(reason(canPlace(s, P1, 'Farmer', east))).toBe('recruitLocation');
    expect(reason(canPlace(s, P1, 'Farmer', { x: 2, y: 3 }))).toBe('ok');
    expect(reason(canPlace(s, P1, 'Miner', { x: 3, y: 2 }))).toBe('ok');
    expect(reason(canPlace(s, P1, 'Knight', east))).toBe('recruitLocation');
  });

  it('Harbour needs a friendly Ocean or Lake on or next to the tile', () => {
    const s = put(game(), P1, at, 'Village');
    expect(reason(canPlace(s, P1, 'Harbour', at))).toBe('placeRequirement');

    put(s, P2, east, 'Ocean');
    expect(reason(canPlace(s, P1, 'Harbour', at))).toBe('placeRequirement');

    put(s, P1, east, 'Ocean');
    expect(reason(canPlace(s, P1, 'Harbour', at))).toBe('ok');
  });

  it('Harbour can go on a Lake itself', () => {
    const s = put(game(), P1, at, 'Lake');
    expect(reason(canPlace(s, P1, 'Harbour', at))).toBe('ok');
  });
});

describe('paying for cards', () => {
  it('rejects cards you cannot afford', () => {
    const s = createGame({ seed: 1, startingResources: { food: 2, wood: 4, metal: 0, ap: 0 } });
    put(s, P1, at, 'Village');
    expect(reason(canPlace(s, P1, 'Church', at))).toBe('cannotAfford');
    expect(reason(canPlace(s, P1, 'Knight', at))).toBe('cannotAfford');
    expect(reason(canPlace(s, P1, 'Archer', at))).toBe('ok');
  });

  it('place() deducts the cost and returns a new state', () => {
    const before = put(game(), P1, at, 'Village');
    const after = place(before, P1, 'Assassin', at);

    expect(after.players[0]!.resources).toEqual({ food: 18, wood: 19, metal: 19, ap: 20 });
    expect(getTile(after, at)!.units.map((u) => u.card)).toEqual(['Assassin']);
    // input untouched
    expect(before.players[0]!.resources).toEqual({ food: 20, wood: 20, metal: 20, ap: 20 });
    expect(getTile(before, at)!.units).toEqual([]);
  });

  it('place() throws on an illegal move', () => {
    expect(() => place(game(), P1, 'Farmer', at)).toThrow(/noTile/);
  });

  it('new instances get unique uids', () => {
    let s = place(game(), P1, 'Village', at);
    s = place(s, P1, 'Farmer', at);
    s = place(s, P1, 'Miner', at);
    const t = getTile(s, at)!;
    const uids = [t.uid, ...t.units.map((u) => u.uid)];
    expect(new Set(uids).size).toBe(3);
  });

  it('sprite variants are chosen deterministically from the seed', () => {
    const sprites = (seed: number) => {
      let s = place(game(seed), P1, 'Village', at);
      for (let i = 0; i < 2; i++) s = place(s, P1, 'Miner', at);
      return getTile(s, at)!.units.map((u) => u.sprite);
    };
    expect(sprites(42)).toEqual(sprites(42));
    for (const sprite of sprites(42)) expect(['Miner', 'Miner_female']).toContain(sprite);
  });
});
