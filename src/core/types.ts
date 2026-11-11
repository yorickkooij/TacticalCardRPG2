// Core game types. Everything in src/core is pure data + pure functions:
// no DOM, no Pixi, no globals. State must stay JSON-serializable.

export const RESOURCES = ['food', 'wood', 'metal', 'ap'] as const;
export type Resource = (typeof RESOURCES)[number];
export type Resources = Record<Resource, number>;

/**
 * A unit's fighting style. Each beats one other: ranged > melee > stealth > ranged.
 * Neutral (workers, townsfolk) beats nothing and nothing beats it.
 */
export const ATTACK_TYPES = ['melee', 'ranged', 'stealth', 'neutral'] as const;
export type AttackType = (typeof ATTACK_TYPES)[number];

export interface CombatStats {
  type: AttackType;
  /** Damage dealt per exchange (and per strike on a fortification). */
  attack: number;
  /** Hit points; damage taken stays. */
  defense: number;
}

/** Combat stat changes an effect can apply (the type never changes). */
export interface CombatMods {
  attack?: number;
  defense?: number;
}

/** Tiles live on the board; units and buildings are placed onto tiles. */
export type CardKind = 'settlement' | 'environment' | 'building' | 'unit';
export type TileKind = Extract<CardKind, 'settlement' | 'environment'>;

export function isTileKind(kind: CardKind): kind is TileKind {
  return kind === 'settlement' || kind === 'environment';
}

/**
 * Conditions are evaluated relative to a tile ("the tile in question"):
 * - for a tile's own effects: that tile
 * - for a unit/building's effects: the tile it is placed on
 * - for placement checks: the tile being placed on / into
 */
export type Condition =
  /** The tile itself is `card`, or contains a unit/building named `card`. */
  | { type: 'tileHas'; card: string }
  /** Negation of tileHas. */
  | { type: 'tileLacks'; card: string }
  /** The tile is of the given kind. */
  | { type: 'tileIs'; kind: TileKind }
  /**
   * At least `count` (default 1) tiles within Manhattan `range` (default 1, includes
   * the tile itself) are or contain `card`. `friendlyOnly` (default true) only
   * counts tiles owned by the same player as the tile in question.
   */
  | { type: 'inRange'; card: string; range?: number; count?: number; friendlyOnly?: boolean }
  | { type: 'all'; of: Condition[] }
  | { type: 'any'; of: Condition[] };

/** Stat changes an effect can apply. */
export interface Modifiers extends Partial<Resources>, CombatMods {
  travelCost?: number;
  unitSlots?: number;
  buildingSlots?: number;
}

export interface Effect {
  /** Shown when the effect triggers (e.g. in the fight bonus reveal). */
  label: string;
  /** Omitted = always active. */
  when?: Condition;
  /**
   * Who receives the modifiers:
   * - 'self' (default): the card that owns the effect
   * - 'unitsHere': every other unit on the same tile (e.g. Castle, Queen)
   */
  target?: 'self' | 'unitsHere';
  add: Modifiers;
}

export interface CardDef {
  id: string;
  kind: CardKind;
  name: string;
  desc: string;
  /** Asset basename in /assets/cards (without extension). */
  sprite: string;
  /** Alternative sprite basenames, picked at random per instance. */
  spriteVariants?: string[];
  cost?: Partial<Resources>;
  /** Resources produced each harvest (summed into the host tile). */
  yield?: Partial<Resources>;
  /**
   * Tiles: base movement cost to enter (default 1).
   * Units/buildings: modifier added to the host tile (default 0).
   */
  travelCost?: number;
  /** Tiles only: can never be moved through (was "negative travel cost" in XNA). */
  impassable?: boolean;
  /** Tiles: capacity. Units/buildings: extra capacity granted to the host tile. */
  unitSlots?: number;
  buildingSlots?: number;
  /** Fortification points this card gives its tile (settlements and defensive buildings). */
  fortification?: number;
  /**
   * Points healed per turn on this card's tile (summed like fortification): each of the
   * owner's units there and the fortification, at the start of the owner's turn.
   */
  regen?: number;
  /** Units only. */
  combat?: CombatStats;
  /** Units only: an attack hits every defending unit; only the chosen target strikes back. */
  hitsAll?: boolean;
  /** Units only: all its damage heals at the end of every turn (anyone's), so it must die in one. */
  regenerates?: boolean;
  /** Units only: a creature of the night. With one in the game, the calendar shows day and night. */
  nocturnal?: boolean;
  /** Units only: movement points per turn (default DEFAULT_MOVEMENT). */
  movement?: number;
  /**
   * Units only: tile cards (besides settlements) this unit can be recruited onto directly.
   * Without it, units can only be recruited in a settlement.
   */
  recruitOn?: string[];
  /**
   * Tiles only: played onto your own tile of this card, replacing it. Units and buildings
   * stay, and the replaced card goes back to your hand (Village → City).
   */
  upgrades?: string;
  /** This card can only be placed if the condition holds for the target tile. */
  placeRequires?: Condition;
  /**
   * Tiles only: anything placed onto this tile must satisfy at least one entry:
   * either the incoming card is `incoming`, or the tile satisfies `tile`.
   */
  hostRequires?: { incoming?: string; tile?: Condition }[];
  effects?: Effect[];
}

