# Loopbound Expansion Plan

## Purpose

This plan expands Loopbound from its current Act 1 prototype into a longer, more believable first chapter that teaches the player how the world, the time loop, survival, skills, discovery, mastery, and the larger threat fit together.

The focus is intentionally on **content structure and progression**, not implementation details or finished dialogue/content JSON.

Act 1 should feel like a real place that the player gradually understands rather than a sequence of obvious buttons. The player should repeatedly return to the same places with better knowledge, better skills, and better execution until a route that once felt impossible becomes routine.

---

# 1. Core design pillars

## 1.1 Four distinct progression layers

Loopbound should keep four concepts separate:

1. **Discovery** — what the character knows exists.
2. **Skills** — what the character knows how to do.
3. **Mastery** — how efficiently the character performs something through repetition.
4. **Survival** — how long the character can continue acting during the current loop.

This creates a consistent rule:

> Discovery tells you what exists. Skills tell you what you can do. Mastery tells you how efficiently you do it. Survival determines how long you can keep doing it this loop.

This separation is critical. Learning Tracking should not automatically mean the player is good at hunting. It means hunting-related actions become possible. Repeated hunts then become faster through mastery.

---

# 2. Action classification and persistence

Before expanding content, every action should have clear semantics so future systems do not rely on action IDs or animation names.

## Recommended action categories

- Explore
- Search
- Gather
- Hunt
- Combat
- Craft
- Study
- Social
- Stealth
- Travel
- Rest
- Consume
- Utility

Each action should also have an exertion level:

- None
- Light
- Moderate
- Heavy
- Extreme

And a persistence model:

- **Loop-local progress** — physical work that resets with the world.
- **Persistent progress** — knowledge/investigation/training that continues next loop.
- **Persistent completion** — once learned/discovered, it stays learned/discovered.
- **Repeatable execution** — repeats each loop but gets faster through mastery.

## Persistence rule of thumb

> Knowledge work persists. Physical outcomes usually reset.

Examples:

| Activity | Progress carries? | Completion carries? | Mastery carries? |
| --- | --- | --- | --- |
| Explore the Hollow | Yes | Yes | Yes |
| Search for deer migration routes | Yes | Yes | Yes |
| Learn Tracking | Yes | Yes | N/A / skill progression |
| Read a fieldcraft book | Yes | Yes | N/A |
| Hunt a deer | No | No | Yes |
| Pick berries | No | No | Yes |
| Cut wood | No | No | Yes |
| Kill the sentry | No | No | Yes |
| Fill a waterskin | No | No | Yes |
| Learn where the spring is | Yes | Yes | Yes |

This distinction should become a foundation for all later Acts.

---

# 3. Exploration as the default entry point to every area

Every new area should initially expose only the things a newcomer could reasonably know immediately.

The normal first action should be:

> **Explore the area**

Most area-specific actions remain hidden until exploration discovers the relevant point of interest.

Exploration progress should persist between loops because the character remembers where they have already looked.

## Exploration milestones

Exploration should reveal discoveries progressively rather than waiting for 100% completion.

Example for the Hollow:

- 0% — arrival point / root hollow
- 15% — spring
- 25% — fallen branches and usable wood
- 35% — berry thicket
- 45% — old hunter campsite
- 60% — animal tracks
- 75% — overgrown shrine stones
- 90% — hidden bandit observation route
- 100% — Hollow fully surveyed

A discovered object should remain known forever, while physical resources reset each loop.

The player therefore progresses from:

> “There must be something useful around here.”

into:

> “The spring is east of the roots, the berry patch is uphill, the sword is at the old campsite, and the sentry patrol crosses the western trail every morning.”

That is the intended Loopbound fantasy.

---

# 4. Skill tree

## 4.1 Skill philosophy

Do not make the skill tree primarily a spend-points menu.

Skills should represent **learned capabilities** that the character acquires from believable sources:

- a teacher
- a book
- observation
- repeated guided practice
- experimentation
- a quest/investigation

A skill unlocks actions or action methods. Mastery then improves execution.

Examples:

- Skill: **Basic Swordsmanship** — unlocks fighting with a sword.
- Mastery: **Fight the west sentry** — makes that specific fight faster.
- Broad mastery: **Combat** — gives slower general improvement across combat actions.

## 4.2 Example early skill tree

