import { STARTER_DECK, expandDeck } from '../data/decks';
import { beginTurn, startNextTurn } from './actions';
import { inBounds } from './board';
import { getCard } from './cards';
import { forcePlace } from './placement';
import { createRng, shuffle } from './rng';
import { STARTING_HAND } from './rules';
import { DEFAULT_GOALS } from './goals';
import type { AiKind, CardInstance, GameState, Goals, Player, PlayerId, PresetTile, Resources, Scenario, SetupState } from './types';
import { isTileKind } from './types';

export const PLAYER_COLORS = ['#c83a22', '#2794a3', '#6d9e41', '#d9a521'] as const;

/**
 * A small purse so turn 1 isn't empty: enough for a Farmer or Lumberjack plus a little
 * extra (XNA started with 20 of each). AP always comes from tiles.
 */
export const STARTING_RESOURCES: Resources = { food: 3, wood: 2, metal: 1, ap: 0 };

export interface NewGameOptions {
  width?: number;
  height?: number;
  playerNames?: string[];
  seed?: number;
  startingResources?: Resources;
  /** Card ids for each player's deck (shuffled per player). Defaults to the starter deck. */
  deck?: string[];
  /** Drawn first, in this order, before the shuffled `deck`. */
  deckTop?: string[];
  /** Players held by the game (see Scenario.idle). */
  idle?: PlayerId[];
  /** Players played by the computer. */
  ai?: Partial<Record<PlayerId, AiKind>>;
  startingHand?: string[];
  /** Tiles already on the board. */
  tiles?: PresetTile[];
  /** Start with a founding round (setup phase) instead of the first player's turn. */
  setup?: SetupState;
  scenario?: string;
  /** How the game is won and lost. Defaults to none (an endless sandbox, handy for tests). */
  goals?: Goals;
  /** Skip the movement phase (see Scenario.noMovePhase). */
  noMovePhase?: boolean;
}

/**
 * A new game. With `setup`, it starts in the founding round; otherwise the first
 * player's turn starts like any other (harvest, then placement phase).
 */
export function createGame(options: NewGameOptions = {}): GameState {
  const width = options.width ?? 8;
  const height = options.height ?? 6;
  const names = options.playerNames ?? ['Player 1', 'Player 2'];
  if (names.length < 1 || names.length > PLAYER_COLORS.length)
    throw new Error(`Supports 1-${PLAYER_COLORS.length} players`);
  const idle = new Set(options.idle ?? []);
  const ai = options.ai ?? {};
  // the first player always starts, and someone has to be playing
  if (idle.has(1)) throw new Error('Player 1 cannot be idle');

  const deckList = options.deck ?? expandDeck(STARTER_DECK);
  const deckTop = options.deckTop ?? [];
  for (const id of [...deckList, ...deckTop, ...(options.startingHand ?? [])]) getCard(id); // validate ids

  let rng = createRng(options.seed ?? Date.now());
  let nextUid = 1;
  const instances = (cards: readonly string[]): CardInstance[] => cards.map((card) => ({ uid: nextUid++, card, plays: 0 }));
  const setup = options.setup ?? null;
  if (setup && !isTileKind(getCard(setup.card).kind)) throw new Error(`Setup card ${setup.card} must be a tile`);

  const players: Player[] = names.map((name, i) => {
    let deck: string[];
    [deck, rng] = shuffle(deckList, rng);
    return {
      id: i + 1,
      name,
      color: PLAYER_COLORS[i] ?? '#888888',
      resources: { ...(options.startingResources ?? STARTING_RESOURCES) },
      // drawing pops from the end, so the fixed top goes last, reversed
      deck: instances([...deck, ...[...deckTop].reverse()]),
      // The founding card is dealt into every hand and played from there like any other card.
      hand: instances([...(options.startingHand ?? STARTING_HAND), ...(setup ? [setup.card] : [])]),
      ...(idle.has(i + 1) ? { idle: true } : {}),
      ...(ai[i + 1] ? { ai: ai[i + 1] } : {}),
    };
  });

  const state: GameState = {
    ...(options.scenario ? { scenario: options.scenario } : {}),
    width,
    height,
    board: Array.from({ length: height }, () => Array.from({ length: width }, () => null)),
    players,
    turn: {
      player: players[0]!.id,
      phase: setup ? 'setup' : 'place',
      round: 1,
      day: 0,
      drawn: 0,
      shuffled: 0,
      attackedFrom: [],
    },
    combat: null,
    setup,
    goals: structuredClone(options.goals ?? { win: [], lose: [] }),
    ...(options.noMovePhase ? { noMovePhase: true } : {}),
    holdTurns: {},
    outcome: null,
    nextUid,
    rng,
  };

  for (const t of options.tiles ?? []) {
    if (!inBounds(state, t.pos)) throw new Error(`Preset tile ${t.card} at ${t.pos.x},${t.pos.y} is off the board`);
    if (t.owner !== null && !players.some((p) => p.id === t.owner)) throw new Error(`Preset tile owner ${t.owner} doesn't exist`);
    forcePlace(state, t.owner, t.card, t.pos);
    for (const c of t.contents ?? []) forcePlace(state, t.owner, c, t.pos);
  }

  // no founding round: the first player's first turn starts right away
  if (!setup && !beginTurn(state, players[0]!.id, 1, [])) startNextTurn(state, []);
  return state;
}

/** Default founding card when a scenario doesn't name one. */
export const DEFAULT_FOUNDING_CARD = 'Village';

export function createScenarioGame(scenario: Scenario, options: { seed?: number } = {}): GameState {
  const start = scenario.start;
  return createGame({
    scenario: scenario.id,
    width: scenario.width,
    height: scenario.height,
    playerNames: scenario.playerNames,
    ...(options.seed !== undefined ? { seed: options.seed } : {}),
    ...(scenario.startingResources ? { startingResources: scenario.startingResources } : {}),
    ...(scenario.deck ? { deck: expandDeck(scenario.deck) } : {}),
    ...(scenario.deckTop ? { deckTop: scenario.deckTop } : {}),
    ...(scenario.idle ? { idle: scenario.idle } : {}),
    ...(scenario.ai ? { ai: scenario.ai } : {}),
    ...(scenario.startingHand ? { startingHand: scenario.startingHand } : {}),
    ...(scenario.tiles ? { tiles: scenario.tiles } : {}),
    goals: scenario.goals ?? DEFAULT_GOALS,
    ...(scenario.noMovePhase ? { noMovePhase: true } : {}),
    ...(start.type === 'found'
      ? {
          setup: {
            card: start.card ?? DEFAULT_FOUNDING_CARD,
            exclusiveQuadrants: start.exclusiveQuadrants ?? true,
          },
        }
      : {}),
  });
}
