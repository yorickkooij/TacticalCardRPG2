import type { CardDef } from '../core/types';

// Converted from the XNA project's TacticalCardRPGContent/cardDef.xml.
// Port changes (see PORT_PLAN.md §8):
// - Ocean: XNA used travelcost -1 to mean "impassable"; now `impassable: true`.
// - Units/buildings: XNA defaulted every card's travelcost to 1 and summed it into the
//   host tile, so each unit made its tile 1 AP more expensive to cross. That looked
//   accidental; contained cards now default to 0 (Road keeps its explicit -1).
// - Church/School: "must be placed in a settlement" is now enforced.
// - Descriptions of Village, Castle and Harbour were rewritten to match the actual data
//   (their original text described rules that were never implemented).
// - Worker bonuses live on the workers (Farmer on Fields, Lumberjack in a Forest, Miner on a
//   Volcano or next to Mountains) instead of on the tiles, so players read them on the unit.
// - Units are recruited in settlements, or directly on their `recruitOn` tiles, and walk
//   with movement points (default DEFAULT_MOVEMENT in core/rules.ts) instead of AP.

export const CARDS: CardDef[] = [
  // ---------------------------------------------------------------- Units
  {
    id: 'Archer',
    kind: 'unit',
    name: 'Archer',
    desc: 'An archer is most effective in an open place, with no one to sneak up on him.',
    sprite: 'Archer',
    spriteVariants: ['Archer_female'],
    cost: { food: 2, wood: 2 },
    combat: { type: 'ranged', attack: 4, defense: 6 },
    effects: [
      { label: 'Assassin ally', when: { type: 'tileHas', card: 'Assassin' }, add: { attack: 1 } },
    ],
  },
  {
    id: 'Knight',
    kind: 'unit',
    name: 'Knight',
    desc: 'A knight is a very well trained unit, with exceptional melee skills.',
    sprite: 'Knight',
    cost: { food: 2, metal: 2 },
    combat: { type: 'melee', attack: 5, defense: 8 },
    effects: [
      { label: 'Archer ally', when: { type: 'tileHas', card: 'Archer' }, add: { attack: 1 } },
    ],
  },
  {
    id: 'Assassin',
    kind: 'unit',
    name: 'Assassin',
    desc: "An assassin makes good use of stealth. You won't ever know what hit you.",
    sprite: 'Assassin',
    cost: { food: 2, wood: 1, metal: 1 },
    combat: { type: 'stealth', attack: 5, defense: 4 },
    movement: 3,
    effects: [
      { label: 'Knight ally', when: { type: 'tileHas', card: 'Knight' }, add: { attack: 1 } },
    ],
  },
  {
    id: 'Farmer',
    kind: 'unit',
    name: 'Farmer',
    desc: 'A farmer. Produces 1 food, and 1 more when working Fields. Can be recruited right on Fields.',
    sprite: 'Farmer',
    cost: { food: 1 },
    yield: { food: 1 },
    combat: { type: 'melee', attack: 2, defense: 4 },
    recruitOn: ['Fields'],
    effects: [{ label: 'Working the Fields', when: { type: 'tileHas', card: 'Fields' }, add: { food: 1 } }],
  },
  {
    id: 'Lumberjack',
    kind: 'unit',
    name: 'Lumberjack',
    desc: 'A lumberjack. Produces 1 wood, and 1 more in a Forest. Can be recruited right in a Forest.',
    sprite: 'Lumberjack',
    spriteVariants: ['Lumberjack_female'],
    cost: { food: 1 },
    yield: { wood: 1 },
    combat: { type: 'melee', attack: 2, defense: 3 },
    recruitOn: ['Forest'],
    effects: [{ label: 'Logging the Forest', when: { type: 'tileHas', card: 'Forest' }, add: { wood: 1 } }],
  },
  {
    id: 'Miner',
    kind: 'unit',
    name: 'Miner',
    desc: 'A miner. Produces 1 metal, 1 more on a Volcano and 1 more next to Mountains. Can be recruited right on a Volcano.',
    sprite: 'Miner',
    spriteVariants: ['Miner_female'],
    cost: { food: 1 },
    yield: { metal: 1 },
    combat: { type: 'melee', attack: 1, defense: 3 },
    recruitOn: ['Volcano'],
    effects: [
      { label: 'Mining the Volcano', when: { type: 'tileHas', card: 'Volcano' }, add: { metal: 1 } },
      { label: 'Next to Mountains', when: { type: 'inRange', card: 'Mountains' }, add: { metal: 1 } },
    ],
  },

  // ---------------------------------------------------------------- Settlements
  {
    id: 'Village',
    fortification: 3,
    kind: 'settlement',
    name: 'Village',
    desc: 'A small village. Room for 3 units and 4 buildings. Produces 3 AP.',
    sprite: 'Village',
    yield: { ap: 3 },
    unitSlots: 3,
    buildingSlots: 4,
  },

  // ---------------------------------------------------------------- Buildings
  {
    id: 'Road',
    kind: 'building',
    name: 'Road',
    desc: 'This road allows for easier transportation over the environment it was built on.',
    sprite: 'Road',
    yield: { ap: 1 },
    travelCost: -1,
    buildingSlots: 1,
  },
  {
    id: 'Inn',
    kind: 'building',
    name: 'Inn',
    desc: 'A perfect way of stress relief for as long as man can remember.',
    sprite: 'Inn',
    cost: { food: 2, wood: 5 },
    yield: { food: 1 },
  },
  {
    id: 'Harbour',
    kind: 'building',
    name: 'Harbour',
    desc: 'Necessary for transportation by boat. Must be built on or next to an Ocean or Lake you own. Produces 1 food.',
    sprite: 'Harbour',
    cost: { wood: 3 },
    yield: { food: 1 },
    placeRequires: {
      type: 'any',
      of: [
        { type: 'inRange', card: 'Ocean' },
        { type: 'inRange', card: 'Lake' },
      ],
    },
  },
  {
    id: 'Church',
    fortification: 1,
    kind: 'building',
    name: 'Church',
    desc: 'A building used to pray. Must be placed in a settlement. +1 room for units.',
    sprite: 'Church',
    cost: { wood: 3 },
    unitSlots: 1,
    placeRequires: { type: 'tileIs', kind: 'settlement' },
  },
  {
    id: 'School',
    kind: 'building',
    name: 'School',
    desc: 'A building dedicated to education. Must be placed in a settlement. +1 room for buildings.',
    sprite: 'School',
    cost: { food: 2, wood: 2 },
    yield: { ap: 1 },
    buildingSlots: 1,
    placeRequires: { type: 'tileIs', kind: 'settlement' },
  },
  {
    id: 'Castle',
    fortification: 3,
    kind: 'building',
    name: 'Castle',
    desc: 'Protects your city when under attack. +1 room for units. Your units here get +1 attack.',
    sprite: 'Castle',
    cost: { wood: 3, metal: 2 },
    unitSlots: 1,
    effects: [{ label: 'Castle', target: 'unitsHere', add: { attack: 1 } }],
  },

  // ---------------------------------------------------------------- Environments
  {
    id: 'Fields',
    kind: 'environment',
    name: 'Fields',
    desc: 'Fields filled with nothing but lush, green grass. Also very suitable for building.',
    sprite: 'Fields',
    yield: { food: 1, wood: 1 },
    unitSlots: 1,
    buildingSlots: 1,
  },
  {
    id: 'Volcano',
    kind: 'environment',
    name: 'Volcano',
    desc: 'While living near a volcano can be dangerous, it provides both fertile soil and the necessary minerals.',
    sprite: 'Volcano',
    yield: { food: 1, metal: 2 },
    unitSlots: 2,
    buildingSlots: 2,
  },
  {
    id: 'Mountains',
    kind: 'environment',
    name: 'Mountains',
    desc: 'To build anything on a mountain, you first need to place a road on it. Very difficult to travel over them otherwise.',
    sprite: 'Mountains',
    yield: { metal: 2 },
    travelCost: 5,
    unitSlots: 0,
    buildingSlots: 1,
    hostRequires: [{ incoming: 'Road' }, { tile: { type: 'tileHas', card: 'Road' } }],
    effects: [{ label: 'Mountain road', when: { type: 'tileHas', card: 'Road' }, add: { travelCost: -2 } }],
  },
  {
    id: 'Forest',
    kind: 'environment',
    name: 'Forest',
    desc: 'An environment with a high density of trees. A lot of sunlight is stopped by the canopy.',
    sprite: 'Forest',
    yield: { wood: 1 },
    travelCost: 2,
    unitSlots: 2,
    buildingSlots: 1,

  },
  {
    id: 'Ocean',
    kind: 'environment',
    name: 'Ocean',
    desc: 'Though impossible to build on or cross, the sea can be a great food source.',
    sprite: 'Ocean',
    yield: { food: 1 },
    impassable: true,
    unitSlots: 0,
    buildingSlots: 0,
  },
  {
    id: 'Lake',
    kind: 'environment',
    name: 'Lake',
    desc: 'While not as big as the ocean, a lake is a good source of food.',
    sprite: 'Lake',
    yield: { food: 1 },
    unitSlots: 1,
    buildingSlots: 1,
  },
];