```text
SURVIVAL
│
├── Observation
│   ├── Foraging Basics
│   │   ├── Edible Plants
│   │   └── Herbalism
│   │
│   ├── Tracking
│   │   ├── Small Game
│   │   ├── Large Game
│   │   └── Field Dressing
│   │
│   └── Water Sense
│       ├── Identify Safe Water
│       └── Water Purification
│
├── First Aid
│   ├── Bind Wounds
│   └── Herbal Treatment
│
WOODCRAFT
│
├── Basic Woodcraft
│   ├── Firemaking
│   ├── Simple Tools
│   └── Simple Traps
│
COMBAT
│
├── Basic Footwork
│   └── Swordsmanship
│       ├── Guarding
│       └── Counterattack
│
SOCIAL / PRACTICAL
│
├── Bartering
└── Local Etiquette
```

Magic remains primarily in the existing aptitude/school system. The mundane skill tree should not replace the seven magical schools.

---

# 5. Skills available in Bellhollow during Act 1

Bellhollow should function as Act 1's first real learning hub. The player should not be able to learn everything immediately; time, money, prerequisites, and teacher availability should force choices across loops.

## Recommended first-village skills

### From Maren the Herbalist

- Observation
- Foraging Basics
- Edible Plants
- First Aid
- Herbal Treatment

Maren should be one of the first people who makes survival feel practical instead of game-like. Her lessons can begin as chores: sorting leaves, identifying roots, cleaning cuts, preparing a poultice.

### From a hunter/trapper NPC

Add a new village character, provisional name **Toren Vale**, an experienced hunter who supplies meat and hides to Bellhollow.

He can teach:

- Tracking
- Small Game
- Field Dressing
- Simple Traps
- later: Large Game

He should not simply hand over Tracking after one conversation. The player might first help check snares, identify prints, then spend persistent training progress learning how to read tracks.

### From a retired guard or militia instructor

Add a new village character, provisional name **Serah Rook**, a former road-guard who now helps train the local watch.

She can teach:

- Basic Footwork
- Swordsmanship
- Guarding

The player should initially be clumsy enough that training is slow. Learning Swordsmanship unlocks the sword method against the sentry, but it does **not** make the sentry easy.

### From Poll the Tinker

Existing Poll becomes more than a magitek XP dispenser.

He can teach:

- Basic Tool Use
- Basic Woodcraft
- Simple Traps
- later: mechanisms needed for tower/bandit alternatives

### From Old Sema

Old Sema remains the early Glyph teacher and should also help establish how formal magical knowledge differs from practical skills.

Possible early capabilities:

- Recognize Common Glyphs
- Read Simple Wards
- formal Glyph aptitude progression

These are closer to knowledge gates than mundane physical mastery.

---

# 6. Survival system: Health, Satiety, Hydration

Act 1 should introduce all three gradually.

## Health

- Resets each loop.
- Lost primarily through combat, injury, dangerous failures, starvation, and dehydration.
- Can be restored through rest, first aid, herbs, food effects, and later magic.

## Satiety

- Resets each loop.
- Drains while the character is actively spending in-loop time.
- Heavy actions accelerate drain.
- Reaching zero does not instantly kill the player; it begins harming Health.

## Hydration

- Resets each loop.
- Drains more urgently than Satiety.
- Heavy exertion increases the rate.
- Reaching zero begins harming Health significantly faster than starvation.

## Important rule

Drain should depend on **time spent performing actions**, not flat action-completion costs.

This naturally rewards mastery: a task that once took thirty minutes but later takes five minutes also consumes much less food and water.

## Introduction pacing

Do not overwhelm the player immediately.

Recommended order:

1. Health matters first through the sentry.
2. Hydration becomes noticeable while repeatedly exploring the Hollow and forest.
3. Satiety becomes important once players survive deep enough into a full two-day loop.

This means survival complexity arrives because the player is succeeding, not because the game throws three bars at them on minute one.

---

# 7. The hidden catastrophe / world-destruction event

This needs a major presentation change.

The world-ending deadline may remain mechanically fixed under the hood, but the player character **cannot know about it before experiencing or learning about it**.

## Rule

> Never show information the protagonist has not learned.

The first time the character reaches the catastrophe, there should be **no visible catastrophe countdown**.

The UI may show ordinary time of day and elapsed day/time because the character can observe those. It must not say “23:12 until world destruction” or expose a doom-clock concept.

## Knowledge progression for the deadline

### Before the first catastrophe

The character knows only:

- a friend was kidnapped
- bandits are involved
- something strange happened with the amulet
- death resets time

No apocalypse timer is shown.

### First catastrophe

