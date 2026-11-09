import { getTile, ownsAnyTile, tiles } from './board';
import { harvestTotal } from './harvest';
import { BASE_AP } from './rules';
import type { GameEvent } from './actions';
import type { GameState, LoseCondition, LossReason, Player, PlayerId, WinCondition } from './types';

// Win and lose conditions (scenario goals). Everything here mutates the state passed in;
// actions.ts calls it after every action and when a turn starts.

/** Default when neither the scenario nor createGame says otherwise. */
export const DEFAULT_GOALS = { win: [{ type: 'eliminate' } as WinCondition], lose: [] as LoseCondition[] };

const appliesTo = (cond: { players?: PlayerId[] }, player: PlayerId) => !cond.players || cond.players.includes(player);
const inGame = (state: GameState) => state.players.filter((p) => !p.lost);
const holdKey = (index: number, player: PlayerId) => `${index}:${player}`;

export interface Progress {
  current: number;
  target: number;
}

/** How far `player` is towards a win condition (for the objectives panel). */
export function winProgress(state: GameState, player: PlayerId, cond: WinCondition, index: number): Progress {
  switch (cond.type) {
    case 'eliminate': {
      const opp = state.players.filter((p) => p.id !== player);
      const out = opp.filter((p) => p.lost || !ownsAnyTile(state, p.id)).length;
      return { current: out, target: opp.length };
    }
    case 'buildings': {
      let n = 0;
      for (const { tile } of tiles(state))
        n += tile.buildings.filter((b) => b.owner === player && (!cond.card || b.card === cond.card)).length;
      return { current: n, target: cond.count };
    }
    case 'units': {
      let n = 0;
      for (const { pos, tile } of tiles(state)) {
        if (cond.onTile && tile.card !== cond.onTile) continue;
        if (cond.at && (cond.at.x !== pos.x || cond.at.y !== pos.y)) continue;
        n += tile.units.filter((u) => u.owner === player && (!cond.card || u.card === cond.card)).length;
      }
      return { current: n, target: cond.count };
    }
    case 'production': {
      const base = cond.resource === 'ap' ? BASE_AP : 0;
      return { current: base + harvestTotal(state, player)[cond.resource], target: cond.amount };
    }
    case 'holdTile':
      return { current: state.holdTurns[holdKey(index, player)] ?? 0, target: cond.turns };
  }
}

/** Conditions checked after every action (the rest only when a turn starts). */
const CHECKED_NOW = new Set<WinCondition['type']>(['eliminate', 'buildings', 'units']);

function isMet(state: GameState, player: PlayerId, cond: WinCondition, index: number): boolean {
  const { current, target } = winProgress(state, player, cond, index);
  // Eliminating nobody (a solo game) is not a win.
  if (cond.type === 'eliminate') return target > 0 && current >= target;
  return current >= target;
}

function loseOut(state: GameState, player: Player, reason: LossReason, events: GameEvent[]) {
  if (player.lost) return;
  player.lost = true;
  events.push({ type: 'playerLost', player: player.id, reason });
}

function finish(state: GameState, outcome: GameState['outcome'], events: GameEvent[]) {
  state.outcome = outcome;
  events.push({ type: 'gameOver', winner: outcome!.winner, reason: outcome!.reason });
  // A fight can't go on once the game is decided (e.g. the King fell mid-combat).
  callOffFight(state, events);
}

/** End the running fight, if any, because the game or one of its sides is out. */
function callOffFight(state: GameState, events: GameEvent[]) {
  const c = state.combat;
  if (!c) return;
  events.push({ type: 'combatEnded', result: 'decided', attacker: c.attacker, defender: c.defender, from: c.from, to: c.to });
  state.combat = null;
}

