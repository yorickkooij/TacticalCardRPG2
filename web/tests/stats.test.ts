import { describe, expect, it } from 'vitest';
import { statSources, tileStats, unitStats, getTile } from '../src/core';
import { P1, P2, game, put, unitUid } from './helpers';

const at = { x: 3, y: 3 };
const east = { x: 4, y: 3 };
const farEast = { x: 5, y: 3 };

describe('tile base stats', () => {
  it.each([
    ['Fields', { food: 1, wood: 1, metal: 0, ap: 0 }, 1, 1, 1],
    ['Volcano', { food: 1, wood: 0, metal: 1, ap: 0 }, 2, 2, 2],
    ['Mountains', { food: 0, wood: 0, metal: 1, ap: 0 }, 0, 1, 3],
    ['Forest', { food: 0, wood: 1, metal: 0, ap: 0 }, 2, 1, 2],
    ['Ocean', { food: 1, wood: 0, metal: 0, ap: 0 }, 0, 0, null],
    ['Lake', { food: 1, wood: 0, metal: 0, ap: 0 }, 1, 1, 2],
    ['Village', { food: 0, wood: 0, metal: 0, ap: 3 }, 2, 1, 1],
    ['City', { food: 0, wood: 0, metal: 0, ap: 5 }, 4, 3, 1],
  ] as const)('%s', (card, yields, unitSlots, buildingSlots, travelCost) => {
    const s = put(game(), P1, at, card);
    const stats = tileStats(s, at);
    expect(stats.yield).toEqual(yields);
    expect(stats.unitSlots).toBe(unitSlots);
    expect(stats.buildingSlots).toBe(buildingSlots);
    expect(stats.travelCost).toBe(travelCost);
    expect(stats.activeEffects).toEqual([]);
  });
});

describe('natural fortification', () => {
  it.each([['Forest', 1], ['Volcano', 2], ['Mountains', 2], ['Fields', 0], ['Lake', 0]] as const)('%s: %i', (card, fort) => {
    expect(tileStats(put(game(), P1, at, card), at).fortification).toBe(fort);
  });
});

describe('contents add to the tile', () => {
  it('unit and building yields are summed into the tile', () => {
    const s = put(game(), P1, at, 'Village', 'Miner', 'Lumberjack', 'Inn', 'School');
    expect(tileStats(s, at).yield).toEqual({ food: 0, wood: 1, metal: 1, ap: 4 });
  });

  it('Road: -1 travel cost, +1 unit slot, +1 building slot', () => {
    const s = put(game(), P1, at, 'Fields', 'Road');
    const stats = tileStats(s, at);
    expect(stats.yield.ap).toBe(0);
    expect(stats.travelCost).toBe(0);
    expect(stats.unitSlots).toBe(2);
    expect(stats.buildingSlots).toBe(2);
  });

  it('Church and Castle add unit slots, School adds a building slot', () => {
    const s = put(game(), P1, at, 'Village', 'Church', 'Castle', 'School');
    expect(tileStats(s, at).unitSlots).toBe(4);
    expect(tileStats(s, at).buildingSlots).toBe(2);
  });

  it('units do not make a tile more expensive to cross', () => {
    const s = put(game(), P1, at, 'Village', 'Knight', 'Archer');
    expect(tileStats(s, at).travelCost).toBe(1);
  });
});

