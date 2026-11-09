# Tactical Card RPG — TypeScript Port Plan

Source: `original XNA project/` (C# / XNA 4, ~6.5k lines of game code).
Goal: rebuild the *gameplay* in TypeScript for the browser, reuse the pixel art, and leave behind the parts that were detours (custom UI framework, shaders, in-game data editor).

---

## 1. Guiding principles

1. **Rules core has zero rendering code.** All game logic lives in pure TypeScript over plain, serializable data. It must run headless in tests and in the AI. The original mixed rules with UI (e.g. `Field.OnChange()` reaching into `PlayingMode.cardUI`), which is why AI, undo and save/load never got finished.
2. **State in, actions in → new state + events out.**
   `apply(state, action) => { state, events }`. Renderers *play back* events as animations; they never mutate game state. This replaces the original's "animation callback finishes → game logic continues" chains (`Waiter`, `Animator(..., Done)`).
3. **Derived stats, not mutated stats.** The original applied/undid bonuses by mutating card fields (`CardBonus.ApplyBonus/UndoBonus`), which caused drift bugs (bonuses removed at fight start and partly never restored). In the port, a tile's/unit's effective stats are *computed* from base data + active effects every time they're needed.
4. **Cards are data.** Keep the original's best idea: card definitions with declarative conditions and effects. Convert `cardDef.xml` to a typed TS/JSON file.
5. **Seeded RNG** inside the state, so games are replayable and AI/tests are deterministic.
6. **Playable early.** Hot-seat 2-player on a small board before animations, AI or deck-building.

---

## 2. Tech stack (recommended)

| Concern | Choice | Why |
|---|---|---|
| Language/build | **TypeScript (strict) + Vite** | Fast dev server, zero-config bundling. |
| Tests | **Vitest** | Same config as Vite; rules core is test-first. |
| Board rendering | **PixiJS v8** | Sprite batching, nearest-neighbour scaling for pixel art, easy tweens/particles for the existing effect sprite-sheets. |
| UI panels (hand, info, dialogs, menus) | **Plain DOM/HTML + CSS** over the canvas | Replaces ~2k lines of the custom `GameManagement/UI` window system for free; tooltips, layout, scaling and accessibility come from the browser. |
| State/data validation | Plain TS types (+ optional `zod` for loading card JSON) | Card data stays editable by hand. |
| Audio | `HTMLAudioElement` / Howler.js | Reuse `card.mp3`, `letter.mp3`, `swords.mp3`. |

Alternative if you'd rather avoid Pixi: raw Canvas 2D with `imageSmoothingEnabled = false`. Workable at this scale, but you'd re-write tweening/sprite-sheet code yourself.

---

## 3. Project layout

New project next to the original: `Tactical Card Rpg V2/web/`

```
web/
  public/assets/         # copied PNGs/MP3s (see §7)
  src/
    core/                # pure rules — no DOM, no Pixi
      types.ts           # GameState, Tile, Unit, Building, Player, Action, GameEvent
      rng.ts             # seeded PRNG
      cards.ts           # card registry, lookup, instantiation
      conditions.ts      # condition evaluator (placeOn, bonuses)
      stats.ts           # derived stats: tile yield, capacity, travel cost, unit combat stats
      placement.ts       # canPlace / place
      harvest.ts
      movement.ts        # A* over owned tiles, AP costs
      combat.ts          # combat state machine
      turn.ts            # phase machine, win check
      apply.ts           # apply(state, action) => { state, events }
    data/
      cards.ts           # converted from cardDef.xml
      scenarios.ts       # starting setups / maps
    ai/
      placement.ts  movement.ts  battle.ts  index.ts
    render/              # Pixi: board, tiles, sprites, effects, event playback
    ui/                  # DOM: hand, deck, resource bar, card tooltip, combat dialog, move dialog
    main.ts
  tests/                 # Vitest, mostly against core/
```

---

## 4. Core data model (sketch)

```ts
type Resource = 'food' | 'wood' | 'metal' | 'ap';
type Resources = Record<Resource, number>;
type AttackType = 'melee' | 'ranged' | 'stealth';
type CardKind = 'settlement' | 'environment' | 'building' | 'unit';

interface CardDef {
  id: string;                 // 'Knight'
  kind: CardKind;
  name: string; desc: string;
  sprite: string;             // 'Knight' (+ optional female variant)
  cost: Partial<Resources>;
  yield?: Partial<Resources>;
  travelCost?: number;        // null/undefined = default 1; 'impassable' explicit
  impassable?: boolean;       // was "negative travel cost" (Ocean)
  unitSlots?: number;         // on tiles: capacity; on buildings: +capacity
  buildingSlots?: number;
  combat?: { health: number; melee: number; ranged: number; stealth: number };
  placeRequires?: Condition;  // was placeOn
  hostRequires?: Condition;   // was placedOnChecks (what may be placed on this tile)
  effects?: Effect[];         // was cardBonuses
  auraForUnits?: Effect[];    // was unitBonuses (e.g. Castle)
}

type Condition =
  | { type: 'tileHas'; card: string }                      // PlaceCheck
  | { type: 'tileLacks'; card: string }                    // IsHasNot
  | { type: 'inRange'; card: string; range?: number; count?: number; friendlyOnly?: boolean }
  | { type: 'all'; of: Condition[] }
  | { type: 'any'; of: Condition[] };

interface Effect {
  when: Condition;
  add: Partial<Resources & { travelCost: number; health: number; melee: number; ranged: number; stealth: number }>;
}

interface UnitInstance { uid: string; card: string; owner: PlayerId; damage: number; }
interface BuildingInstance { uid: string; card: string; owner: PlayerId; }
interface Tile { uid: string; card: string; owner: PlayerId | null; units: UnitInstance[]; buildings: BuildingInstance[]; }

interface GameState {
  board: (Tile | null)[][];      // [x][y]
  players: Player[];             // resources, deck, hand, drawsLeft
  turn: { player: PlayerId; phase: 'harvest' | 'place' | 'move'; number: number };
  combat: CombatState | null;
  rng: RngState;
  winner: PlayerId | null;
}
```

Notes:
- Units store **damage taken**, not current health, so health bonuses can come and go without corrupting HP.
- "Equipables" (units/buildings) are *contained* by tiles in state — no back-pointers (`PlacedOn`) to keep in sync; look up by uid.

---

## 5. Rules to port (and how)

### 5.1 Placement (from `Field.CanDropCard`, `FieldCard.CanAddCard`)
- Tile card → empty cell orthogonally adjacent to a tile you own; your **first** tile may go anywhere.
- Unit/building → onto a tile you own with a free slot of that kind.
- Must satisfy the card's `placeRequires` *and* the host tile's `hostRequires`.
- Must be able to pay; pay on placement.
- Capacity = tile base slots + slots granted by its buildings/units, recomputed whenever contents change.

### 5.2 Harvest (from `HarvestingPhase`)
- At start of your turn: AP reset to base (original: 5), then add each owned tile's derived yield (food/wood/metal/ap).
- Emit one `harvest` event per tile/resource so the renderer can replay the flying-icon animation.

### 5.3 Placement phase / deck (from `PlacementPhase`, `Deck`, `Hand`)
- Draw allowance per turn (original default 3; 10 was debug). Hand limit (original 999 = none).
- Starting hand includes one Village.

### 5.4 Movement (from `MoveWindow`, `AStar`, `Field.travelCosts`)
- Path only through **your own** tiles; each tile's derived travel cost; impassable tiles block.
- AP cost = path cost × units moved. Moving into a tile requires a free unit slot.
- Replace the drag-between-two-lists dialog with: select tile → select units → click destination (keep dialog as an option later).

### 5.5 Combat (from `Fight.cs`) — keep as-is, it's the strongest system
1. Attacker picks a tile adjacent to an enemy tile; both sides pick one unit each (simultaneous, hidden).
2. Show which synergy effects are active for each fighter (event list → animation).
3. Both secretly choose **Melee / Ranged / Stealth**:
   - Melee hits unless defender chose Ranged
   - Ranged hits unless defender chose Stealth
   - Stealth hits unless defender chose Melee
   - Damage = attacker's stat for the chosen type. Both resolve simultaneously.
4. Repeat until a unit dies; dead unit removed; pick new pair; repeat until one tile has no units.
5. Attacker wins with units remaining → tile ownership flips (see §6 for what happens next).

Model as a `CombatState` with sub-phases `pickUnits → reveal → pickAttacks → resolve → (loop|end)`, driven by actions `{type:'pickUnit'}`, `{type:'pickAttack'}`. Hot-seat needs a "pass the device" hide screen for the secret choice.

### 5.6 Synergies / effects (from `CardBonus`, `CardChecks`)
`derivedStats(state, target)` = base + Σ effects whose condition holds, where conditions are evaluated relative to the tile hosting the card (as in the original `Equipable.PlacedOn` logic). Port every effect in `cardDef.xml` with a unit test each.

### 5.7 AI (from `AI/`)
Keep the original split: placement / movement / battle parts. Start with:
- Placement & movement: enumerate legal actions (the core gives these for free), pick random → then greedy scoring.
- Battle: port `BasicBattleAI.chooseAttack` weighting and best-total-stats unit pick.
Because the core is pure, a later upgrade to lookahead/MCTS is straightforward.

---

## 6. Design gaps to decide (with suggested defaults)

These were never designed in the original. Defaults let us build now; change later.

| Question | Suggested default |
|---|---|
| Win condition | Capture all enemy **Settlements** (or eliminate all enemy tiles). Optional: turn limit with score = tiles + resources. |
| After capturing a tile | Surviving attacking units may move in for free (up to capacity); enemy buildings on it switch owner. |
| Units on a tile that can't hold them anymore | Excess units are lost (or bounced back to hand). |
| Starting setup | Each player starts with a Village placed on a fixed start spot + small starting hand; neutral terrain pre-placed (Carcassonne-like map) vs. fully empty board — try both via `scenarios.ts`. |
| Deck | Fixed starter deck first (e.g. 30 cards); deck builder in a later milestone. |
| Draws per turn / hand limit | 3 draws, hand limit 7. |
| One attack per turn? | One attack per source tile per turn. |
| Tiles with 0 unit slots (Ocean, Mountains) | Can't be attacked or captured without units… decide whether empty enemy tiles are captured by just moving adjacent + spending AP. Suggested: attacking an empty enemy tile captures it immediately. |

---

## 7. Assets

Reuse (copy to `web/public/assets/`):
- `Cards/*.png` — unit/tile/building sprites (48×30-ish pixel art), card frames (`card_unit`, `card_nature`, `card_manmade`, `card_building`, backs, `card_unit_attack`), female variants.
- Icons: `icon_food/wood/metal/AP/health/melee/ranged/stealth/units/buildings` (+ `2` and `_small` variants).
- Board UI: `hover*.png`, `selected.png`, `selection*.png`, `emptyspot.png`, `tile *.png`, `fightblueback/fightredback.png`, `cursor.png`.
- Effects sprite-sheets: `Slash1-3`, `hitbyarrow` (3×4), `hitbystealth` (3×4), `fade` (4×4), `clash` (2×2).
- `UI/` wood frames/buttons → usable as CSS `border-image` for panels.
- Sounds: `card.mp3`, `letter.mp3`, `swords.mp3`. Music `lucmusic.mp3` — confirm you have rights before shipping.
- Unused so far but present: `Jester.png`, `Mugshots/earl_1.png` (ideas for future cards/characters).

Replace:
- `.spritefont` fonts → a pixel web font (e.g. via Google Fonts) or a bitmap font for Pixi.
- `.fx` shaders (holo/foil, hq2x) → drop for now; a Pixi filter can recreate the holo foil later.

Build step: pack the sprites into a texture atlas (e.g. with a small Vite plugin or TexturePacker) once things stabilise; loose PNGs are fine at first.

---

## 8. Known original bugs/inconsistencies — fix in port, don't copy

- `FieldCard.RemoveCard` checks `Units[i]` when removing a building.
- `PlacedOnCheck` never stores `mustBothApply` → always OR.
- Bonuses removed at fight start and only fighter bonuses re-applied.
- Card text vs data mismatches: Castle ("−1 damage" vs +1 melee), Village ("1 building" vs 4 slots), Church/School "must be in settlement" not enforced, Harbour "1 food per connected Ocean, max 5" not implemented.
- Negative travel cost doubles as "impassable" (Ocean) *and* "reduces cost" (Road) — split into `impassable` + `travelCost` modifier.
- `RandomAI` uses `Random.Next(len - 1)` → never picks the last move.
- Captured tile stays empty (move-in commented out).

---

## 9. Milestones

Each milestone ends in something runnable or tested.

| # | Milestone | Done when |
|---|---|---|
| 0 | **Scaffold** — Vite + TS strict + Vitest + Pixi; copy assets | Dev server shows a scaled pixel sprite crisp at 2×/4×. |
| 1 | **Card data + rules engine** — types, `cards.ts` conversion, conditions, derived stats | Tests cover every card in `cardDef.xml` (yields, slots, travel cost, every synergy). |
| 2 | **Board, placement, harvest** (core + minimal render) | Click-to-place tiles/units/buildings on an 8×6 board, resources update, illegal placements rejected. |
| 3 | **Turn loop, hot-seat 2P** | Harvest → place → move cycles between two players with phase banner. |
| 4 | **Movement** — A*, AP cost, move UI | Units move along a highlighted path; AP deducted; path blocked by enemy/impassable tiles. |
| 5 | **Combat** — state machine + combat dialog | Full fight with secret RPS choice, synergy reveal, damage, deaths, capture. Unit-tested resolution table. |
| 6 | **Win condition + setup scenarios** | A complete game can be won. |
| 7 | **AI opponent** | Play vs. random AI, then greedy AI; AI-vs-AI headless simulation script for balance checks. |
| 8 | **Juice** — event playback: harvest icons, card flip/rotate on capture, slash/arrow/stealth/clash/fade effects, screen shake, sounds | Feels like the original. |
| 9 | **Later** — deck builder, save/load (state is JSON → trivial), undo (keep past states), map/scenario editor, holo-foil filter, more cards (Jester?), online play | — |

Milestones 1–6 are the "real game"; 7–8 make it fun; 9 is where the original got side-tracked — deliberately last.

---

## 10. Balance tooling (cheap win from the pure core)

With a headless core + AI, add `npm run sim -- --games 1000` that runs AI-vs-AI and reports win rate by first player, average game length, card usage and combat type win rates. This turns "gameplay far from final" into something measurable.
