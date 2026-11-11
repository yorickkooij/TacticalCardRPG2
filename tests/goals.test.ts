import { describe, expect, it } from 'vitest';
import { DEFAULT_GOALS, apply, checkAfterAction, createGame, createScenarioGame, getTile, validate } from '../src/core';
import type { Action, GameEvent, GameState, Goals } from '../src/core';
import { SANDBOX, SCENARIOS } from '../src/data/scenarios';
import { emptyBoard4x4 } from '../src/data/scenarios/emptyBoard4x4';
import { P1, P2, game, put, withHand, handUid, names } from './helpers';

const run = (s: GameState, ...actions: Action[]) => actions.reduce((st, a) => apply(st, a).state, s);
const end = (player: number): Action => ({ type: 'endPhase', player });
/** P1 and P2 each end both phases: one full round. */
const round = (s: GameState) => run(s, end(P1), end(P1), end(P2), end(P2));
const types = (events: GameEvent[]) => events.map((e) => e.type);

function withGoals(goals: Partial<Goals>, s = game()): GameState {
  s.goals = { win: [], lose: [], ...goals };
  return s;
}

describe('win conditions', () => {
  it('eliminate: an opponent without tiles is out, the last one standing wins', () => {
    let s = withGoals({ win: [{ type: 'eliminate' }] });
    put(s, P1, { x: 0, y: 0 }, 'Village');
    put(s, P2, { x: 1, y: 0 }, 'Fields');
    s = run(s, { type: 'draw', player: P1 });
    expect(s.outcome).toBeNull();
    getTile(s, { x: 1, y: 0 })!.owner = P1; // as if captured
    const { state, events } = apply(s, { type: 'draw', player: P1 });
    expect(state.outcome).toEqual({ winner: P1, reason: { type: 'lastStanding' } });
    expect(state.players[1]!.lost).toBe(true);
    expect(types(events)).toEqual(['paid', 'drew', 'playerLost', 'gameOver']);
  });

  it('eliminating nobody is not a win (solo games)', () => {
    const s = withGoals({ win: [{ type: 'eliminate' }] }, createGame({ seed: 1, playerNames: ['Solo'] }));
    put(s, P1, { x: 0, y: 0 }, 'Village');
    expect(apply(s, { type: 'shuffle', player: P1 }).state.outcome).toBeNull();
  });

  it('buildings: own N (of a type)', () => {
    const s = withGoals({ win: [{ type: 'buildings', count: 2, card: 'Inn' }] });
    put(s, P1, { x: 0, y: 0 }, 'City', 'Inn', 'Road');
    withHand(s, P1, ['Inn']);
    const { state } = apply(s, { type: 'place', player: P1, uid: handUid(s, P1, 'Inn'), pos: { x: 0, y: 0 } });
    expect(state.outcome).toEqual({
      winner: P1,
      reason: { type: 'win', condition: { type: 'buildings', count: 2, card: 'Inn' } },
    });
  });

  it('units: N units of a type on a type of tile', () => {
    const s = withGoals({ win: [{ type: 'units', count: 2, card: 'Lumberjack', onTile: 'Forest' }] });
    put(s, P1, { x: 0, y: 0 }, 'Village', 'Lumberjack', 'Lumberjack'); // wrong tile type
    put(s, P1, { x: 1, y: 0 }, 'Forest', 'Lumberjack');
    withHand(s, P1, ['Lumberjack']);
    let r = apply(s, { type: 'draw', player: P1 });
    expect(r.state.outcome).toBeNull();
    r = apply(r.state, { type: 'place', player: P1, uid: handUid(r.state, P1, 'Lumberjack'), pos: { x: 1, y: 0 } });
    expect(r.state.outcome?.winner).toBe(P1);
  });

  it('units: on one specific tile', () => {
    const s = withGoals({ win: [{ type: 'units', count: 1, at: { x: 1, y: 0 } }] });
    put(s, P1, { x: 0, y: 0 }, 'Village', 'Farmer');
    put(s, P1, { x: 1, y: 0 }, 'Fields');
    const moved = run(s, end(P1), { type: 'move', player: P1, from: { x: 0, y: 0 }, to: { x: 1, y: 0 }, units: [getTile(s, { x: 0, y: 0 })!.units[0]!.uid] });
    expect(moved.outcome?.winner).toBe(P1);
  });

  it('production: checked at the harvest when your turn starts', () => {
    const s = withGoals({ win: [{ type: 'production', resource: 'food', amount: 2 }] });
    put(s, P2, { x: 5, y: 5 }, 'Fields', 'Farmer'); // 1 + 1 food
    const r = apply(run(s, end(P1)), end(P1));
    expect(r.state.outcome).toEqual({
      winner: P2,
      reason: { type: 'win', condition: { type: 'production', resource: 'food', amount: 2 } },
    });
    expect(types(r.events).slice(-2)).toEqual(['phaseChanged', 'gameOver']);
  });

  it('holdTile: owned at the start of N of your turns in a row; losing it resets the count', () => {
    let s = withGoals({ win: [{ type: 'holdTile', pos: { x: 3, y: 3 }, turns: 2 }] });
    put(s, P1, { x: 3, y: 3 }, 'Volcano');
    s = round(s); // P1's 2nd turn starts: 1
    expect(s.holdTurns['0:1']).toBe(1);
    getTile(s, { x: 3, y: 3 })!.owner = P2; // lost it…
    s = round(s);
    expect(s.holdTurns['0:1']).toBe(0);
    getTile(s, { x: 3, y: 3 })!.owner = P1; // …and back
    s = round(s);
    expect(s.outcome).toBeNull();
    s = round(s);
    expect(s.outcome?.winner).toBe(P1);
  });

  it('holdTile: an immediate start counts the first player\'s first turn too', () => {
    const s = createGame({
      seed: 1,
      tiles: [{ pos: { x: 0, y: 0 }, card: 'Volcano', owner: P1 }],
      goals: { win: [{ type: 'holdTile', pos: { x: 0, y: 0 }, turns: 2 }], lose: [] },
    });
    expect(s.holdTurns['0:1']).toBe(1);
  });

  it('conditions can be limited to some players', () => {
    const s = withGoals({ win: [{ type: 'buildings', count: 1, players: [P2] }] });
    put(s, P1, { x: 0, y: 0 }, 'Village', 'Inn');
    expect(apply(s, { type: 'draw', player: P1 }).state.outcome).toBeNull();
  });
});