/** After players dropped out: does that end the game? */
function checkLastStanding(state: GameState, events: GameEvent[]) {
  if (state.outcome) return;
  const left = inGame(state);
  if (left.length === 0) finish(state, { winner: null, reason: { type: 'allLost' } }, events);
  else if (left.length === 1 && state.players.length > 1)
    finish(state, { winner: left[0]!.id, reason: { type: 'lastStanding' } }, events);
}

/** Try every win condition for `player`; `now` limits it to the after-action ones. */
function checkWins(state: GameState, player: PlayerId, now: boolean, events: GameEvent[]) {
  if (state.outcome) return;
  state.goals.win.forEach((cond, i) => {
    if (state.outcome || !appliesTo(cond, player)) return;
    if (now && !CHECKED_NOW.has(cond.type)) return;
    if (isMet(state, player, cond, i)) finish(state, { winner: player, reason: { type: 'win', condition: cond } }, events);
  });
}

/**
 * After every action: units that had to survive, players knocked off the board, and the
 * immediate win conditions. The active player is checked first.
 */
export function checkAfterAction(state: GameState, events: GameEvent[]): void {
  if (state.outcome || state.turn.phase === 'setup') return;

  for (const cond of state.goals.lose) {
    if (cond.type !== 'unitDefeated') continue;
    for (const e of events)
      if (e.type === 'unitDied' && e.card === cond.card && appliesTo(cond, e.owner)) {
        const p = state.players.find((x) => x.id === e.owner);
        if (p) loseOut(state, p, { type: 'lose', condition: cond }, events);
      }
  }

  // With an eliminate goal, a player without tiles is out of the game.
  if (state.goals.win.some((c) => c.type === 'eliminate'))
    for (const p of inGame(state)) if (!ownsAnyTile(state, p.id)) loseOut(state, p, { type: 'eliminated' }, events);

  checkLastStanding(state, events);
  // with 3+ players the game can go on without a side of the fight
  const c = state.combat;
  if (c && state.players.some((p) => p.lost && (p.id === c.attacker || p.id === c.defender))) callOffFight(state, events);
  const order = [state.turn.player, ...state.players.map((p) => p.id).filter((id) => id !== state.turn.player)];
  for (const id of order) if (!state.players.find((p) => p.id === id)!.lost) checkWins(state, id, true, events);
}

/**
 * When `player`'s turn starts, before the harvest: hold counters, an empty deck.
 * Returns false if the player dropped out (the turn shouldn't be played).
 */
export function checkTurnStart(state: GameState, player: PlayerId, events: GameEvent[]): boolean {
  if (state.outcome) return false;
  state.goals.win.forEach((cond, i) => {
    if (cond.type !== 'holdTile' || !appliesTo(cond, player)) return;
    const k = holdKey(i, player);
    state.holdTurns[k] = getTile(state, cond.pos)?.owner === player ? (state.holdTurns[k] ?? 0) + 1 : 0;
  });
  const p = state.players.find((x) => x.id === player)!;
  for (const cond of state.goals.lose)
    if (cond.type === 'deckEmpty' && appliesTo(cond, player) && p.deck.length === 0)
      loseOut(state, p, { type: 'lose', condition: cond }, events);
  checkLastStanding(state, events);
  return !p.lost && !state.outcome;
}

/** After the turn-start harvest: production and hold goals (and the immediate ones). */
export function checkAfterHarvest(state: GameState, player: PlayerId, events: GameEvent[]): void {
  checkWins(state, player, false, events);
}

/**
 * Round `round` is about to start. Returns false if a round limit ran out: everyone it
 * applies to loses (and the game ends if that leaves one player or nobody).
 */
export function checkRoundStart(state: GameState, round: number, events: GameEvent[]): boolean {
  for (const cond of state.goals.lose) {
    if (cond.type !== 'turnLimit' || round <= cond.rounds) continue;
    for (const p of inGame(state)) if (appliesTo(cond, p.id)) loseOut(state, p, { type: 'lose', condition: cond }, events);
  }
  checkLastStanding(state, events);
  return !state.outcome;
}
