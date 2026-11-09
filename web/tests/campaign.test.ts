import { describe, expect, it } from 'vitest';
import { canPlace, createScenarioGame, forcePlace, harvestTotal, winProgress } from '../src/core';
import type { Pos, Scenario } from '../src/core';
import { c01FirstFurrows } from '../src/data/scenarios/c01FirstFurrows';
import { c02Timber } from '../src/data/scenarios/c02Timber';
import { c03ByTheWater } from '../src/data/scenarios/c03ByTheWater';
import { c04IronInTheHills } from '../src/data/scenarios/c04IronInTheHills';
import { c05MarketDay } from '../src/data/scenarios/c05MarketDay';
import { c16ACourtInExile } from '../src/data/scenarios/c16ACourtInExile';
import { c17TheFoolsErrand } from '../src/data/scenarios/c17TheFoolsErrand';
import { P1, TEST_PURSE } from './helpers';

type Step = [card: string, x: number, y: number];

/**
 * Play the intended solution with every placement rule checked (but money ignored) and
 * check it meets the first win condition. Guards against builder scenarios that can't be won.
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
  const { current, target } = winProgress(s, P1, sc.goals!.win[0]!, 0);
  return { have: current, need: target };
}

describe('campaign builder scenarios are winnable', () => {
  it.each<[Scenario, Step[], Pos?]>([
    [c01FirstFurrows, [['Fields', 0, 1], ['Farmer', 0, 1], ['Fields', 1, 0]]],
    [c02Timber, [['Forest', 2, 1], ['Lumberjack', 2, 1], ['Lumberjack', 2, 1]]],
    [c03ByTheWater, [['Fields', 0, 1], ['Farmer', 0, 1], ['Ocean', 1, 0], ['Harbour', 0, 0]], { x: 0, y: 0 }],
    [c04IronInTheHills, [['Mountains', 2, 1], ['Road', 2, 1], ['Miner', 2, 1], ['Volcano', 1, 0]]],
    [c05MarketDay, [['TownSquare', 2, 1], ['Inn', 2, 1], ['Townsfolk', 2, 1], ['Townsfolk', 2, 1], ['Inn', 1, 1]]],
    [c16ACourtInExile, [['City', 2, 1], ['Church', 2, 1], ['Queen', 2, 1], ['Townsfolk', 2, 1], ['Townsfolk', 2, 1], ['Townsfolk', 2, 1]]],
    [c17TheFoolsErrand, [['Queen', 2, 1], ['Jester', 2, 1], ['Jester', 2, 1], ['TownSquare', 2, 1]]],
  ])('%s', (sc, steps, found) => {
    const { have, need } = solve(sc, steps, found);
    expect(have).toBeGreaterThanOrEqual(need);
  });

  it('the goals are not met before the player does anything', () => {
    for (const sc of [c01FirstFurrows, c02Timber, c04IronInTheHills, c05MarketDay, c17TheFoolsErrand]) {
      const goal = sc.goals!.win[0]!;
      if (goal.type !== 'production') continue;
      expect(harvestTotal(createScenarioGame(sc, { seed: 1 }), P1)[goal.resource], sc.id).toBeLessThan(goal.amount);
    }
  });
});
