import type { ActionError, Resource } from '../core';

export const REASON_TEXT: Record<ActionError, string> = {
  unknownPlayer: 'unknown player',
  gameOver: 'the game is over',
  playerOut: "you're out of the game",
  outOfBounds: 'outside the board',
  cannotAfford: "you can't afford it",
  occupied: 'that spot is taken',
  notAdjacent: 'new tiles must touch your territory',
  noTile: 'it needs to go on a tile',
  notOwner: "that tile isn't yours",
  noUnitSlot: 'no free unit slot',
  noBuildingSlot: 'no free building slot',
  placeRequirement: "the card's placement rule isn't met",
  hostRequirement: "this tile doesn't allow it (yet)",
  notYourTurn: "it isn't your turn",
  wrongPhase: 'not in this phase',
  notInHand: "that card isn't in your hand",
  deckTooSmall: 'there is nothing to shuffle',
  handFull: 'your hand is full',
  deckEmpty: 'your deck is empty',
  noUnitsSelected: 'select at least one unit',
  unitNotHere: "that unit isn't on this tile",
  sameTile: 'pick a different tile',
  noPath: 'no route through your own territory',
  notEnoughAP: 'not enough time',
  noMovementLeft: 'not enough movement points left this turn',
  recruitLocation: 'units are recruited in a settlement (or on the tile their card names)',
  inCombat: 'finish the fight first',
  noCombat: 'there is no fight going on',
  notInCombat: "you're not part of this fight",
  ownTile: "you can't attack your own tile",
  noUnits: 'there are no units here to attack with',
  alreadyAttacked: 'this tile already attacked this turn',
  unitSpent: 'this unit already attacked',
  defendersRemain: 'defeat the defending units first',
  invalidChoice: "that isn't a valid choice",
  tooManyUnits: "that many units won't fit",
  quadrantTaken: 'another player already settled this quarter of the board',
  noQuadrant: 'the middle row and column belong to no quarter',
  settlementTooClose: "too close to another player's settlement",
  alreadyFounded: 'you already founded your settlement',
};

export function escapeHtml(s: string): string {
  return s.replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c] ?? c);
}

/** "Name's", except the player named "You" gets "Your". */
export const possessive = (name: string) => (name === 'You' ? 'Your' : `${name}'s`);

export const icon =(name: string, alt: string) =>
  `<img class="icon" src="assets/icons/${name}.png" alt="${alt}" title="${alt}">`;

export const RESOURCE_NAME: Record<Resource, string> = {
  food: 'Food',
  wood: 'Wood',
  metal: 'Metal',
  ap: 'Time',
};

/** One-line explanations for tooltips. */
export const RESOURCE_HINT: Record<Resource, string> = {
  food: 'Food: pays for units.',
  wood: 'Wood: pays for buildings and some units.',
  metal: 'Metal: pays for elite units and the Castle.',
  ap: 'Time: spent on drawing, shuffling and playing cards. What your tiles produce each day; unused time is lost at the end of your turn.',
};
