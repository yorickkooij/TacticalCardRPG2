import { getTile, neighbourPositions } from './board';
import {
  endBattle,
  occupy,
  startCombat,
  strike,
  validateAttack,
  validateEndBattle,
  validateOccupy,
  validateStrike,
} from './combat';
import type { CombatError } from './combat';
import { checkAfterAction, checkAfterHarvest, checkDayStart, checkTurnStart } from './goals';
import { harvestYields } from './harvest';
import { findRoute, groupAllowance, movementLeft, movementOf, routesFrom, withinReach } from './movement';
import { tileStats } from './stats';
import { canFound, canPlace, forcePlace } from './placement';
import { getCard } from './cards';
import { shuffle } from './rng';
import type { PlaceError } from './placement';
import { BASE_AP, HAND_LIMIT, OPENING_DRAW, PLAY_AP_COST, drawCost, shuffleCost } from './rules';
import type { AttackType, CardInstance, GameState, LossReason, OutcomeReason, Phase, Player, PlayerId, Pos, Resource, Resources } from './types';
import { RESOURCES } from './types';

// Every state change goes through apply(): it returns a new state plus a list of events.
// Renderers play the events back as animations; they never modify state themselves.

export type Action =
  /** Play hand card `uid` (a CardInstance uid) at `pos`. */
  | { type: 'place'; player: PlayerId; uid: number; pos: Pos }
  | { type: 'draw'; player: PlayerId }
  /** Shuffle your own deck. */
  | { type: 'shuffle'; player: PlayerId }
  | { type: 'move'; player: PlayerId; from: Pos; to: Pos; units: number[] }
  | { type: 'attack'; player: PlayerId; from: Pos; to: Pos }
  /** In a battle: attacking `unit` attacks defending unit `target`, or the tile (null). */
  | { type: 'strike'; player: PlayerId; unit: number; target: number | null }
  | { type: 'endBattle'; player: PlayerId }
  | { type: 'occupy'; player: PlayerId; units: number[] }
  | { type: 'endPhase'; player: PlayerId };

/** Actions that belong to an ongoing fight. */
const COMBAT_ACTIONS = new Set<Action['type']>(['strike', 'endBattle', 'occupy']);

export type GameEvent =
  | { type: 'paid'; player: PlayerId; cost: Partial<Resources> }
  | { type: 'placed'; player: PlayerId; card: string; pos: Pos; uid: number }
  | { type: 'drew'; player: PlayerId; card: CardInstance }
  | { type: 'shuffled'; player: PlayerId }
  /** `cost`: movement points spent by each moving unit. */
  | { type: 'moved'; player: PlayerId; from: Pos; to: Pos; units: number[]; path: Pos[]; cost: number }
  | { type: 'phaseChanged'; player: PlayerId; phase: Phase }
  | { type: 'turnStarted'; player: PlayerId; round: number; day: number }
  /** Setup phase: it's now `player`'s turn to found their settlement. */
  | { type: 'foundingTurn'; player: PlayerId; card: string }
  | { type: 'apReset'; player: PlayerId; ap: number }
  /** End of turn: unspent AP is lost (`amount` = what was left). */
  | { type: 'apExpired'; player: PlayerId; amount: number }
  /** A lose condition knocked `player` out of the game. */
  | { type: 'playerLost'; player: PlayerId; reason: LossReason }
  /** The game is over (state.outcome is set). */
  | { type: 'gameOver'; winner: PlayerId | null; reason: OutcomeReason }
  | { type: 'harvested'; player: PlayerId; pos: Pos; resource: Resource; amount: number }
  | { type: 'combatStarted'; attacker: PlayerId; defender: PlayerId | null; from: Pos; to: Pos }
  | {
      type: 'exchange';
      attackerUnit: number;
      defenderUnit: number;
      attackerType: AttackType;
      defenderType: AttackType;
      /** The fighter's type beats the other's (×ADVANTAGE_MULTIPLIER damage). */
      attackerAdvantage: boolean;
      defenderAdvantage: boolean;
      damageToAttacker: number;
      damageToDefender: number;
      /** Defense left after the exchange. */
      attackerDefense: number;
      defenderDefense: number;
      /** A hit on a bystander (Witch hits all): no strike back. */
      splash?: true;    }
  | { type: 'unitDied'; uid: number; card: string; owner: PlayerId; pos: Pos }
  | { type: 'captured'; player: PlayerId; previousOwner: PlayerId | null; pos: Pos; card: string }
  | { type: 'occupied'; player: PlayerId; from: Pos; to: Pos; units: number[] }
  | { type: 'siege'; pos: Pos; strikes: { uid: number; damage: number }[]; damage: number; left: number; max: number }
  | { type: 'fortificationFell'; pos: Pos }
  /** Start of the owner's turn: the tile's regen healed this much (unit defense summed, fortification points). */
  | { type: 'healed'; pos: Pos; units: number; fortification: number }
  | {
      type: 'combatEnded';
      /** 'decided': the game ended, or one side dropped out of the game, mid-fight. */
      /** repelled = every attacking unit died; held = the tile survived the battle. */
      result: 'captured' | 'repelled' | 'held' | 'decided';
      attacker: PlayerId;
      defender: PlayerId | null;
      from: Pos;
      to: Pos;
    };

