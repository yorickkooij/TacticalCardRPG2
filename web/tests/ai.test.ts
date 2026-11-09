import { describe, expect, it } from 'vitest';
import { apply, chooseAction, createScenarioGame, getTile, legalActions, validate } from '../src/core';
import type { AiKind, GameState, Scenario } from '../src/core';
import { c10ClearingTheRoads } from '../src/data/scenarios/c10ClearingTheRoads';
import { c14TheCountOfRedPeak } from '../src/data/scenarios/c14TheCountOfRedPeak';
import { c18TheLastBattle } from '../src/data/scenarios/c18TheLastBattle';
import { kingOfTheHill5x5 } from '../src/data/scenarios/kingOfTheHill5x5';
import { P1, P2, game, put } from './helpers';

/** Who has to act: the attacker mid-fight, otherwise the player whose turn it is. */
const actor = (s: GameState) => s.combat?.attacker ?? s.turn.player;

/** Seeded stand-in for Math.random (mulberry32), so random games replay the same. */
function seeded(seed: number): () => number {
  return () => {
    seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** Let the AI play every side until the game ends or `rounds` pass. */
function selfPlay(sc: Scenario, rounds: number, seed = 1, kind: AiKind = 'greedy'): GameState {
  let s = createScenarioGame(sc, { seed });
  const rand = seeded(seed);
  for (let i = 0; i < 5000 && !s.outcome && s.turn.round <= rounds; i++) {
    const a = chooseAction(s, actor(s), kind, rand);
    expect(a, `stuck at action ${i}`).not.toBeNull();
    s = apply(s, a!).state; // throws on an illegal action
  }
  return s;
}

describe('AI', () => {
  it('only lists legal actions', () => {
    const s = createScenarioGame(c18TheLastBattle, { seed: 1 });
    const actions = legalActions(s, P1);
    expect(actions.length).toBeGreaterThan(1);
    for (const a of actions) expect(validate(s, a)).toEqual({ ok: true });
  });

  it('kills a lone weak defender next to its army', () => {
    const s = game();
    put(s, P1, { x: 0, y: 0 }, 'Village', 'Knight', 'Knight');
    put(s, P2, { x: 1, y: 0 }, 'Fields', 'Farmer');
    put(s, P2, { x: 5, y: 5 }, 'Village');
    s.turn.phase = 'move';
    let state = s;
    for (let i = 0; i < 30 && state.turn.player === P1; i++) state = apply(state, chooseAction(state, P1)!).state;
    expect(getTile(state, { x: 1, y: 0 })!.owner).toBe(P1);
  });

  it('plays the founding round and whole turns of King of the Hill', () => {
    const s = selfPlay(kingOfTheHill5x5, 4);
    expect(s.outcome !== null || s.turn.round > 4).toBe(true);
  });

  it.each([1, 2, 3])('random AI plays King of the Hill and The Last Battle (seed %i)', (seed) => {
    for (const sc of [kingOfTheHill5x5, c18TheLastBattle]) {
      const s = selfPlay(sc, 5, seed, 'random');
      expect(s.outcome !== null || s.turn.round > 5).toBe(true);
    }
  });

  it.each([c10ClearingTheRoads, c14TheCountOfRedPeak, c18TheLastBattle])('%s: its AI plays against a greedy stand-in for you', (sc) => {
    let s = createScenarioGame(sc, { seed: 1 });
    expect(s.players[1]!.ai).toBeTruthy();
    const rand = seeded(1);
    for (let i = 0; i < 5000 && !s.outcome && s.turn.round <= 6; i++) {
      const p = s.players.find((x) => x.id === actor(s))!;
      s = apply(s, chooseAction(s, p.id, p.ai ?? 'greedy', rand)!).state;
    }
    expect(s.outcome !== null || s.turn.round > 6).toBe(true);
  });

  it('plays The Last Battle against itself', () => {
    const t = performance.now();
    const s = selfPlay(c18TheLastBattle, 3);
    console.log(`c18, 3 rounds of AI vs AI: ${Math.round(performance.now() - t)} ms`);
    expect(s.outcome !== null || s.turn.round > 3).toBe(true);
  }, 60_000);
});