export type PlayerId = number;

/**
 * How the computer plays (core/ai.ts). 'greedy': always the action that scores best.
 * 'random': any legal action, a dumb opponent for easy scenarios.
 */
export type AiKind = 'greedy' | 'random';

/**
 * One physical card in a deck or hand. Played onto the board it keeps its uid (a unit's uid
 * is its card's uid), so a killed unit returns to hand as the same card.
 */
export interface CardInstance {
  uid: number;
  /** Card id (CardDef.id). */
  card: string;
  /** Times this card has been played this game (each replay of a unit costs 1 AP more). */
  plays: number;
}

export interface Player {
  id: PlayerId;
  name: string;
  color: string;
  resources: Resources;
  /** The last element is the top of the deck. */
  deck: CardInstance[];
  hand: CardInstance[];
  /** Out of the game (a lose condition hit them); their turns are skipped. */
  lost?: boolean;
  /** Held by the game, not a person: their turn heals and harvests, then passes straight on. */
  idle?: boolean;
  /** Played by the computer (core/ai.ts), and how well. */
  ai?: AiKind;
}

/**
 * Harvest happens automatically when a turn starts, so a turn only has two
 * interactive phases: placing cards, then moving units.
 * 'setup' comes before the first turn, when the scenario has players found their
 * settlements one by one (see SetupState).
 */
export type Phase = 'setup' | 'place' | 'move';

export interface TurnState {
  player: PlayerId;
  phase: Phase;
  /** 1-based; increments each time play passes back to the first player. */
  round: number;
  /** The calendar: +1 every time a turn starts (idle players' turns too). 0 during setup. */
  day: number;
  /** Cards drawn so far this turn (the next draw costs drawCost(drawn) AP). */
  drawn: number;
  /** Deck shuffles so far this turn (the next costs shuffleCost(shuffled) AP). */
  shuffled: number;
  /** Tiles ("x,y") that have already launched an attack this turn. */
  attackedFrom: string[];
}

export type CombatStage = 'attack' | 'occupy';

/**
 * An ongoing battle between two adjacent tiles: one round in which each attacking unit may
 * attack once. While it exists, only combat actions are allowed.
 */
export interface CombatState {
  attacker: PlayerId;
  /** null when attacking a neutral tile. */
  defender: PlayerId | null;
  from: Pos;
  to: Pos;
  stage: CombatStage;
  /** Attacking units that have used their attack. */
  spent: number[];
}

export interface UnitInstance {
  uid: number;
  card: string;
  owner: PlayerId;
  sprite: string;
  /** Damage taken; it stays until healed by a tile's regen. Defense left = derived max defense - damage. */
  damage: number;
  /** Times its card has been played (carried back to hand when the unit dies). */
  plays?: number;
  /** Movement points spent this turn (reset when its owner's turn starts). */
  moved?: number;
}

export interface BuildingInstance {
  uid: number;
  card: string;
  owner: PlayerId;
  sprite: string;
}

export interface Tile {
  uid: number;
  card: string;
  /** null = neutral */
  owner: PlayerId | null;
  sprite: string;
  units: UnitInstance[];
  buildings: BuildingInstance[];
  /** Times its card has been played (carried back to hand when a City replaces it). */
  plays?: number;
  /** Fortification points the tile has lost (repaired by its regen at the start of the owner's turn). */
  fortificationDamage?: number;
}

export interface Pos {
  x: number;
  y: number;
}

export interface RngState {
  seed: number;
}

/**
 * Pre-game founding round: each player starts with one `card` (normally a Village) in hand
 * and, in turn, plays it for free on an empty spot. With `exclusiveQuadrants`, a quadrant of the board that
 * already holds another player's tile is off limits. When everyone has founded, the
 * first player's normal turn starts.
 */
export interface SetupState {
  card: string;
  exclusiveQuadrants: boolean;
}

