import { describe, expect, it } from 'vitest';
import { canPlace, createScenarioGame, forcePlace, harvestTotal } from '../src/core';
import type { Pos, Scenario } from '../src/core';
import { c01FirstFurrows } from '../src/data/scenarios/c01FirstFurrows';
import { c02Timber } from '../src/data/scenarios/c02Timber';
import { c03ByTheWater } from '../src/data/scenarios/c03ByTheWater';
import { c04IronInTheHills } from '../src/data/scenarios/c04IronInTheHills';
import { c05MarketDay } from '../src/data/scenarios/c05MarketDay';
import { P1, TEST_PURSE } from './helpers';

type Step = [card: string, x: number, y: number];

/**
 * Play the intended solution with every placement rule checked (but money ignored) and
 * check it meets the production goal. Guards against scenarios that can't be won.
 */
function solve(sc: Scenario, steps: Step[], found?: Pos) {
  const s = createScenarioGame(sc, { seed: 1 });
  if (found) forcePlace(s, P1, 'Village', found);
  const needed: Record<string, number> = {};
  for (const [card, x, y] of steps) {
    needed[card] = (needed[card] ?? 0) + 1;
    s.players[0]!.resources = { ...TEST_PURSE };
    expect(canPlace(s, P1, card, { x, y }), `${sc.id}: ${card} at ${x},${y}`).toEqual({ ok: true });
    forcePlace(s, P1, card, { x, y });
  }
  // the deck holds every card the solution plays
  const inDeck = (card: string) => (sc.deck?.[card] ?? 0) + (sc.deckTop ?? []).filter((c) => c === card).length;
  for (const [card, n] of Object.entries(needed)) expect(inDeck(card), `${sc.id}: ${card}`).toBeGreaterThanOrEqual(n);
  const goal = sc.goals!.win[0]!;
  if (goal.type !== 'production') throw new Error('expected a production goal');
  return { have: harvestTotal(s, P1)[goal.resource], need: goal.amount };
}

describe('campaign act I is winnable', () => {
  it.each<[Scenario, Step[], Pos?]>([
    [c01FirstFurrows, [['Fields', 0, 1], ['Farmer', 0, 1], ['Fields', 1, 0]]],
    [c02Timber, [['Forest', 2, 1], ['Lumberjack', 2, 1], ['Lumberjack', 2, 1]]],
    [c03ByTheWater, [['Fields', 0, 1], ['Farmer', 0, 1], ['Ocean', 1, 0], ['Harbour', 0, 0]], { x: 0, y: 0 }],
    [c04IronInTheHills, [['Mountains', 2, 1], ['Road', 2, 1], ['Miner', 2, 1], ['Volcano', 1, 0]]],
    [c05MarketDay, [['TownSquare', 2, 1], ['Inn', 2, 1], ['Townsfolk', 2, 1], ['Townsfolk', 2, 1], ['Inn', 1, 1]]],
  ])('%s', (sc, steps, found) => {
    const { have, need } = solve(sc, steps, found);
    expect(have).toBeGreaterThanOrEqual(need);
  });

  it('the goals are not met before the player does anything', () => {
    for (const sc of [c01FirstFurrows, c02Timber, c04IronInTheHills, c05MarketDay]) {
      const goal = sc.goals!.win[0]!;
      if (goal.type !== 'production') continue;
      expect(harvestTotal(createScenarioGame(sc, { seed: 1 }), P1)[goal.resource], sc.id).toBeLessThan(goal.amount);
    }
  });
});