describe('tile synergies', () => {
  it('Farmer on Fields: +1 food (3 total), and the bonus belongs to the Farmer', () => {
    const s = put(game(), P1, at, 'Fields', 'Farmer');
    const stats = tileStats(s, at);
    expect(stats.yield.food).toBe(3);
    expect(stats.activeEffects.map((a) => [a.source, a.effect.label])).toEqual([['Farmer', 'Working the Fields']]);
  });

  it('Lumberjack in a Forest: +1 wood (3 total)', () => {
    const s = put(game(), P1, at, 'Forest', 'Lumberjack');
    expect(tileStats(s, at).yield.wood).toBe(3);
  });

  it('Miner on a Volcano: +1 metal (3 total)', () => {
    const s = put(game(), P1, at, 'Volcano', 'Miner');
    expect(tileStats(s, at).yield.metal).toBe(3);
  });

  it('workers off their home tile get no bonus', () => {
    const s = put(game(), P1, at, 'Village', 'Farmer', 'Lumberjack', 'Miner');
    expect(tileStats(s, at).yield).toEqual({ food: 1, wood: 1, metal: 1, ap: 3 });
  });

  it('Forest + Lumberjack: +1 wood (3 total)', () => {
    const s = put(game(), P1, at, 'Forest', 'Lumberjack');
    expect(tileStats(s, at).yield.wood).toBe(3);
  });

  it('Mountains + Road: travel cost 5 - 2 (bonus) - 1 (road) = 2', () => {
    const s = put(game(), P1, at, 'Mountains', 'Road');
    expect(tileStats(s, at).travelCost).toBe(2);
  });

  it('Miner on Mountains: Mountains 1 + Miner 1 + bonus 1', () => {
    const s = put(game(), P1, at, 'Mountains', 'Road', 'Miner');
    expect(tileStats(s, at).yield.metal).toBe(3);
  });

  it('Miner next to Mountains: no bonus', () => {
    const s = put(game(), P1, at, 'Mountains');
    put(s, P1, east, 'Village', 'Miner');
    expect(tileStats(s, east).yield.metal).toBe(1);
  });

  it('effects switch off again when their condition stops holding', () => {
    const s = put(game(), P1, at, 'Fields', 'Farmer');
    getTile(s, at)!.units = [];
    expect(tileStats(s, at).yield.food).toBe(1);
  });
});

describe('court and town units', () => {
  it('Jester: 1 AP with a Queen and 1 AP with a King, separately', () => {
    expect(tileStats(put(game(), P1, at, 'City', 'Jester'), at).yield.ap).toBe(5);
    expect(tileStats(put(game(), P1, at, 'City', 'Jester', 'Queen'), at).yield.ap).toBe(6);
    expect(tileStats(put(game(), P1, at, 'City', 'Jester', 'King'), at).yield.ap).toBe(6);
    expect(tileStats(put(game(), P1, at, 'City', 'Jester', 'King', 'Queen'), at).yield.ap).toBe(7);
  });

  it('King: +1 attack to every other unit here; Queen: +1 defense, +1 more with the King', () => {
    let s = put(game(), P1, at, 'City', 'Knight', 'King');
    expect(unitStats(s, at, unitUid(s, at, 'Knight')).attack).toBe(4);
    s = put(game(), P1, at, 'City', 'Knight', 'Queen');
    expect(unitStats(s, at, unitUid(s, at, 'Knight')).maxDefense).toBe(7);
    s = put(game(), P1, at, 'City', 'Knight', 'Queen', 'King');
    expect(unitStats(s, at, unitUid(s, at, 'Knight'))).toMatchObject({ attack: 4, maxDefense: 8 });
    // Auras skip the unit that gives them
    expect(unitStats(s, at, unitUid(s, at, 'Queen'))).toMatchObject({ attack: 3, maxDefense: 8 });
    expect(unitStats(s, at, unitUid(s, at, 'King'))).toMatchObject({ attack: 4, maxDefense: 11 });
  });

  it('Plague Doctor adds 1 regen to its tile', () => {
    expect(tileStats(put(game(), P1, at, 'Forest', 'PlagueDoctor'), at).regen).toBe(1);
    expect(tileStats(put(game(), P1, at, 'Village', 'PlagueDoctor'), at).regen).toBe(3);
  });

  it('Townsfolk bring 1 AP in a settlement only', () => {
    expect(tileStats(put(game(), P1, at, 'Village', 'Townsfolk'), at).yield.ap).toBe(4);
    expect(tileStats(put(game(), P1, at, 'Fields', 'Townsfolk'), at).yield.ap).toBe(0);
  });
});

