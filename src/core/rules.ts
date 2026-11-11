// Tunable rule constants. Values from the XNA original unless noted.

/**
 * AP is reset to this at the start of each harvest, before tile AP yields are added
 * (XNA: 5). 0 means all AP comes from your tiles, e.g. 3 per Village.
 */
export const BASE_AP = 0;

/**
 * AP cost of drawing a card: the n-th draw of a turn costs n - 1 AP (0, 1, 2, …), so the
 * first draw is free and each extra one gets pricier. Replaces XNA's flat 3 draws per turn.
 */
export const drawCost = (drawsSoFar: number): number => drawsSoFar;

/** AP cost of playing a card from your hand, on top of the card's own cost. */
export const PLAY_AP_COST = 1;

/**
 * AP cost of shuffling your deck (you see the back of the new top card): the n-th
 * shuffle of a turn costs n - 1, so the first one is free.
 */
export const shuffleCost = (shufflesSoFar: number): number => shufflesSoFar;

/** Maximum hand size (XNA had 999, i.e. no limit; 7 is the PORT_PLAN default). */
export const HAND_LIMIT = 7;

/** Movement points per turn for units whose card doesn't say otherwise. */
export const DEFAULT_MOVEMENT = 2;

/**
 * Minimum movement cost of a step. XNA's A* treated cost ≤ 0 as a wall, which made
 * Fields + Road impassable by accident; now a Road can make a step free.
 */
export const MIN_STEP_COST = 0;

/** Free cards every player draws at the start of their first turn (round 1). */
export const OPENING_DRAW = 3;

/** Every player starts with these cards in hand (XNA: one Village). */
export const STARTING_HAND = ['Village'];

/**
 * Day and night take turns every round, so each player alternates between a day turn and
 * a night turn (with 1 player: every other day is night). Day 1 is daytime.
 * shortcut: assumes every player still takes a turn; once one is out the light drifts off
 * the round boundaries. Fine while it is only shown; store it per round if night gets rules.
 */
export const isNight = (day: number, players: number): boolean => Math.floor((day - 1) / players) % 2 === 1;