export type TurnError = 'gameOver' | 'playerOut' |'notYourTurn' | 'wrongPhase' | 'notInHand' | 'handFull' | 'deckEmpty' | 'deckTooSmall' | 'notEnoughAP';
export type MoveError = 'noUnitsSelected' | 'unitNotHere' | 'sameTile' | 'noPath' | 'noMovementLeft';
export type ActionError = PlaceError | TurnError | MoveError | CombatError;

export type Validation = { ok: true } | { ok: false; reason: ActionError };

export interface ApplyResult {
  state: GameState;
  events: GameEvent[];
}

export class IllegalActionError extends Error {
  constructor(
    readonly action: Action,
    readonly reason: ActionError,
  ) {
    super(`Illegal action ${action.type}: ${reason}`);
  }
}

const fail = (reason: ActionError): Validation => ({ ok: false, reason });

function findPlayer(state: GameState, id: PlayerId): Player | undefined {
  return state.players.find((p) => p.id === id);
}

export function validate(state: GameState, action: Action): Validation {
  const player = findPlayer(state, action.player);
  if (!player) return fail('unknownPlayer');
  if (state.outcome) return fail('gameOver');
  if (player.lost) return fail('playerOut');

  if (COMBAT_ACTIONS.has(action.type)) {
    switch (action.type) {
      case 'strike':
        return validateStrike(state, action.player, action.unit, action.target);
      case 'endBattle':
        return validateEndBattle(state, action.player);
      case 'occupy':
        return validateOccupy(state, action.player, action.units);
    }
  }
  if (state.combat) return fail('inCombat');
  if (state.turn.player !== action.player) return fail('notYourTurn');

  switch (action.type) {
    case 'attack':
      return validateAttack(state, action.player, action.from, action.to);
    case 'strike':
    case 'endBattle':
    case 'occupy':
      return fail('noCombat'); // unreachable: handled above
    case 'place': {
      const card = player.hand.find((c) => c.uid === action.uid);
      if (state.turn.phase === 'setup') {
        // Founding: only the setup card (dealt into the hand), and it's free.
        if (!card) return fail('notInHand');
        if (card.card !== state.setup?.card) return fail('wrongPhase');
        return canFound(state, action.player, action.pos);
      }
      if (state.turn.phase !== 'place') return fail('wrongPhase');
      if (!card) return fail('notInHand');
      if (player.resources.ap < playApCost(card)) return fail('notEnoughAP');
      return canPlace(state, action.player, card.card, action.pos);
    }
    case 'draw':
      if (state.turn.phase !== 'place') return fail('wrongPhase');
      if (player.hand.length >= HAND_LIMIT) return fail('handFull');
      if (player.deck.length === 0) return fail('deckEmpty');
      if (player.resources.ap < drawCost(state.turn.drawn)) return fail('notEnoughAP');
      return { ok: true };
    case 'shuffle':
      if (state.turn.phase !== 'place') return fail('wrongPhase');
      if (player.deck.length < 2) return fail('deckTooSmall');
      if (player.resources.ap < shuffleCost(state.turn.shuffled)) return fail('notEnoughAP');
      return { ok: true };
    case 'move':
      if (state.turn.phase !== 'move') return fail('wrongPhase');
      return validateMove(state, action);
    case 'endPhase':
      // The founding round can't be skipped.
      return state.turn.phase === 'setup' ? fail('wrongPhase') : { ok: true };
  }
}

/**
 * AP to play a card on top of its own cost: PLAY_AP_COST, +1 for every earlier play of the
 * same unit card this game (killed units return to hand, so each comeback gets dearer).
 */
