import type { Scenario } from '../../core/types';

/**
 * Campaign 16. The capital is only a Village; the usurper holds the old city. Rebuild a
 * court worthy of the crown before marching on him.
 * Teaches: upgrading a Village to a City (it keeps its units and buildings; the Village card
 * returns to your hand), room for units (City 4, + Church or Castle 1 each), building slots
 * (City 3, + School or Town Square 1), and the Queen (+1 defense to the others on her tile,
 * +1 more with the King).
 * Win: 5 of your units in a City. Solution: City + Church; King, Queen and 3 Townsfolk
 * (who bring 1 AP each in a settlement, which pays for the rest).
 */
export const c16ACourtInExile: Scenario = {
  id: 'c16-a-court-in-exile',
  name: 'A Court in Exile',
  description: 'Rebuild the court: raise the capital to a City and gather 5 of your people inside it, the Queen among them.',
  story:
    'The King is home, but home is little more than a village. The usurper holds the old city with its towers and halls, and the lords of the realm will not kneel to a king who sleeps under thatch.\n\n' +
    'The Queen has come north to join her husband, and she means to change that. Raise the capital into a City, gather a court inside its walls, and show the realm that the true crown has returned.',
  width: 5,
  height: 4,
  playerNames: ['You'],
  startingResources: { food: 4, wood: 6, metal: 4, ap: 0 },
  deck: { Townsfolk: 2, School: 1, Castle: 1, TownSquare: 1, Knight: 1, Archer: 1, Inn: 1 },
  deckTop: ['City', 'Townsfolk', 'Queen', 'Church'],
  startingHand: [],
  tiles: [
    { pos: { x: 2, y: 1 }, card: 'Village', owner: 1, contents: ['King'] },
    { pos: { x: 1, y: 1 }, card: 'Fields', owner: 1, contents: ['Farmer'] },
    { pos: { x: 3, y: 1 }, card: 'Forest', owner: 1, contents: ['Lumberjack'] },
    { pos: { x: 2, y: 2 }, card: 'Volcano', owner: 1, contents: ['Miner'] },
  ],
  start: { type: 'immediate' },
  goals: {
    win: [{ type: 'units', count: 5, onTile: 'City' }],
    lose: [{ type: 'turnLimit', days: 12 }],
  },
};
