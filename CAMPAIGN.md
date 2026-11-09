# Campaign plan: "The Borderlands"

The scenario progression. All 18 scenarios are built (`web/src/data/scenarios/c01…c18`).
`SCENARIOS` in `web/src/data/scenarios/index.ts` follows this list; the old test boards
live in `SANDBOX` (always open, not part of progress). `web/tests/campaign.test.ts` checks
the intended solutions of the builder scenarios (1–5, 16, 17) against the placement rules
and the goals. The combat scenarios are checked by reasoning only (see each file's comment) and by playtesting.

## How many scenarios: 18

There are 28 cards (13 units, 2 settlements, 7 buildings, 6 lands) plus about 7 rules that
aren't a card:

- drawing costs AP
- the deck running out
- movement and travel cost
- the attack-type triangle
- fortifications and sieges
- permanent damage and healing
- ally bonuses

That's about 35 things to teach. Introducing at most two per scenario takes about 15
scenarios. Add one "exam" at the end of each act, where nothing new appears and the player
combines what they learned, and you get **18**.

- **15 would be too few.** Several scenarios would have to teach 3 things at once, mostly in
  the combat act, where the triangle needs room.
- **20 would be padding.** The extra two would land in the economy act, which is already the
  simplest part. If 20 is wanted later, the easiest place is a second exam in Act II and a
  second monster in Act III.

## Who is the enemy?

The game is hot-seat only. A campaign with a "cleared" tick needs an opponent who isn't a
second human. In order of effort:

1. **Idle enemy** (built: `Scenario.idle`): a player flagged `idle` whose turns end on their
   own. Their units are preset on the board and only defend. Every combat scenario uses it,
   the finale included (as a grand assault for now).
2. **Scripted reinforcements** (moderate): an idle enemy that gets set units placed at set
   rounds ("round 4: 2 Knights appear at the keep"). This would make defence scenarios
   possible without an AI. Not built.
3. **AI opponent** (built: `Scenario.ai`, core/ai.ts): `{ 2: 'random' }` plays any legal
   action, `{ 2: 'greedy' }` the best-scoring one. The act-ending scenarios use it: 10 random,
   14 and 18 greedy. The AI draws from the same scenario deck as you.

The idle enemy needs `deckEmpty` scoped to the human (`players: [1]`). Otherwise an enemy
with no deck loses on its first turn.


## Story

After the Grey Plague, the old border provinces were abandoned. The Queen sends you, a
reeve with a cart of seed and a handful of settlers, to bring the land back. Bandits hold
the roads. Something worse holds the woods. And the King, who rode north to deal with it,
hasn't come back.

- **Act I, The Frontier:** found a village and make it feed itself.
- **Act II, The Bandit Roads:** clear the roads and learn to fight.
- **Act III, The Cursed Wood:** the plague is a curse. An outcast witch from the fen helps
  you through the cursed villagers and the werewolves they became, up to the Count of Red
  Peak who cast it.
- **Act IV, The Crown:** rescue the King, rebuild the court, and meet the usurper's army.

## Scenarios

New cards are in **bold**. "Enemy" says what the opponent needs (see the open question).

### Act I: The Frontier (economy, no enemy)

| # | Title | New | Lesson | Goal | Enemy |
|---|---|---|---|---|---|
| 1 | First Furrows | **Village** (preset), **Fields**, **Farmer** | Place land, recruit, harvest | Harvest 4 food in one turn | none |
| 2 | Timber | **Forest**, **Lumberjack** | Recruiting right on a tile; extra draws cost AP | Harvest 6 wood in one turn | none |
| 3 | By the Water | **Lake**, **Ocean**, **Harbour** | Buildings need a free slot; placement rules | Found your Village; harvest 6 food in one turn | none |
| 4 | Iron in the Hills | **Volcano**, **Mountains**, **Miner**, **Road** | Mountains need a Road first | Harvest 4 metal in one turn | none |
| 5 | Market Day | **Inn**, **Town Square**, **Townsfolk** | AP economy; deck runs out (`deckEmpty`) | Harvest 8 AP in one turn before the 11-card deck runs out | none |

### Act II: The Bandit Roads (movement and combat)

| # | Title | New | Lesson | Goal | Enemy |
|---|---|---|---|---|---|
| 6 | Strangers on the Road | **Knight** | Moving units, travel cost, Roads speed things up; first fight, vs Townsfolk | Eliminate two bandit farms (12 rounds) | idle |
| 7 | Arrows from the Ridge | **Archer** | Ranged beats melee: the bandits are all Knights; walls fall only once the defenders are gone | Eliminate (12 rounds) | idle |
| 8 | Knives in the Dark | **Assassin** | Stealth beats ranged; the triangle is complete; ally bonuses (Knight+Archer etc.) | Eliminate an archer wood and a mixed camp (14 rounds) | idle |
| 9 | The Bandit Keep | **Castle** | Fortifications, sieges, permanent damage: the keep (6 walls, heals 2) takes several turns and several sides | Hold the keep for 2 turns, or eliminate (18 rounds) | idle |
| 10 | Clearing the Roads *(exam)* | none | Everything so far, with a shuffled deck | Eliminate four camps (16 rounds, deck must last) | random AI |

Scenario 10 was going to be a defence ("Holding the Pass"), but that needs an enemy that
attacks. The exam is an all-out offensive, but the bandits are now a random AI, so they
strike back (a defence scenario can come later).

### Act III: The Cursed Wood (abilities and monsters)

| # | Title | New | Lesson | Goal | Enemy |
|---|---|---|---|---|---|
| 11 | Sickness in Millbrook | **Plague Doctor**, **Church** | Healing and regen: few soldiers, a small garrison; heal between fights instead of replacing the dead | Eliminate (16 rounds) | idle |
| 12 | The Witch of the Fen | **Witch** (joins you) | Hits-all attacks: one curse clears a tile of cursed Townsfolk; neutral tiles (the fen's Lakes) are taken by attacking them | Eliminate (14 rounds) | idle |
| 13 | Howls in the Forest | **Werewolf** (enemy only) | Terrain bonuses: werewolves are +1 in a Forest, enough to kill a Witch or Knight; take the ones in the open first | Eliminate (16 rounds) | idle |
| 14 | The Count of Red Peak | **Vampire** (enemy only) | The Vampire fully heals at the end of every turn, so it must die in one; melee beats stealth; the keep is on Mountains, so Roads matter | Kill the Count (enemy `unitDefeated: Vampire`), 18 rounds | greedy AI |

The Witch was going to be an enemy in 13, but an idle Witch never attacks, so her curse
would never show. She joins you in 12 instead and the werewolves move to 13. With the Count
dead, the curse lifts and the **Werewolves** join you from scenario 15. The **Vampire** can
return in the finale as a reluctant ally (or stay an enemy; your call).

The Vampire's ability is `regenerates` on its card: all its damage heals at the end of every
turn, anyone's.

### Act IV: The Crown (royals and the final war)

| # | Title | New | Lesson | Goal | Enemy |
|---|---|---|---|---|---|
| 15 | The King's Road | **King** (+ Werewolves join) | Auras (+1 attack to others); a unit you must protect (`unitDefeated: King` loses). The King starts cut off behind a line of usurper outposts | Get the King to the capital (`units` with `at`), 16 rounds | idle |
| 16 | A Court in Exile | **Queen**, **City**, **School** | Upgrading a Village to a City; unit and building slots; the Queen's defence aura | 5 of your units in a City, 12 rounds | none |
| 17 | The Fool's Errand | **Jester** | Royal AP engine. King on the board from the start, Queen in the deck (the Jester rule) | Harvest 10 AP in one turn, 10 rounds | none |
| 18 | The Last Battle *(exam)* | none | Everything. 9×7 board, two full armies preset, both sides with a King, Queen and City (walls 8) | Kill the usurper's King (or take every tile); lose if yours dies, 24 rounds | greedy AI |

In 15 the enemy is idle, not scripted: the King's danger is in his own attacks, since an
enemy only strikes back. The finale gives the **Vampire** to you as a reluctant ally, and
gives the usurper one too, in the Village south of his City.

Every one of the 28 cards is introduced by scenario 17.

## Decks

A scenario can set `deckTop`: cards drawn first, in that order, above the shuffled `deck`.
The first three come in the opening draw and then one per free draw. Use it to bring in a
new card on a chosen turn. If the player shuffles their deck, the order is lost.

Scenarios 1–4 use it so each lesson's cards arrive on time. The act's exam (5) is fully
shuffled.

Each scenario's deck is the cards introduced so far, weighted toward the new ones. This
keeps the hand from being clogged with things the player doesn't need yet. The test boards
(`combatTest2x1`, `emptyBoard4x4`, `kingOfTheHill5x5`) are in the Sandbox list.

## Suggested build order

1. ~~Act I (5 scenarios, all solo).~~ Done.
2. ~~Idle enemy flag, then Act II scenarios 6–10.~~ Done.
3. ~~Act III, plus Vampire regeneration.~~ Done.
4. ~~Act IV.~~ Done.
5. Playtest everything and tune the round limits, purses and enemy garrisons.
6. Later: scripted reinforcements or the AI, then a defence scenario ("Holding the Pass") and
   an active usurper in scenario 18.