describe('lose conditions', () => {
  it('deckEmpty: out when your turn starts without cards; the other player wins', () => {
    const s = withGoals({ lose: [{ type: 'deckEmpty' }] });
    s.players[1]!.deck = [];
    const r = apply(run(s, end(P1)), end(P1));
    expect(r.state.outcome).toEqual({ winner: P1, reason: { type: 'lastStanding' } });
    expect(types(r.events)).not.toContain('turnStarted');
  });

  it('turnLimit: when the last day is over, everyone left loses', () => {
    let s = withGoals({ lose: [{ type: 'turnLimit', days: 2 }] }, createGame({ seed: 1, playerNames: ['Solo'] }));
    s = run(s, end(P1), end(P1)); // day 2 starts
    expect(s.outcome).toBeNull();
    s = run(s, end(P1), end(P1));
    expect(s.outcome).toEqual({ winner: null, reason: { type: 'allLost' } });
  });

  it('turnLimit with two players is a draw; each turn is a day', () => {
    let s = withGoals({ lose: [{ type: 'turnLimit', days: 2 }] });
    expect(s.turn.day).toBe(1);
    s = round(s);
    expect(s.outcome).toEqual({ winner: null, reason: { type: 'allLost' } });
  });

  it('unitDefeated: losing that unit knocks you out, even mid-fight', () => {
    const s = withGoals({ lose: [{ type: 'unitDefeated', card: 'Knight' }] });
    s.combat = { attacker: P1, defender: P2, from: { x: 0, y: 0 }, to: { x: 1, y: 0 }, stage: 'attack', spent: [] };
    const events: GameEvent[] = [{ type: 'unitDied', uid: 9, card: 'Knight', owner: P2, pos: { x: 1, y: 0 } }];
    checkAfterAction(s, events);
    expect(s.outcome?.winner).toBe(P1);
    expect(s.combat).toBeNull();
    expect(types(events)).toEqual(['unitDied', 'playerLost', 'gameOver', 'combatEnded']);
  });

  it('a lost player is skipped in a 3-player game', () => {
    let s = withGoals({ lose: [{ type: 'deckEmpty' }] }, createGame({ seed: 1, playerNames: ['A', 'B', 'C'] }));
    s.players[1]!.deck = [];
    s = run(s, end(1), end(1));
    expect(s.turn.player).toBe(3);
    expect(s.players[1]!.lost).toBe(true);
    expect(s.outcome).toBeNull();
  });

  it('a player knocked out during their own turn stops acting; play passes on (3 players)', () => {
    const s = withGoals({ lose: [{ type: 'unitDefeated', card: 'Farmer' }] }, createGame({ seed: 1, playerNames: ['A', 'B', 'C'] }));
    s.turn.phase = 'move';
    put(s, 1, { x: 0, y: 0 }, 'Village', 'Farmer');
    put(s, 2, { x: 1, y: 0 }, 'Village', 'Knight');
    put(s, 3, { x: 5, y: 5 }, 'Village');
    const fight = apply(s, { type: 'attack', player: 1, from: { x: 0, y: 0 }, to: { x: 1, y: 0 } }).state;
    const [farmer, knight] = [{ x: 0, y: 0 }, { x: 1, y: 0 }].map((p) => getTile(fight, p)!.units[0]!.uid);
    const { state, events } = apply(fight, { type: 'strike', player: 1, unit: farmer!, target: knight! });
    expect(state.players[0]!.lost).toBe(true);
    expect(state.outcome).toBeNull();
    expect(state.combat).toBeNull();
    expect(state.turn.player).toBe(2);
    expect(types(events)).toContain('turnStarted');
    expect(validate(state, end(1))).toEqual({ ok: false, reason: 'playerOut' });
  });
});