export interface GameState {
  /** Id of the scenario this game was created from, if any. */
  scenario?: string;
  width: number;
  height: number;
  /** Row-major: board[y][x] */
  board: (Tile | null)[][];
  players: Player[];
  turn: TurnState;
  combat: CombatState | null;
  /** Non-null only during the 'setup' phase. */
  setup: SetupState | null;
  /** How the game can be won or lost (from the scenario). */
  goals: Goals;
  /** No movement phase this game (from the scenario). */
  noMovePhase?: boolean;
  /** holdTile progress: "<win condition index>:<player>" → turns started holding it. */
  holdTurns: Record<string, number>;
  /** Set when the game is over; no actions are allowed after that. */
  outcome: Outcome | null;
  nextUid: number;
  rng: RngState;
}

// ------------------------------------------------------------------ goals

/** Which players a condition applies to. Omitted = every player. */
interface ForPlayers {
  players?: PlayerId[];
}

/**
 * Ways to win. Any one of them ends the game. "Now" conditions are checked after every
 * action; the turn-based ones (production, holdTile) when the player's turn starts.
 */
export type WinCondition = ForPlayers &
  (
    | /** Every opponent is off the board (owns no tiles) or out of the game. Now. */
    { type: 'eliminate' }
    | /** Own at least `count` buildings (of type `card`). Now. */
    { type: 'buildings'; count: number; card?: string }
    | /** Have at least `count` units (of type `card`, on tiles of type `onTile`, or on the tile `at`). Now. */
    { type: 'units'; count: number; card?: string; onTile?: string; at?: Pos }
    | /** Harvest at least `amount` of `resource` at the start of one of your turns. */
    { type: 'production'; resource: Resource; amount: number }
    | /** Own the tile at `pos` at the start of `turns` of your turns in a row. */
    { type: 'holdTile'; pos: Pos; turns: number }
  );

/** Ways to lose. A player who loses is out; the last one standing wins. */
export type LoseCondition = ForPlayers &
  (
    | /** Your deck is empty when your turn starts. */
    { type: 'deckEmpty' }
    | /** The game ends after day `days`: everyone it applies to who hasn't won, loses. */
    { type: 'turnLimit'; days: number }
    | /** One of your units of type `card` dies (e.g. a King). */
    { type: 'unitDefeated'; card: string }
  );

export interface Goals {
  win: WinCondition[];
  lose: LoseCondition[];
}

export type OutcomeReason =
  | { type: 'win'; condition: WinCondition }
  /** Everyone else lost. */
  | { type: 'lastStanding' }
  /** Everyone lost (e.g. the round limit ran out in a solo game). */
  | { type: 'allLost' };

export interface Outcome {
  /** null = nobody won. */
  winner: PlayerId | null;
  reason: OutcomeReason;
}

/** Why a player is out. */
export type LossReason = { type: 'lose'; condition: LoseCondition } | { type: 'eliminated' };

// ------------------------------------------------------------------ scenarios

/** A tile (plus optional units/buildings on it) that is on the board when the game starts. */
export interface PresetTile {
  pos: Pos;
  card: string;
  /** null = neutral */
  owner: PlayerId | null;
  /** Units and buildings on the tile (owned by `owner`, so not allowed on neutral tiles). */
  contents?: string[];
}

/**
 * How a game begins. Scenarios live in src/data/scenarios/, one file each.
 * Anything left out falls back to the defaults in core/state.ts and core/rules.ts.
 */
export interface Scenario {
  id: string;
  name: string;
  description: string;
  /** Story text shown in a popup before the level starts. Blank lines separate paragraphs. */
  story?: string;
  width: number;
  height: number;
  /** One entry per player, in turn order. */
  playerNames: string[];
  startingResources?: Resources;
  /** Card id → copies. Every player gets the same deck, shuffled separately. */
  deck?: Record<string, number>;
  /**
   * Players held by the game: their units only defend and their turns pass on their own.
   * Scope the human's lose conditions to them (`players: [1]`), or an idle player with no
   * deck loses on `deckEmpty` at once.
   */
  idle?: PlayerId[];
  /** Players played by the computer (core/ai.ts), e.g. `{ 2: 'random' }`. */
  ai?: Partial<Record<PlayerId, AiKind>>;
  /**
   * Cards drawn first, in this order, before the shuffled `deck` (and on top of it). The
   * opening draw takes the first few. Lets a scenario introduce cards turn by turn.
   * Shuffling the deck in play mixes these in too.
   */
  deckTop?: string[];
  startingHand?: string[];
  /** Tiles already on the board (neutral ones make good holdTile objectives). */
  tiles?: PresetTile[];
  /** How the game is won and lost. Defaults to: eliminate every opponent. */
  goals?: Goals;
  /** Skip the movement phase: ending placement ends the turn (early harvesting levels). */
  noMovePhase?: boolean;
  /**
   * 'found': players first place a free settlement each (setup phase).
   * 'immediate': the first player's turn starts right away.
   */
  start:
    | { type: 'found'; card?: string; exclusiveQuadrants?: boolean }
    | { type: 'immediate' };
}
