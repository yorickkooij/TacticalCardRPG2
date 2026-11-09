# Campaign plan: "The Borderlands"

The scenario progression. Act I is built (`web/src/data/scenarios/c01…c05`); the rest is a
draft. `SCENARIOS` in `web/src/data/scenarios/index.ts` follows this list; the old test boards
live in `SANDBOX` (always open, not part of progress). `web/tests/campaign.test.ts` checks
each scenario's intended solution against the placement rules and the goal.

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

## The big open question: who is the enemy?

The game is hot-seat only. A campaign with a "cleared" tick needs an opponent who isn't a
second human. In order of effort:

1. **Idle enemy** (small engine change): a player flagged `idle` whose turns end on their
   own. Their units are preset on the board and only defend. This covers Acts I–III fully:
   bandit camps, a witch's hut and a vampire's keep are all things you attack.
2. **Scripted reinforcements** (moderate): an idle enemy that gets set units placed at set
   rounds ("round 4: 2 Knights appear at the keep"). This makes defence scenarios (10, 15)
   possible without an AI.
3. **AI opponent** (milestone 7 in PORT_PLAN.md): needed for the final battle to feel like a
   battle. Until it exists, scenario 18 can be played hot-seat.

The idle enemy needs `deckEmpty` scoped to the human (`players: [1]`). Otherwise an enemy
with no deck loses on its first turn.

Recommendation: build option 1 together with Act I. Act I has no enemy, so the idle flag can
be built and tested in parallel. Decide on 2 or 3 when Act II is done.

## Story

After the Grey Plague, the old border provinces were abandoned. The Queen sends you, a
reeve with a cart of seed and a handful of settlers, to bring the land back. Bandits hold
the roads. Something worse holds the woods. And the King, who rode north to deal with it,
hasn't come back.

- **Act I, The Frontier:** found a village and make it feed itself.
- **Act II, The Bandit Roads:** clear the roads and learn to fight.
- **Act III, The Cursed Wood:** the plague's source: a witch, cursed villagers turned
  werewolves, and the count in the mountains behind it all.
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
| 6 | Strangers on the Road | **Knight** | Moving units, travel cost, Roads speed things up; first fight vs workers | Eliminate the bandit camp | idle |
| 7 | Arrows from the Ridge | **Archer** | Ranged beats melee: the bandits are all Knights | Eliminate | idle |
| 8 | Knives in the Dark | **Assassin** | Stealth beats ranged; the triangle is complete; ally bonuses (Knight+Archer etc.) | Eliminate a mixed camp | idle |
| 9 | The Bandit Keep | **Castle** | Fortifications, sieges, permanent damage: you can't take the keep in one turn | Hold the keep for 2 turns | idle |
| 10 | Holding the Pass *(exam)* | none | Defend: bandits come for your village | Hold your village until round 10 | scripted or hot-seat |

### Act III: The Cursed Wood (abilities and monsters)

| # | Title | New | Lesson | Goal | Enemy |
|---|---|---|---|---|---|
| 11 | Sickness in Millbrook | **Plague Doctor**, **Church** | Healing and regen: start with a wounded garrison; heal before you push | Eliminate | idle |
| 12 | Howls in the Forest | **Werewolf** (enemy only) | Terrain bonuses: werewolves are +1 in a Forest; lure them onto Fields | Eliminate | idle |
| 13 | The Witch of the Fen | **Witch** (enemy only) | Hits-all attacks: don't stack weak units; spread out | Kill the Witch (enemy `unitDefeated: Witch`) | idle |
| 14 | The Count of Red Peak | **Vampire** (enemy only) | Stealth 6 attack: answer with melee; the keep is on Mountains, so Roads matter | Kill the Vampire | idle |

Werewolves and the Witch are enemy-only here. Story: the werewolves are cursed villagers,
and once the Witch falls they join you. That puts **Werewolf** and **Witch** in the player's
deck from scenario 15. The **Vampire** joins in the finale as a reluctant ally (or stays an
enemy; your call).

### Act IV: The Crown (royals and the final war)

| # | Title | New | Lesson | Goal | Enemy |
|---|---|---|---|---|---|
| 15 | The King's Road | **King** | Auras (+1 attack to others); a unit you must protect (`unitDefeated: King` loses) | Get the King to the capital (`units` with `at`) | scripted |
| 16 | A Court in Exile | **Queen**, **City**, **School** | Upgrading a Village; building slots; defence aura | Own 5 buildings | none or idle |
| 17 | The Fool's Errand | **Jester** | Royal AP engine. King on the board from the start, Queen in the deck (the Jester rule) | Harvest 10 AP in one turn | none |
| 18 | The Last Battle *(exam)* | none | Everything. Big board (about 8×8), two full armies preset, both sides with a King | Kill the enemy King, keep yours alive | AI or hot-seat |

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
2. Idle enemy flag, then Act II scenarios 6–9.
3. Act III (no new engine work beyond the idle enemy).
4. Scripted reinforcements, then scenarios 10 and 15.
5. Scenarios 16–17.
6. Scenario 18 hot-seat now; vs AI once milestone 7 lands.