describe('after the game', () => {
  it('no more actions', () => {
    let s = withGoals({ lose: [{ type: 'turnLimit', days: 2 }] });
    s = round(s);
    expect(validate(s, { type: 'endPhase', player: s.turn.player })).toEqual({ ok: false, reason: 'gameOver' });
  });
});

describe('scenario goals', () => {
  it('scenarios without goals default to eliminate', () => {
    const { goals: _omit, ...rest } = emptyBoard4x4;
    expect(createScenarioGame(rest, { seed: 1 }).goals).toEqual(DEFAULT_GOALS);
  });

  it('the founding round does not count as elimination', () => {
    let s = createScenarioGame(emptyBoard4x4, { seed: 1 });
    s = run(s, { type: 'place', player: P1, uid: handUid(s, P1, 'Village'), pos: { x: 0, y: 0 } });
    expect(s.outcome).toBeNull();
    s = run(s, { type: 'place', player: P2, uid: handUid(s, P2, 'Village'), pos: { x: 3, y: 3 } });
    expect(s.outcome).toBeNull();
    expect(s.players.every((p) => !p.lost)).toBe(true);
  });

  it('every scenario has goals that refer to real tiles', () => {
    for (const sc of [...SCENARIOS, ...SANDBOX]) {
      const s = createScenarioGame(sc, { seed: 1 });
      for (const c of s.goals.win) if (c.type === 'holdTile') expect(getTile(s, c.pos), sc.id).not.toBeNull();
    }
  });
});