function playFee(card: CardInstance): number {
  return PLAY_AP_COST + (getCard(card.card).kind === 'unit' ? card.plays : 0);
}

/** Total AP needed to play a card from hand: the play fee plus any AP in the card's own cost. */
export function playApCost(card: CardInstance): number {
  return playFee(card) + (getCard(card.card).cost?.ap ?? 0);
}

function validateMove(state: GameState, a: Extract<Action, { type: 'move' }>): Validation {
  if (a.units.length === 0) return fail('noUnitsSelected');
  if (a.from.x === a.to.x && a.from.y === a.to.y) return fail('sameTile');
  const source = getTile(state, a.from);
  const dest = getTile(state, a.to);
  if (!source || !dest) return fail('noTile');
  if (source.owner !== a.player || dest.owner !== a.player) return fail('notOwner');
  if (new Set(a.units).size !== a.units.length) return fail('unitNotHere');
  for (const uid of a.units) {
    const u = source.units.find((x) => x.uid === uid);
    if (!u || u.owner !== a.player) return fail('unitNotHere');
  }
  if (dest.units.length + a.units.length > tileStats(state, a.to).unitSlots) return fail('noUnitSlot');
  const route = findRoute(state, a.from, a.to, a.player);
  if (!route) return fail('noPath');
  if (!withinReach(route, groupAllowance(state, a.from, a.units))) return fail('noMovementLeft');
  return { ok: true };
}

export function apply(state: GameState, action: Action): ApplyResult {
  const v = validate(state, action);
  if (!v.ok) throw new IllegalActionError(action, v.reason);
  const next = structuredClone(state);
  const events: GameEvent[] = [];
  const player = findPlayer(next, action.player)!;

  switch (action.type) {
    case 'place': {
      const index = player.hand.findIndex((c) => c.uid === action.uid);
      const [card] = player.hand.splice(index, 1) as [CardInstance];
      const played = { ...card, plays: card.plays + 1 };
      const placed = { type: 'placed', player: action.player, card: card.card, pos: action.pos, uid: card.uid } as const;
      if (next.turn.phase === 'setup') {
        forcePlace(next, action.player, card.card, action.pos, false, played);
        events.push(placed);
        advanceSetup(next, events);
        break;
      }
      const before = { ...player.resources };
      player.resources.ap -= playFee(card);
      // an upgrade (City) sends the replaced tile (Village) back to hand as the same card
      const old = getCard(card.card).upgrades ? getTile(next, action.pos) : null;
      forcePlace(next, action.player, card.card, action.pos, true, played);
      if (old) player.hand.push({ uid: old.uid, card: old.card, plays: old.plays ?? 0 });
      const cost: Partial<Resources> = {};
      for (const r of RESOURCES) if (before[r] !== player.resources[r]) cost[r] = before[r] - player.resources[r];
      if (Object.keys(cost).length) events.push({ type: 'paid', player: action.player, cost });
      events.push(placed);
      break;
    }
    case 'draw': {
      const ap = drawCost(next.turn.drawn);
      player.resources.ap -= ap;
      if (ap > 0) events.push({ type: 'paid', player: action.player, cost: { ap } });
      const card = player.deck.pop()!;
      player.hand.push(card);
      next.turn.drawn++;
      events.push({ type: 'drew', player: action.player, card });
      break;
    }
    case 'shuffle': {
      const ap = shuffleCost(next.turn.shuffled);
      player.resources.ap -= ap;
      next.turn.shuffled++;
      if (ap > 0) events.push({ type: 'paid', player: action.player, cost: { ap } });
      [player.deck, next.rng] = shuffle(player.deck, next.rng);
      events.push({ type: 'shuffled', player: action.player });
      break;
    }
    case 'move': {
      const route = findRoute(next, action.from, action.to, action.player)!;
      const cost = route.cost;
      const source = getTile(next, action.from)!;
      const dest = getTile(next, action.to)!;
      const moving = new Set(action.units);
      for (const u of source.units)
        if (moving.has(u.uid)) u.moved = Math.min(movementOf(u), (u.moved ?? 0) + route.cost);
      dest.units.push(...source.units.filter((u) => moving.has(u.uid)));
      source.units = source.units.filter((u) => !moving.has(u.uid));
      events.push({
        type: 'moved',
        player: action.player,
        from: action.from,
        to: action.to,
        units: [...action.units],
        path: route.path,
        cost,
      });
      break;
    }
    case 'attack':
      startCombat(next, action.player, action.from, action.to, events);
      break;
    case 'strike':
      strike(next, action.unit, action.target, events);
      break;
    case 'endBattle':
      endBattle(next, events);
      break;
    case 'occupy':
      occupy(next, action.player, action.units, events);
      break;
    case 'endPhase': {
      if (next.turn.phase === 'place' && !next.noMovePhase) {
        next.turn.phase = 'move';
        events.push({ type: 'phaseChanged', player: action.player, phase: 'move' });
      } else {
        startNextTurn(next, events);
      }
      break;
    }
  }
  checkAfterAction(next, events);
  // the active player dropped out mid-turn (3+ players): play passes on
  if (!next.outcome && next.turn.phase !== 'setup' && findPlayer(next, next.turn.player)!.lost) startNextTurn(next, events);
  return { state: next, events };
}