At some point the player finally survives long enough instead of dying to the sentry or another hazard.

Then the world-ending event happens unexpectedly.

This should be a major Act 1 revelation.

The character learns:

> Something catastrophic happens late on the second day.

The Journal may then record an approximate remembered time.

### After one observed catastrophe

Future loops may show a **memory-based expected deadline**, but it should initially be approximate rather than omniscient.

Example concept:

> Expected catastrophe: late Day 2

or

> Last loop: the sky broke shortly after dusk.

### After investigating the tower/ritual

Once the player observes the ritual, learns its structure, or identifies its trigger, the estimate can become much more precise.

Only then should the UI legitimately expose an accurate countdown or deadline indicator.

This transforms the timer from a meta-game UI element into **earned knowledge**.

---

# 8. Act 1 target experience

Act 1 should not be a short tutorial. It should be a substantial first chapter where the player discovers the game's central language.

A fresh player should ideally need roughly **12–20 loops** to reach a first successful Act 1 conclusion, depending on routing and choices. Early loops will be short because the sentry and other mistakes kill the character; later loops become much longer as survival improves.

The exact target should be tuned through playtesting rather than hard-coded, but Act 1 should contain enough optional learning and discovery that efficient players can still choose different routes.

## What the player should understand by the end of Act 1

- physical resources reset
- knowledge persists
- partial knowledge work persists
- mastery makes repeated actions faster
- broad mastery helps related tasks
- skills unlock possibilities
- exploration reveals actions
- Health/Satiety/Hydration constrain long routes
- death is useful rather than purely punitive
- different solutions can bypass the same obstacle
- the amulet preserves more than ordinary memory
- the kidnapping is part of something larger
- the catastrophe is caused by a larger magical event, not simply random destruction
- Aldous Vane is an antagonist with motives rather than a cartoon villain

---

# 9. Expanded Hollow content plan

The Hollow should become the first small sandbox after the prologue rather than merely the location where the amulet and sentry happen.

## 9.1 Narrative role

The Hollow teaches:

- exploration
- persistent area knowledge
- survival basics
- search vs exploitation
- hidden skill-gated actions
- the first meaningful combat wall
- the value of avoiding an impossible fight
- repeated-route optimization

## 9.2 Hollow points of interest

### Root Hollow

The existing hiding place becomes a persistent known shelter.

Uses:

- hide from patrols
- short rest
- survive early loops without fighting
- eventually enables the player to live long enough to witness the catastrophe

### Cold Spring

Discovered through exploration.

Uses:

- restore Hydration
- later teach safe-water/purification concepts
- potential clue: unusual metallic/mineral taste near the amulet/tower influence

The earliest version should remain usable enough that the player cannot soft-lock themselves before learning Water Purification.

### Berry Thicket

Discovered early.

Before Foraging Basics:

- the player knows berries exist but cannot confidently identify the edible ones, or receives a poor/uncertain yield

After Foraging Basics / Edible Plants:

- proper Gather Berries action appears
- much better reliable Satiety recovery

### Windfall / Deadwood Patch

Provides wood once discovered.

Relevant later for:

- firemaking
- simple tools
- traps
- camp preparation

### Old Hunter Campsite

Existing sword source becomes a richer POI.

Discoveries can include:

- old sword
- broken snare
- weathered trail markings
- scraps hinting at local hunters

This naturally points the player toward Bellhollow's hunter rather than making the village teacher appear from nowhere.

### Game Trail

Exploration reveals animal signs.

Without Tracking:

- “Animal tracks” is merely a Journal/POI clue

With Tracking:

- persistent **Search the game trail** progress becomes available

Completing that investigation reveals where small game can reliably be found.

Then loop-local hunting becomes possible.

This is the model example for:

> Search carries over; the animal itself does not.

### Overgrown Shrine Stones

A low-key lore location.

Possible functions:

- hints that the region has older magical history
- symbols that Sema can later identify
- connection to the amulet without explaining it immediately

### Western Watch Route

Persistent observation/search can reveal:

- sentry patrol timing
- cover locations
- where he pauses
- possible stealth bypass

This creates alternatives to simply grinding sword mastery.

## 9.3 Hollow progression rhythm

Early loops:

- Explore
- find spring
- find berries/deadwood
- find campsite
- get sword
- approach sentry
- die

Middle loops:

- village skills make hidden Hollow actions appear
- forage efficiently
- track animals
- learn to prepare food/water
- practice swordplay
- inspect the sentry patrol