describe('unit synergies', () => {
  it('base stats without allies', () => {
    const s = put(game(), P1, at, 'Village', 'Knight');
    const k = unitStats(s, at, unitUid(s, at, 'Knight'));
    expect(k).toMatchObject({ type: 'melee', attack: 3, maxDefense: 6, defense: 6 });
    expect(k.activeEffects).toEqual([]);
  });

  it('Archer with Assassin: +1 attack', () => {
    const s = put(game(), P1, at, 'Village', 'Archer', 'Assassin');
    expect(unitStats(s, at, unitUid(s, at, 'Archer')).attack).toBe(5);
    // Assassin gets nothing from an Archer
    expect(unitStats(s, at, unitUid(s, at, 'Assassin'))).toMatchObject({ attack: 3, defense: 5 });
  });

  it('Knight with Archer: +1 attack', () => {
    const s = put(game(), P1, at, 'Village', 'Knight', 'Archer');
    expect(unitStats(s, at, unitUid(s, at, 'Knight')).attack).toBe(4);
  });

  it('Assassin with Knight: +1 attack', () => {
    const s = put(game(), P1, at, 'Village', 'Assassin', 'Knight');
    expect(unitStats(s, at, unitUid(s, at, 'Assassin')).attack).toBe(4);
  });

  it('Castle: every unit on the tile gets +1 attack', () => {
    const s = put(game(), P1, at, 'Village', 'Castle', 'Farmer', 'Miner');
    expect(unitStats(s, at, unitUid(s, at, 'Farmer')).attack).toBe(2);
    expect(unitStats(s, at, unitUid(s, at, 'Miner')).attack).toBe(2);
  });

  it('Castle does not affect units on other tiles', () => {
    const s = put(game(), P1, at, 'Village', 'Castle');
    put(s, P1, east, 'Village', 'Farmer');
    expect(unitStats(s, east, unitUid(s, east, 'Farmer')).attack).toBe(1);
  });

  it('bonuses stack: Knight + Archer + Castle', () => {
    const s = put(game(), P1, at, 'Village', 'Castle', 'Knight', 'Archer');
    const k = unitStats(s, at, unitUid(s, at, 'Knight'));
    expect(k).toMatchObject({ attack: 5 });
    expect(k.activeEffects.map((a) => a.effect.label).sort()).toEqual(['Archer ally', 'Castle']);
  });

  it('a Castle effect does not leak into tile yields', () => {
    const s = put(game(), P1, at, 'Village', 'Castle', 'Knight');
    expect(tileStats(s, at).yield).toEqual({ food: 0, wood: 0, metal: 0, ap: 3 });
  });

  it('defense left is max defense minus damage taken', () => {
    const s = put(game(), P1, at, 'Village', 'Knight');
    const uid = unitUid(s, at, 'Knight');
    getTile(s, at)!.units[0]!.damage = 3;
    expect(unitStats(s, at, uid)).toMatchObject({ maxDefense: 6, defense: 3 });
    getTile(s, at)!.units[0]!.damage = 99;
    expect(unitStats(s, at, uid).defense).toBe(0);
  });
});

describe('statSources', () => {
  it('lists where travel cost and fortification come from', () => {
    const s = put(game(), P1, at, 'Village', 'Road', 'Castle', 'Church');
    expect(statSources(s, at, 'travelCost')).toEqual([{ label: 'Village', amount: 1 }, { label: 'Road', amount: -1 }]);
    expect(statSources(s, at, 'fortification')).toEqual([
      { label: 'Village', amount: 3 },
      { label: 'Castle', amount: 3 },
      { label: 'Church', amount: 1 },
    ]);
    expect(tileStats(s, at).fortification).toBe(7);
  });
});