/** Pass the turn on, then run the new player's harvest (mutates `state`). */
export function startNextTurn(state: GameState, events: GameEvent[]): void {
  regenerate(state, events);
  // AP doesn't carry over: whatever is left at the end of a turn is lost.
  const ending = findPlayer(state, state.turn.player)!;
  if (ending.resources.ap !== 0) {
    events.push({ type: 'apExpired', player: ending.id, amount: ending.resources.ap });
    ending.resources.ap = 0;
  }
  // Next player still in the game; a new round starts when play wraps around to the first.
  let index = state.players.findIndex((p) => p.id === state.turn.player);
  let round = state.turn.round;
  while (!state.outcome) {
    index = (index + 1) % state.players.length;
    if (index === 0) round++;
    const next = state.players[index]!;
    // an idle player's turn is just its harvest and healing; play moves straight on
    if (!next.lost && beginTurn(state, next.id, round, events) && !next.idle) return;
    // everyone left is idle (the human is out): nobody can move again
    if (state.players.every((p) => p.lost || p.idle)) return;
  }
}

/** End of a turn: units that regenerate (Vampire) lose all their damage. */
function regenerate(state: GameState, events: GameEvent[]): void {
  for (let y = 0; y < state.height; y++)
    for (let x = 0; x < state.width; x++)
      for (const u of state.board[y]?.[x]?.units ?? []) {
        if (!u.damage || !getCard(u.card).regenerates) continue;
        events.push({ type: 'healed', pos: { x, y }, units: u.damage, fortification: 0 });
        u.damage = 0;
      }
}

/** Damage is permanent: each of `player`'s tiles heals its units and fortification by its regen. */
function heal(state: GameState, player: PlayerId, events: GameEvent[]): void {
  for (let y = 0; y < state.height; y++)
    for (let x = 0; x < state.width; x++) {
      const tile = state.board[y]?.[x];
      if (!tile || tile.owner !== player) continue;
      const regen = tileStats(state, { x, y }).regen;
      if (regen <= 0) continue;
      let units = 0;
      for (const u of tile.units) {
        const amount = Math.min(regen, u.damage);
        u.damage -= amount;
        units += amount;
      }
      const fortification = Math.min(regen, tile.fortificationDamage ?? 0);
      if (fortification) tile.fortificationDamage! -= fortification;
      if (units || fortification) events.push({ type: 'healed', pos: { x, y }, units, fortification });
    }
}

/** Start `player`'s turn. Returns false if they dropped out at the start of it (e.g. an empty deck). */
export function beginTurn(state: GameState, player: PlayerId, round: number, events: GameEvent[]): boolean {
  const day = state.turn.day + 1;
  if (!checkDayStart(state, day, events) || !checkTurnStart(state, player, events)) return false;
  state.turn = { player, phase: 'place', round, day, drawn: 0, shuffled: 0, attackedFrom: [] };
  // Fresh movement points for this player's units.
  for (const row of state.board) for (const tile of row) for (const u of tile?.units ?? []) if (u.owner === player) u.moved = 0;
  events.push({ type: 'turnStarted', player, round, day });
  heal(state, player, events);
  harvestInto(state, player, events);
  if (round === 1) drawOpening(state, player, events);
  events.push({ type: 'phaseChanged', player, phase: 'place' });
  checkAfterHarvest(state, player, events);
  return true;
}

/**
 * The opening hand: OPENING_DRAW free cards at the start of a player's first turn (as far
 * as the deck and hand limit allow). Doesn't count toward the turn's paid draws.
 */