Later loops:

- Hollow becomes a highly optimized launch point
- player can collect supplies in minutes
- player knows whether to fight, sneak, or bypass the sentry
- most of the area feels “solved,” which demonstrates how much the player has changed

---

# 10. Expanded Bellhollow village plan

Bellhollow should feel like a functioning settlement, not a menu of four trainers.

It is the first place where the player realizes that **people are resources for knowledge, but they also have lives, jobs, relationships, and incomplete information**.

## 10.1 Village exploration

The first visit should primarily expose:

> Explore Bellhollow

Exploration gradually reveals districts/POIs.

Suggested milestones:

- Market Square
- Public Well
- The Bent Bell inn/tavern
- Maren's herb shop/garden
- Poll's workshop
- Study Hall / Old Sema
- Smithy and militia yard
- Hunter's shed / game market
- Small shrine
- Watch post / notice board
- old bell tower or civic archive

## 10.2 Bellhollow points of interest

### Market Square

Functions:

- gossip
- buying food
- selling herbs/game
- barter mastery
- discovering who in town knows what

### Public Well

Safe, reliable Hydration source.

This gives the village a concrete survival advantage and makes town visits meaningful even after the player has learned most of its lessons.

### The Bent Bell

Inn/tavern and social-information hub.

Functions:

- meals
- rest
- gossip
- overheard rumours
- bandit information
- Vane stories
- possible temporary work

### Maren's Herb Garden / Shop

Functions:

- Foraging Basics
- Edible Plants
- First Aid
- Life-school introduction
- herbs and healing

Maren should become one of Act 1's strongest recurring NPCs because she connects mundane survival with magical Life study.

### Poll's Workshop

Functions:

- tool use
- woodcraft
- traps/mechanisms
- Magitek introduction
- later possible alternate approaches to bandit/tower problems

### Study Hall / Sema's Lessons

Functions:

- literacy in glyphs
- formal magical knowledge
- town records
- old ward symbols
- history of Vane and the tower

### Militia Yard

Functions:

- Basic Footwork
- Swordsmanship
- Guarding
- repeated sparring

The yard gives the sentry progression a believable source. The character should not simply become a swordsman because they found a rusty sword.

### Hunter's Shed / Game Market

Functions:

- Tracking
- Small Game
- Field Dressing
- traps
- hunting economy

### Smithy

Functions:

- inspect/repair the old sword
- later obtain a better blade
- possible armor/defense path
- practical reason to earn gold

### Shrine

Functions:

- local beliefs
- funerary/world lore
- rumours around old magic
- contrast between village interpretation and Sema's academic interpretation

### Watch Post / Notice Board

Functions:

- bandit complaints
- missing travelers
- road warnings
- jobs
- gradual evidence that the kidnapping is part of a wider pattern

### Bell Archive / Old Belfry

Functions:

- history of Bellhollow
- why the town rings toward Vane's tower
- old correspondence
- delayed evidence that Vane was once a benefactor rather than always feared

This helps preserve the current idea that Vane believes his actions are merciful.

---

# 11. Act 1 character plan

Existing characters should be expanded and several grounded local characters added.

## Best friend

Role:

- emotional anchor of Act 1
- reason the protagonist enters danger before understanding the loop
- should have enough characterization in the prologue that rescue matters beyond being an objective marker

The best friend should have opinions, habits, and useful knowledge revealed across loops rather than remain a passive kidnapping target.

## Aldous Vane

Role:

- Act 1 antagonist
- former respected wizard/benefactor
- morally comprehensible, still dangerous

The village should provide contradictory stories:

- “Vane healed my mother.”
- “Vane stopped visiting years ago.”
- “The tower lights have been wrong lately.”
- “He hires rough people because no one else will do the work.”

The player should move from “evil wizard” to “something is badly wrong with a man who may genuinely believe he is saving people.”

## Maren the Herbalist

Existing NPC, upgraded to major Act 1 supporting character.

Personality direction:

- pragmatic
- kind without being sentimental
- suspicious of reckless magic
- remembers Vane as someone who once helped people

Functions:

- survival teacher
- Life aptitude teacher
- source of healing and local history

## Poll the Tinker

Existing NPC.

Personality direction:

- compulsively explains mechanisms
- curious rather than cautious
- knows enough about magical machines to identify that the amulet is abnormal, but not enough to solve it

Functions:

- practical skill teacher
- Magitek introduction
- later alternate solutions

## Old Sema

