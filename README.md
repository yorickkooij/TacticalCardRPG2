# Tactical Card RPG (TypeScript port)

See `../PORT_PLAN.md` for the full plan.

```bash
npm install
npm run dev        # sandbox at http://localhost:5173, card gallery at /gallery.html
npm test           # rules-engine tests
npm run typecheck
```

## Layout

- `src/core/` — pure rules engine (no DOM/Pixi). Game state is plain JSON.
  - `types.ts` — state, card definitions, conditions, effects
  - `conditions.ts` — evaluates `tileHas` / `tileLacks` / `tileIs` / `inRange` / `all` / `any`
  - `stats.ts` — derived tile stats (yield, slots, travel cost) and unit combat stats, including synergies
  - `placement.ts` — `canPlace` / `place` (adjacency, ownership, capacity, requirements, cost)
  - `actions.ts` — `validate` / `apply(state, action) → { state, events }`; the only way state changes
  - `harvest.ts`, `rules.ts` (tunable constants), `state.ts`, `board.ts`, `rng.ts`, `cards.ts`
- `src/data/cards.ts` — all cards, converted from the XNA `cardDef.xml` (port changes listed at the top)
- `src/render/` — Pixi: `boardView.ts` (board, territory, placement highlights, event animations), `cardView.ts`
- `src/ui/` — DOM: player bar, card palette, tile info, sounds, card tooltip
- `src/main.ts` — game controller (holds the state, dispatches actions, plays events)

## Screen layout

Follows the XNA HUD: player tabs hang from the top edge (always expanded; only the active player's portrait is in colour),
the board sits in a wooden frame, the deck and hand windows run along the bottom (raised during
placement, lowered otherwise) and the info column is on the right (turn, tile/card details, log).
Styles: `src/frames.css` (the ported 9-slice frames and buttons) and `src/hud.css` (layout).

## Scenarios

A scenario defines how a game starts: board size, players, deck, starting hand/resources,
pre-placed tiles, and whether the game opens with a founding round. One file per scenario in
`src/data/scenarios/`, registered in `src/data/scenarios/index.ts` (the `Scenario` type is in
`src/core/types.ts`). Pick one in the menu next to "New game".

**Founding round** (`start: { type: 'found' }`): before round 1, every player gets a
free Village (or the scenario's `card`) in hand and, in turn, plays it on any empty spot. With `exclusiveQuadrants` (default
on), a quarter of the board that already holds another player's tile is off limits; on odd-sized
boards the middle row and column belong to no quarter, so nobody can found there. Settlements
may not be founded side by side (touching corners is fine); later in the game a new settlement
also keeps off the corners of another player's settlement. Then
player 1's first turn starts with a normal harvest.

**Goals** (`goals: { win, lose }`, see `WinCondition` / `LoseCondition` in `src/core/types.ts`;
default: eliminate). Several can be active at once; the first win ends the game. Lose
conditions knock a player out; the last player left wins, and if everyone is out nobody does.
Each condition can be limited to some players (`players: [1]`) for asymmetric scenarios.

| Win | Checked |
|---|---|
| `eliminate`: every opponent owns no tiles | after every action |
| `buildings`: own N buildings (of a type) | after every action |
| `units`: N units (of a type, on a tile type or one tile) | after every action |
| `production`: harvest N of a resource in one turn | at your harvest |
| `holdTile`: own a tile at the start of N of your turns in a row | at your turn start |

| Lose | Checked |
|---|---|
| `deckEmpty`: your deck is empty | at your turn start |
| `turnLimit`: round N is over | when the next round would start |
| `unitDefeated`: one of your units of a type dies (e.g. a King) | after every action |

The turn panel lists the active player's objectives with progress.

## How a turn works (hot-seat)

1. **Harvest** (automatic): each of your tiles pays out (a Village gives 3 AP). Everyone
   starts with 3 food, 2 wood, 1 metal and no AP; there is no base AP: all AP comes from tiles.
2. **Place**: everything here costs AP, the same AP that later pays for movement.
   Click the deck to draw: the 1st draw of a turn is free, the 2nd costs 1 AP, and so on (hand
   limit 7). Your first turn opens with 3 extra cards drawn for free. The deck shows the *back* of its top card, so you know what kind comes next;
   **Shuffle** gives you a new top card: the first shuffle each turn is free, then 1, 2, … AP. Playing a hand card costs 1 AP plus the card's
   own cost: drag it onto the board (mouse or touch), or click it and then a highlighted spot.
   **Units** are recruited in a settlement, or directly on the tile their card names
   (Farmer on Fields, Lumberjack in a Forest, Miner on a Volcano). Workers get a bonus on
   their home tile (and the Miner next to Mountains); the bonus is listed on the unit card.
3. **Move**: click one of your tiles with units (tinted yellow), untick any units that should
   stay, then click a green tile. Moving costs no AP: every unit has movement points per turn
   (2, the Assassin 3; reset when your turn starts), and each step costs the entered tile's
   travel cost (min 1). A group goes as far as its slowest unit, and a unit that hasn't moved
   yet this turn can always take one step. Units only travel through your own territory. The
   red trail shows the cheapest route; the moved group stays selected so it can keep walking.
   With no unit able to move or attack, the placement button reads "End turn" and skips the
   movement phase; once your last unit has nothing left to do, the turn ends by itself.
   Once you can neither draw nor play any card in your hand, a note on the board says so, with
   the button to move on.
   **Attack**: with a tile selected, click an adjacent enemy (or neutral) tile. Free, but
   each tile can attack once per turn. Units have a **type** (melee, ranged or stealth), an
   **attack** and a **defense** (hit points). In the fight screen the attacker picks a fighter
   in the open, then the defender answers with one of theirs: the defender's advantage is
   that they can counter. Ranged beats melee, melee beats stealth, stealth beats ranged; the
   winning type deals +2. The two duel, both hitting for their attack every exchange, until
   one falls; then new fighters are picked. Damage persists after the fight (no healing
   yet). The defending units are always fought first. Settlements also have
   **fortification** points (Village 3, Castle +3, Church +1): once the defending units are
   gone, every attacking unit strikes the fortification once for its attack (no
   return fire). Damage stays, repaired 1 at the start of the owner's turn. When the defending
   tile has no units and no fortification left the attacker captures it (buildings included) and may move units in.
   **End turn** passes to the next player behind a cover screen so hands stay private.
   Unspent AP is lost when your turn ends; food, wood and metal are kept.

Dev tip: in `npm run dev`, `__tcrpg.game` / `__tcrpg.setGame(state)` in the console lets you
inspect or swap in any game state (not included in production builds).

Controls: drag a hand card onto the board (or click it, then a spot) · Space = next phase ·
Esc / right-click = cancel · click a tile to pin its info.
Rule constants live in
`src/core/rules.ts`; the starter deck in `src/data/decks.ts`.
- `public/assets/` — sprites, icons, effects and sounds copied from the XNA content folder