export function drawOpening(state: GameState, playerId: PlayerId, events: GameEvent[]): void {
  const player = findPlayer(state, playerId)!;
  const n = Math.min(OPENING_DRAW, player.deck.length, Math.max(0, HAND_LIMIT - player.hand.length));
  for (let i = 0; i < n; i++) {
    const card = player.deck.pop()!;
    player.hand.push(card);
    events.push({ type: 'drew', player: playerId, card });
  }
}

/**
 * After a founding placement: the next player founds, or, once everyone has, the setup
 * ends and the first player's normal turn starts (mutates `state`).
 */
function advanceSetup(state: GameState, events: GameEvent[]): void {
  const index = state.players.findIndex((p) => p.id === state.turn.player);
  const nextIndex = index + 1;
  if (nextIndex < state.players.length) {
    const player = state.players[nextIndex]!.id;
    state.turn = { ...state.turn, player };
    events.push({ type: 'foundingTurn', player, card: state.setup!.card });
    return;
  }
  state.setup = null;
  state.turn = { ...state.turn, phase: 'place' }; // so the after-action checks run
  if (!beginTurn(state, state.players[0]!.id, 1, events)) startNextTurn(state, events);
}

/**
 * Harvest for a player (mutates `state`): AP resets to BASE_AP, then each owned tile adds
 * its yield. Events are grouped by resource like the XNA HarvestingPhase (food, wood, metal, AP).
 */
export function harvestInto(state: GameState, playerId: PlayerId, events: GameEvent[]): void {
  const player = findPlayer(state, playerId);
  if (!player) throw new Error(`Unknown player ${playerId}`);
  const yields = harvestYields(state, playerId);
  player.resources.ap = BASE_AP;
  events.push({ type: 'apReset', player: playerId, ap: BASE_AP });
  for (const resource of RESOURCES)
    for (const t of yields) {
      const amount = t.yield[resource];
      if (amount <= 0) continue;
      player.resources[resource] += amount;
      events.push({ type: 'harvested', player: playerId, pos: t.pos, resource, amount });
    }
}

/** Pure wrapper around harvestInto, mainly for tests and tools. */
export function harvest(state: GameState, player: PlayerId): ApplyResult {
  const next = structuredClone(state);
  const events: GameEvent[] = [];
  harvestInto(next, player, events);
  return { state: next, events };
}

// ------------------------------------------------------------------ what's left to do in the movement phase

/** Can the player still move a unit out of, or attack from, the tile at `from`? */
export function canActFrom(state: GameState, player: PlayerId, from: Pos): boolean {
  const tile = getTile(state, from);
  if (!tile || tile.owner !== player || tile.units.length === 0) return false;
  // attacks are judged as if it were the movement phase, so this also answers "is there any
  // point in going to the movement phase?" during placement
  const asMove: GameState = state.turn.phase === 'move' ? state : { ...state, turn: { ...state.turn, phase: 'move' } };
  for (const p of neighbourPositions(state, from)) {
    if (validate(asMove, { type: 'attack', player, from, to: p }).ok) return true;
  }
  const movers = tile.units.filter((u) => movementLeft(u) > 0);
  if (movers.length === 0) return false;
  const routes = routesFrom(state, from, player);
  return movers.some((u) => {
    const allowance = groupAllowance(state, from, [u.uid]);
    for (const r of routes.values()) {
      if (r.path.length < 2 || !withinReach(r, allowance)) continue;
      const dest = r.path.at(-1)!;
      if (getTile(state, dest)!.units.length + 1 <= tileStats(state, dest).unitSlots) return true;
    }
    return false;
  });
}

/** Does the player have any unit that could still move or attack this turn? */
export function hasMovesLeft(state: GameState, player: PlayerId): boolean {
  if (state.noMovePhase) return false;
  for (let y = 0; y < state.height; y++)
    for (let x = 0; x < state.width; x++) if (canActFrom(state, player, { x, y })) return true;
  return false;
}


/** Can the player still draw, or play any card in their hand somewhere on the board? */
export function hasPlaysLeft(state: GameState, player: PlayerId): boolean {
  if (validate(state, { type: 'draw', player }).ok) return true;
  for (const { uid } of state.players.find((p) => p.id === player)?.hand ?? [])
    for (let y = 0; y < state.height; y++)
      for (let x = 0; x < state.width; x++)
        if (validate(state, { type: 'place', player, uid, pos: { x, y } }).ok) return true;
  return false;
}