Existing implied teacher, formalize as a named NPC.

Personality direction:

- exacting
- skeptical
- deeply knowledgeable about glyphs but dismissive of superstition

Functions:

- Glyph instruction
- wards/history
- eventually identifies old symbols found in the Hollow

## Toren Vale — hunter/trapper (new)

Provisional name.

Personality direction:

- patient
- observant
- speaks little unless the protagonist demonstrates attention

Functions:

- Tracking
- Small Game
- Field Dressing
- Simple Traps
- source of knowledge about forest routes and unusual bandit traffic

## Serah Rook — retired road guard (new)

Provisional name.

Personality direction:

- dry humour
- dislikes heroic fantasies
- teaches survival-oriented fighting rather than flashy swordplay

Functions:

- Basic Footwork
- Swordsmanship
- Guarding
- gives believable context for why repeated combat eventually lets the protagonist beat the sentry

## Innkeeper — provisional name Nella Brant (new)

Functions:

- food
- lodging/rest
- gossip
- cheap jobs
- hears travelers' reports

She is useful for showing how information moves through the region.

## Blacksmith — provisional name Dain Merrow (new)

Functions:

- repair old sword
- better weapon route
- basic armor later
- economic sink for herbs/game/job earnings

## Bellhollow watch clerk / constable (new)

Functions:

- road reports
- missing persons
- bandit escalation
- allows the player to compare official knowledge with what they personally know

This character should *not* immediately believe a time-loop story.

---

# 12. Act 1 progression beats

The following sequence is a target narrative rhythm, not a rigid required route.

## Beat 1 — Ordinary world and kidnapping

- establish protagonist + best friend
- kidnapping occurs
- chase through orchard/lanes/ford
- character acts from urgency, not game knowledge

## Beat 2 — Hollow and amulet

- player reaches Hollow
- searches
- finds amulet
- dies
- wakes at amulet moment
- discovers the loop

## Beat 3 — First attempts

- player tries direct rescue
- explores Hollow
- finds old sword
- reaches sentry
- sword skill is inadequate or missing
- repeated attempts fail

The sentry should be a genuine mechanical wall, not a scripted “lose three times” event.

## Beat 4 — Learn instead of brute-force

The player realizes death is information.

Possible new goals:

- explore more of Hollow
- survive longer
- reach Bellhollow
- find someone who can teach swordplay
- discover food/water
- observe the sentry instead of attacking

## Beat 5 — Bellhollow opens

The village becomes the first hub.

The player discovers:

- teachers
- food/water economy
- magical schools
- local history
- bandit rumours
- Vane's reputation

Multiple loops can be spent almost entirely in the village learning skills.

## Beat 6 — Sentry breakthrough

Through some combination of:

- Swordsmanship
- repeated sentry mastery
- better weapon
- patrol observation
- stealth
- magic

…the player finally gets past the sentry.

A normal sword-focused route should expect several deaths before the first victory.

## Beat 7 — Survive long enough to see the catastrophe

A crucial Act 1 moment.

The player may achieve this by hiding, avoiding combat, stocking food/water, or simply becoming competent enough not to die.

The catastrophe happens unexpectedly late on Day 2.

Only now does the player understand that rescuing the friend is not the whole problem.

## Beat 8 — Bandit investigation

- camp reconnaissance
- tents/records
- kidnapping pattern
- connection to tower
- possible evidence of ritual supply movement

Searching/investigation can carry persistent progress where appropriate.

## Beat 9 — Tower investigation

- approach tower
- learn ritual layout
- understand Vane's objective
- improve catastrophe-time knowledge
- discover possible endings/solutions

## Beat 10 — Act 1 resolution

At least two viable resolutions should remain:

- violent interruption
- knowledge-based / peaceful resolution

The player should feel that Act 1 was solved by accumulated understanding, not just by reaching a sufficiently large stat number.

---

# 13. World and regional points of interest

Act 1's current geographic chain should remain recognizable, but each named region can contain multiple discoverable sub-POIs.

## Orchard Row

- protagonist's familiar starting environment
- friend relationship
- farm workers / ordinary life
- first contrast with later loops

## Orchard Gate

- public road
- kidnapping trail
- witnesses
- first choice of chase route

## Briar Lane

- shortcut
- scratches/slow terrain
- possible later mastered route

## Creek Ford

- water
- tracks
- crossing knowledge
- route-reading opportunity

## Fallen Oak

- chase clue
- cover
- trail fork

## Amulet Hollow

