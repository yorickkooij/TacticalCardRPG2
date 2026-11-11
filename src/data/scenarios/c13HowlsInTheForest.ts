import type { Scenario } from '../../core/types';

/**
 * Campaign 13. The worst-cursed villagers have become Werewolves (melee 5/7, +1 attack in
 * a Forest).
 * Teaches: terrain bonuses. Outside the woods a Werewolf strikes back for 5, which your Witch
 * (6 defense) and Knights (6) survive; in a Forest it strikes back for 6 and kills them.
 * The Forest has no regen though, so a wounded wolf there stays wounded.
 * Useful numbers: Witch curse 4 to every wolf on the tile; Archer 8 kills one outright (but
 * dies to the counter); Knight 3.
 *
 * Map (W = Werewolf, T = Townsfolk):
 *   F . . W(Fields) . .
 *   V M . .         . WW(Village)
 *   W . . .         . .
 *   . . . .         WT(Forest) .
 */
export const c13HowlsInTheForest: Scenario = {
  id: 'c13-howls-in-the-forest',
  name: 'Howls in the Forest',
  description: 'Werewolves prowl the valley, and they are deadliest in the woods. Hunt the ones in the open first.',
  story:
    'The Witch warned you that the curse would not stand still. In the villages it touched first, the afflicted no longer walk on two legs. At night the valley fills with howling.\n\n' +
    'Werewolves are strong in the open and stronger among the trees, where the dark is theirs. Do not follow them into the forest until you have to. Hunt the ones in the fields and villages first, and when you go into the woods, go in force.',
  width: 6,
  height: 4,
  playerNames: ['You', 'The Afflicted'],
  idle: [2],
  startingResources: { food: 6, wood: 5, metal: 5, ap: 0 },
  deck: { Witch: 1, Archer: 2, Knight: 1, PlagueDoctor: 1, Fields: 1, Road: 1, Forest: 1 },
  deckTop: ['Witch', 'Knight', 'Fields', 'Road'],
  startingHand: [],
  tiles: [
    { pos: { x: 0, y: 1 }, card: 'Village', owner: 1 },
    { pos: { x: 0, y: 0 }, card: 'Fields', owner: 1, contents: ['Farmer'] },
    { pos: { x: 0, y: 2 }, card: 'Forest', owner: 1, contents: ['Lumberjack'] },
    { pos: { x: 1, y: 1 }, card: 'Volcano', owner: 1, contents: ['Miner'] },
    { pos: { x: 3, y: 0 }, card: 'Fields', owner: 2, contents: ['Werewolf'] },
    { pos: { x: 5, y: 1 }, card: 'Village', owner: 2, contents: ['Werewolf', 'Werewolf'] },
    { pos: { x: 4, y: 3 }, card: 'Forest', owner: 2, contents: ['Werewolf', 'Townsfolk'] },
  ],
  start: { type: 'immediate' },
  goals: {
    win: [{ type: 'eliminate', players: [1] }],
    lose: [{ type: 'turnLimit', days: 32, players: [1] }],
  },
};
