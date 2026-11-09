import { apply, validate } from './actions';
import type { Action } from './actions';
import { getTile, manhattan, neighbourPositions, tiles } from './board';
import { getCard } from './cards';
import { winProgress } from './goals';
import { harvestTotal } from './harvest';
import { routesFrom } from './movement';
import { canPlace } from './placement';
import { HAND_LIMIT, drawCost } from './rules';
import { fortificationLeft, tileStats, unitStats } from './stats';
import type { AiKind, GameState, PlayerId, Pos } from './types';

// Computer opponents. 'random' plays any legal action. 'greedy' lists every legal action, tries each on a copy of
// the state (apply is pure), scores the result and plays the best one, until no action
// beats doing nothing; then it ends the phase. An attack is judged by playing the whole
// fight out greedily first, since starting a fight changes nothing by itself.
// It only reads what a player could see: the board, resources and hand sizes, never
// another player's cards. (Its own draws are real draws; the score ignores which card came.)

const WIN = 1e6;
/** Smallest gain worth an action, so equal-scoring moves don't shuffle units around forever. */
const EPS = 0.01;

/** Score weights. Material is counted for every player; the opponents' is subtracted. */
const W = {
  tile: 8,
  fortification: 0.5,
  building: 4,
  attack: 1.5,
  defense: 1,
  /** Multiplier for a unit whose death loses its owner the game (a King). */
  vital: 4,
  /** Share of a vital unit's value lost while it stands next to enemy units. */
  exposed: 0.3,
  income: 1.5,
  apIncome: 2,
  stock: 0.3,
  hand: 1.5,
  /** Expected share of a drawn card that turns out playable. */
  drawOdds: 0.5,
  /** Unspent AP (own only): spending it must buy something worth more than it. */
  ap: 1,
  /** Per win condition, scaled by how far along it is. */
  progress: 40,
  /** Per step a fighting unit stands from the nearest target tile (own only). */
  advance: 0.4,
  /**
   * Per step between the nearest target and the closest tile of the territory a fighter can
   * walk through (own only). Rewards building toward the enemy before units can march there.
   */
  reach: 0.6,
};

const appliesTo = (cond: { players?: PlayerId[] }, player: PlayerId) => !cond.players || cond.players.includes(player);

/** Every action `player` may take now (all pass validate). Shuffle is left out: it never helps the score. */
export function legalActions(state: GameState, player: PlayerId): Action[] {
  const out: Action[] = [];
  const ok = (a: Action) => {
    if (validate(state, a).ok) out.push(a);
  };
  const c = state.combat;
  if (c) {
    if (c.attacker !== player) return out;
    const from = getTile(state, c.from)!;
    const to = getTile(state, c.to)!;
    if (c.stage === 'occupy') {
      const room = tileStats(state, c.to).unitSlots - to.units.length;
      for (let k = 0; k <= Math.min(room, from.units.length); k++)
        ok({ type: 'occupy', player, units: from.units.slice(0, k).map((u) => u.uid) });
      return out;
    }
    for (const u of from.units) {
      if (c.spent.includes(u.uid)) continue;
      if (to.units.length === 0) ok({ type: 'strike', player, unit: u.uid, target: null });
      for (const d of to.units) ok({ type: 'strike', player, unit: u.uid, target: d.uid });
    }
    ok({ type: 'endBattle', player });
    return out;
  }
  if (state.outcome || state.turn.player !== player) return out;

  const phase = state.turn.phase;
  if (phase === 'setup' || phase === 'place') {
    const hand = state.players.find((p) => p.id === player)!.hand;
    for (const { uid } of hand)
      for (let y = 0; y < state.height; y++)
        for (let x = 0; x < state.width; x++) ok({ type: 'place', player, uid, pos: { x, y } });
    if (phase === 'setup') return out;
    ok({ type: 'draw', player });
  } else {
    for (const { pos, tile } of tiles(state)) {
      if (tile.owner !== player || tile.units.length === 0) continue;
      for (const to of neighbourPositions(state, pos)) ok({ type: 'attack', player, from: pos, to });
      // the whole stack, or one unit at a time
      const groups = [tile.units.map((u) => u.uid), ...(tile.units.length > 1 ? tile.units.map((u) => [u.uid]) : [])];
      for (const r of routesFrom(state, pos, player).values())
        for (const units of groups) ok({ type: 'move', player, from: pos, to: r.path.at(-1)!, units });
    }
  }
  ok({ type: 'endPhase', player });
  return out;
}