- first major sandbox
- survival
- amulet
- hunter camp
- sentry
- old shrine
- game trail

## Bellhollow

- first social hub
- teachers
- economy
- safe water/food
- lore
- equipment

## Forest Path

- transition into dangerous territory
- persistent tracking/route knowledge
- wild food/water opportunities

## Bandit Camp

- physical threat
- investigation
- supplies
- records
- clues tying kidnapping to Vane

## Wizard Tower Outer

- wards
- defensive mechanisms
- history
- ritual logistics

## Wizard Tower Inner

- Vane
- ritual
- catastrophe knowledge
- Act 1 endings

---

# 14. Believability rules for progression

## Skills must come from plausible sources

Do not unlock Swordsmanship from killing a wolf once. A teacher, manual, or explicit learning process should establish the skill first. Repetition then creates mastery.

## Discovery must reflect observation

Do not show “Hunt Deer” merely because deer exist in the JSON. The player first discovers signs, then learns Tracking, then investigates where the animals move, then hunting becomes possible.

## NPCs do not share protagonist knowledge

People reset with the loop. They should not remember previous conversations unless the world has a specific reason for them to do so.

The protagonist may skip or manipulate conversations because **they** remember, but the NPC should still be experiencing it for the first time that loop.

## The world does not label future facts

The UI should never reveal:

- catastrophe timing before it is known
- hidden locations before discovery
- skill-gated actions before the relevant capability is learned
- exact enemy information before observation/experience

## Mastery should shorten execution, not replace knowledge

A character cannot become faster at an action they do not know how to perform.

---

# 15. Recommended development sequence

## Phase A — action semantics

- required category for every action
- exertion classification
- persistence/progress scope
- optional semantic tags
- content validation
- Admin visibility/editing

No gameplay changes yet.

## Phase B — generic persistent-progress system

Use one framework for:

- area exploration
- skill learning
- investigations
- searches that represent accumulated knowledge
- books/research

## Phase C — exploration framework

- every region gets Explore Area
- POI milestone discovery
- hide undiscovered actions
- Journal records discoveries

## Phase D — skill tree

- skill definitions
- prerequisites
- learn-progress actions
- teacher/book/observation sources
- hide skill-dependent actions until learned

## Phase E — survival

- Health
- Satiety
- Hydration
- time/exertion drain
- food/water/healing interactions
- save migration and UI

## Phase F — Hollow content expansion

Implement the planned POIs, exploration milestones, survival resources, tracking route, and sentry observation path.

## Phase G — Bellhollow content expansion

Implement village exploration, new NPCs, teachers, jobs, food/water economy, and first-village skills.

## Phase H — sentry combat conversion

- real Health damage
- continuous practice
- several expected early deaths
- sword/stealth/magic/equipment alternatives

## Phase I — catastrophe knowledge system

- hide countdown before discovery
- first surprise catastrophe
- approximate remembered deadline after first observation
- exact knowledge only after investigation

## Phase J — Act 1 rebalance and playtest

Measure:

- loops to first sentry victory
- loops to first catastrophe
- loops to first village skill cluster
- loops to first tower access
- total fresh-player Act 1 duration
- whether survival produces choices instead of chores
- whether knowledge progress feels rewarding

---

# 16. Act 1 completion criteria for this expansion

Act 1 is ready when a fresh player can plausibly experience the following without external explanation:

- enter an unfamiliar area and understand that exploration reveals possibilities
- return next loop with exploration progress retained
- discover something that requires a skill they do not yet know
- learn that skill from a believable source in Bellhollow
- return and see the previously hidden action appear
- experience persistent search/investigation progress
- experience loop-local hunting/gathering that resets but becomes faster through mastery
- manage Health, Satiety, and Hydration during a longer route
- die to the sentry several times while visibly becoming more capable
- bypass or beat the sentry through at least two substantially different approaches
- survive long enough to see the world-ending event with no advance omniscient countdown
- gain increasingly accurate knowledge of the catastrophe in later loops
- understand Bellhollow as a community with people, trades, history, and conflicting knowledge
- reach the Act 1 climax through accumulated knowledge rather than a single linear grind

---

# 17. Content principle to preserve into later Acts

Every region should eventually answer four questions:

1. **What can I discover here?**
2. **What can I learn here?**
3. **What can I repeatedly exploit or overcome here?**
4. **How does knowing this place change future loops?**

If an area cannot answer those questions, it is probably functioning as a corridor rather than a meaningful Loopbound location.