/** Tiles worth marching on: opponents' tiles and hold-goal tiles `player` doesn't own. */
function targets(state: GameState, player: PlayerId): Pos[] {
  const out: Pos[] = [];
  for (const { pos, tile } of tiles(state)) if (tile.owner !== null && tile.owner !== player) out.push(pos);
  state.goals.win.forEach((cond) => {
    if (cond.type === 'holdTile' && appliesTo(cond, player) && getTile(state, cond.pos)?.owner !== player) out.push(cond.pos);
  });
  return out;
}

/**
 * For each of `player`'s tiles ("x,y"): the distance from the closest tile of its connected
 * territory to the nearest of `march`. Units can only walk through their own tiles.
 */
function frontier(state: GameState, player: PlayerId, march: Pos[]): Map<string, number> {
  const key = (p: Pos) => `${p.x},${p.y}`;
  const result = new Map<string, number>();
  for (const { pos, tile } of tiles(state)) {
    if (tile.owner !== player || result.has(key(pos))) continue;
    const island: Pos[] = [pos];
    const seen = new Set([key(pos)]);
    for (let i = 0; i < island.length; i++)
      for (const n of neighbourPositions(state, island[i]!))
        if (!seen.has(key(n)) && getTile(state, n)?.owner === player) {
          seen.add(key(n));
          island.push(n);
        }
    const best = Math.min(...island.flatMap((t) => march.map((m) => manhattan(t, m))));
    for (const t of island) result.set(key(t), best);
  }
  return result;
}

/** Could `player` place `card` somewhere now (AP aside)? */
function fits(state: GameState, player: PlayerId, card: string): boolean {
  for (let y = 0; y < state.height; y++)
    for (let x = 0; x < state.width; x++) if (canPlace(state, player, card, { x, y }).ok) return true;
  return false;
}

/**
 * There's no discard, so a full hand of cards that fit nowhere (units with no room) is stuck
 * for good. Keep two slots free, unless nothing in hand fits: then only a draw can help.
 */
function roomToDraw(state: GameState, player: PlayerId): boolean {
  const hand = state.players.find((p) => p.id === player)!.hand;
  return hand.length < HAND_LIMIT - 2 || !hand.some((c) => fits(state, player, c.card));
}

/** Board strength, economy and cards of one player (public information only). */
function material(state: GameState, id: PlayerId, march: Pos[] | null): number {
  const p = state.players.find((x) => x.id === id)!;
  const vital = (card: string) =>
    state.goals.lose.some((c) => c.type === 'unitDefeated' && c.card === card && appliesTo(c, id));
  const reach = march?.length ? frontier(state, id, march) : null;
  let total = 0;
  for (const { pos, tile } of tiles(state)) {
    if (tile.owner === id) {
      total += W.tile + W.fortification * fortificationLeft(state, pos);
      total += W.building * tile.buildings.length;
    }
    const exposed = neighbourPositions(state, pos).some((n) => {
      const t = getTile(state, n);
      return !!t && t.owner !== null && t.owner !== id && t.units.length > 0;
    });
    for (const u of tile.units) {
      if (u.owner !== id) continue;
      const s = unitStats(state, pos, u.uid);
      let value = W.attack * s.attack + W.defense * s.defense;
      if (vital(u.card)) value *= W.vital * (exposed ? 1 - W.exposed : 1);
      total += value;
      // fighters (not workers or vital units) should head for the enemy
      if (reach && s.attack > 0 && !getCard(u.card).yield && !vital(u.card))
        total -= W.advance * Math.min(...march!.map((t) => manhattan(pos, t))) + W.reach * (reach.get(`${pos.x},${pos.y}`) ?? 0);
    }
  }
  const income = harvestTotal(state, id);
  total += W.income * (income.food + income.wood + income.metal) + W.apIncome * income.ap;
  total += W.stock * (p.resources.food + p.resources.wood + p.resources.metal);
  // Own hand: only cards that fit somewhere now (AP aside) count, so a hand clogged with
  // units that have no room doesn't look rich. Others' hands are hidden: count them.
  total += W.hand * (march ? p.hand.filter((c) => fits(state, id, c.card)).length : p.hand.length);
  return total;
}

/** How good `state` is for `player`: higher is better. */
export function score(state: GameState, player: PlayerId): number {
  if (state.outcome) return state.outcome.winner === player ? WIN : -WIN;
  const me = state.players.find((p) => p.id === player)!;
  if (me.lost) return -WIN;
  let total = material(state, player, targets(state, player)) + W.ap * me.resources.ap;
  state.goals.win.forEach((cond, i) => {
    if (!appliesTo(cond, player)) return;
    const { current, target } = winProgress(state, player, cond, i);
    if (target > 0) total += W.progress * Math.min(1, current / target);
  });
  const opponents = state.players.filter((p) => p.id !== player && !p.lost);
  for (const o of opponents) total -= material(state, o.id, null) / opponents.length;
  return total;
}

/** State after `action`; an attack is played out to the end of the fight. */
function lookahead(state: GameState, action: Action, player: PlayerId): GameState {
  let s = apply(state, action).state;
  if (action.type !== 'attack') return s;
  for (let i = 0; i < 50 && s.combat?.attacker === player; i++) s = apply(s, greedyAction(s, player)!).state;
  return s;
}

/**
 * The action `player` should take now, played the `kind` way. null when `player` has nothing
 * to do (not their turn). `rand` (0 ≤ n < 1) drives the random AI; pass a seeded one in tests.
 */
export function chooseAction(state: GameState, player: PlayerId, kind: AiKind = 'greedy', rand = Math.random): Action | null {
  return kind === 'random' ? randomAction(state, player, rand) : greedyAction(state, player);
}

/** Chance the random AI ends the phase instead of acting, so its turns stay short. */
const RANDOM_STOP = 0.25;

/** Any legal action. It still keeps room in its hand, or it would clog and stop playing. */
function randomAction(state: GameState, player: PlayerId, rand: () => number): Action | null {
  const actions = legalActions(state, player).filter((a) => a.type !== 'draw' || roomToDraw(state, player));
  if (actions.length === 0) return null;
  const pick = (list: Action[]) => list[Math.floor(rand() * list.length)]!;
  if (state.combat || state.turn.phase === 'setup') return pick(actions);
  const doing = actions.filter((a) => a.type !== 'endPhase');
  return doing.length === 0 || rand() < RANDOM_STOP ? { type: 'endPhase', player } : pick(doing);
}

/**
 * The action leading to the best score, or ending the phase when nothing beats standing
 * still. Mid-fight it always picks among the fight's actions.
 */
function greedyAction(state: GameState, player: PlayerId): Action | null {
  const actions = legalActions(state, player);
  if (actions.length === 0) return null;
  // in a fight, or founding, every option is a real choice; otherwise ending the phase is the fallback
  const mustPick = !!state.combat || state.turn.phase === 'setup';
  const base = score(state, player);
  let best: Action | null = null;
  let bestScore = -Infinity;
  for (const a of actions) {
    if (!mustPick && a.type === 'endPhase') continue;
    if (a.type === 'draw' && !roomToDraw(state, player)) continue;
    // a draw is judged without looking at the card: on average about half a playable card
    const s =
      a.type === 'draw'
        ? base + W.hand * W.drawOdds - W.ap * drawCost(state.turn.drawn)
        : score(lookahead(state, a, player), player);
    if (s > bestScore) {
      best = a;
      bestScore = s;
    }
  }
  if (mustPick) return best;
  return best && bestScore > base + EPS ? best : { type: 'endPhase', player };
}
