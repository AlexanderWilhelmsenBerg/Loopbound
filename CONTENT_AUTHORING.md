# Loopbound Content Authoring

Loopbound is designed as a small time-loop game engine with game content stored as JSON.

## Where to edit

Use the [Godot authoring workspace](docs/gameplay/godot-authoring.md) to edit
repository data, maps and menu assets. It links to the browser Content Studio
and cast workshop for playtesting and animation previews.

The repository content lives under `src/content/`:

- `core.json` — regions, routes, schools, resources, generators and core actions.
- `story/global.json` — shared Act 1 NPCs, persistent flags and genuinely cross-location story beats.
- `story/orchard.json` — Orchard Row opening, gathering, friendship lesson and raid.
- `story/hollow.json` — amulet discovery, binding, sentry and Hollow progression.
- `story/bellhollow.json` — town conversations, tutors and Bellhollow knowledge.
- `story/local-errands.json` — the charcoal load and storm bell quests across Bellhollow and Forest Path.
- `story/forest-path.json` — the split-yew discovery, handcart rescue, and its aftermath at Maren’s.
- `journalQuests.ts` — quest guidance and witnessed outcomes for the Journal.
- `journalPeople.ts` — names and retained note links for the People tab.
- `story/bandit-camp.json` — camp investigation, patrol intelligence and bandit clues.
- `story/tower.json` — tower investigation, ritual evidence, Vane and endings.
- `story/order.json` — preserves action/event/dialogue presentation order when the story files are composed; normally leave it alone unless intentionally reordering content.
- `prologue-expansion.json` — chase locations between Orchard Row and the Hollow.
- `balance.json` — global timing, aptitude, search, mastery and Survival tuning.
- `framework.json` — cross-cutting authoring metadata such as map positions, action mastery families and special continuous-practice rates.
- `manifest.json` — the primary pack load order.

The game also has an **Admin → Content Studio** screen. It edits the *resolved content index* the running engine is actually using. That is useful when content is composed from more than one pack: you can inspect/change the final region, action or event without having to guess which source produced it.

The Content Studio can:

- edit a region/location and its routes;
- edit every action, method, base duration, cost and grant;
- edit events, conditions and effects;
- edit dialogue/story text, lore and journal entries;
- edit schools, generators, resources, deposits and NPCs;
- edit all balance and diminishing-return values;
- apply a change live for quick testing;
- save a browser-local content override that survives refreshes;
- import/export the full resolved game as JSON.

A browser content override changes **content**, not the player's save. Use **Reset to repository JSON** in Admin to remove it.

The new-game experimental pacing preset is save-scoped and uses
`src/content/playtestPacing.ts` for the two shortened boundaries, the
uncorrected catastrophe profile, and alternate approximate timing prose.
The standard profile is still authored and validated normally; opening
Content Studio does not change a campaign's selected preset.


## Journal quests and loop changes

Use the Godot authoring workspace to edit Journal guidance. The generated
definitions live in `src/content/journalQuests.ts`. The editor stores changed
fields in `src/content/journal-authoring.json`. A quest can require prior
discovery. The first matching step provides the objective, status and action
or destination, with the matching method shown during a running task. Use the same flags,
journal topics and resources as the underlying action. Place same-loop outcomes
ahead of earlier stages so a quest can show completion now and be replayed
after reset. Use retained knowledge for things the protagonist remembers.

Give each unfinished step a short `hint` in the Godot quest editor. Name a
landmark, first turn or person the character can reasonably look for at
that point. Put exact directions discovered later on a later step.
Keep appointment details in `detail` and longer accounts in `story`.

The Skills page reads `journalSkills.ts` after a skill is recognized through
practice. Include a real practice action, an instructor, evidence for naming
them and a search clue for players who have yet to meet them. A lead alone
must never create an entry. Use the existing skill record for the rank and
earned technique.

Use `supplies` for what to gather before a later task. The journal reads
current method costs and possession requirements from the action. Give item
sources readable directions and gate precise pickup locations behind their
discovery. Add story entries as witnessed notes or learned topic references.
The quest displays them below the objective, its item list, and directions.

Only name places and discoveries the character has grounds to know about.
Destination links use the existing known map, and they preview routes without
travel. A quiet deadline or encounter elsewhere should not tell the player
what just happened. Add noteworthy physical outcomes to `journalOutcomes.ts`
using witnessed event IDs. The loop record keeps those outcome IDs alongside
the topics and lore learned in that run. Older loop records can still display
their original recap. Quest guidance does not alter access conditions, grant
rewards, or advance time.

Field expeditions can use `persistentWork` for ground checked, clues compared,
or a form understood. Use loop-local inventory or world state for a cut
fitting, a repaired object, or a treatment underway. Give the player a real
replacement or cleanup step for another attempt while the site is available.
Leave work open throughout the day when the site can support it. If a person
or working space is only available later, make the opening discoverable and
leave preparation available earlier. Give every cutoff a physical cause the
character can learn, and keep safe investigation available when it can still
teach something. A live magical working adds its hidden strain before
completion rewards. See [Act I magic rules](docs/gameplay/magic.md#act-i-rules).

### People

The People tab records the location and loop of the last displayed line from
a registered speaker. Notes can introduce a person by name before a conversation
or restore a known reference in an older save. Link only notes that actually
identify the person. A shared anonymous speaker ID should stay out of People.
The last conversation's location is a memory. When someone moves, use the
current quest or a witnessed local scene to communicate their whereabouts.

Use the [character voice guide](docs/story/characters/README.md) when writing
dialogue and the [decision records](docs/adr/README.md) when extending an Act's
quest, journal, skill or magic rules.

### Remembered conversations

Use `Dialogue.loopVariants` to change what the protagonist asks and how the
other person answers. A `journalTopic` condition with
`"fromEarlierLoop": true` requires the topic in the persistent Journal and
excludes topics first gained in the current loop. Leave the field out when
the protagonist may use the clue immediately. A high loop number alone
provides no evidence.

Pair a returning question with a reply that makes sense to someone meeting
the protagonist in this loop. Give it something the scene can support, such
as a test the player has performed or an object in hand. Use a scene the
player can actually revisit. Line indexes start at zero, and the last
matching variant takes precedence. Preserve line order where possible so
older saves can continue an open conversation.

## Locations and map placement

Regions have the usual route graph plus an optional map position:

```json
{
  "id": "forest_path",
  "displayName": "Forest Path",
  "description": "A game trail through the woods.",
  "mapPosition": { "x": 825, "y": 195 },
  "travelEdges": [
    {
      "toRegionId": "bandit_camp",
      "baseTimeCostSec": 600,
      "category": "Travel",
      "exertion": "Light",
      "persistence": ["loopLocalPhysicalOutcome", "persistentMastery"]
    }
  ],
  "generatorsAvailable": []
}
```

The map uses a logical `1200 × 700`-ish canvas. Positions do not need to form a grid; they are intentionally authored coordinates so geographic distance can make visual sense.

Unknown locations are still controlled by knowledge flags/events. A map coordinate does **not** reveal a location by itself.

### Conditional travel base time

A `TravelEdge` may declare one optional conditional replacement for its authored base time:

```json
{
  "toRegionId": "village_bellhollow",
  "baseTimeCostSec": 1500,
  "baseTimeOverride": {
    "conditions": [
      { "type": "journalTopic", "topicId": "poi_bellhollow_back_lanes" }
    ],
    "baseTimeCostSec": 900,
    "activeLabel": "Known shortcut in use"
  },
  "category": "Travel",
  "exertion": "Light",
  "persistence": ["loopLocalPhysicalOutcome", "persistentMastery"]
}
```

`baseTimeOverride.conditions` must be a non-empty normal `Condition[]`; all conditions must pass for the replacement base to be active. The override `baseTimeCostSec` must be finite and greater than zero, and `activeLabel` must be non-blank. Normal condition/reference validation applies in repository JSON and editable/imported content.

The normal `baseTimeCostSec` always remains the fallback. The engine resolves the conditional base **before** ordinary Travel Mastery, then applies the existing local-route plus broad-Travel Mastery exactly once. The label is presentation metadata shown only while the override is active. The override persists no state of its own: if its condition is retained Knowledge, the travel benefit is derived from that Knowledge on every loop rather than stored as a second shortcut flag.

## Exploration tracks

A region can declare an exploration track. The Explore action that works it is
**generated** from this block, not authored beside it, so `sweepBaseTimeSec`
has exactly one home and an explorable region cannot ship without its verb:

```json
{
  "id": "forest_path",
  "exploration": {
    "sweepBaseTimeSec": 1800,
    "label": "Walk the Forest Path",
    "description": "Bends, blinds and side-cuts.",
    "visibleIf": [{ "type": "flag", "flag": "wore_amulet_once", "equals": true }],
    "tierHints": [{ "atPercent": 0, "text": "You know the trail. Only the trail." }],
    "milestones": [
      {
        "percent": 25,
        "id": "poi_forest_path_blind",
        "title": "The Bracken Blind",
        "hint": "Thick enough to lie in all day.",
        "requires": "trapcraft nobody has shown you",
        "effects": [{ "type": "grantJournal", "topicId": "poi_forest_path_blind" }]
      }
    ]
  }
}
```

Rules worth knowing before you author one:

- **Survey progress is continuous and permanent.** The engine banks each
  legitimately lived second of a generated Explore action into
  `persistent.progress["explore_<regionId>"]` (0–100). Cancellation, death,
  saving mid-action and a new loop keep partial work. A complete sweep still
  increments this loop's sweep counter for time growth, but there is **no**
  arbitrary per-loop sweep quota. An unfinished survey reserves its original
  duration and work allotment in loop-local `surveyAttempts`: cancellation,
  travel, save/load and interruption resume the same sweep rather than creating
  another cheap allotment. A loop reset clears that physical reservation while
  retaining the survey knowledge already earned. Legacy active tasks snapshot a
  missing work allotment once, on their first lived interval.
  The project's final fraction and 100% milestone are awarded on
  action completion, after physical deadline resolution.
- **Milestone percentages ascend strictly.** Crossing one while exploring writes
  `persistent.progress["milestone_<id>"]`, applying its effects once.
  A pre-existing 100% survey is **not proof of any newly introduced discovery**:
  new milestones are not automatically backfilled from old percentage saves.
  Use `"backfillFromSurvey": true` *only* when a separately audited legacy
  milestone was unavoidably earned by the old survey. The default is false;
  advanced Skill-gated findings should instead have their own work project.
- **Milestone payloads use `Effect`**, the same union as events and dialogue
  choices — not `Grant`. A wrong `type` silently does nothing.
- **Point-of-interest journal topics use the `poi_` prefix.** Slice 11 technical
  proof gates name their required evidence topics explicitly. Do **not** use
  `journalTopicCountAtLeast` with the `evidence_` prefix as an ending/proof
  shortcut: unrelated evidence must never satisfy the Relief Anchor case by count.
- **Set `requires`** when the point of interest names a capability the player
  cannot have yet. The chip then reads as locked and says what is missing.
  Naming an action they cannot take instead is a promise the game will not keep.
- **Adding a track takes that region's deposits away from search.** Discovery is
  inferred from whether the deposit's region has an exploration block, so a
  region with a track must reveal each of its deposits' `discoveredFlag` from
  some milestone. A test in `tests/content.test.ts` enforces exactly that; the
  orchard, which has no track, keeps search-based discovery because nothing else
  there could ever make the discovery.

## Persistent research / work projects

Entry encounters may use `forceAction.autoStart: true` to begin the selected
available, affordable Method immediately. Omission preserves the existing
manual forced-action behavior. Use explicit interruption first if another task
can be active. A `stateRestored` event runs after physical deadline settlement
and before offline progress or player commands; it can reconcile legacy physical
access through ordinary loop flags, without inventing persistent competence.

`MethodDanger.knownIf` is an optional non-empty condition list for a remembered,
specific danger; `knownWarning` is safe authored copy. It changes disclosure,
never damage. A region's `arrivalEncounter: { actionId, safeIf? }` links Routes
to exactly one action in that destination. Its optional non-empty `safeIf` must
match the authored safe-arrival bypass. The engine projects only the first usable
Method's learned warning; Routes does not scan interior fights or run events.

Any repeatable authored action can own a `persistentWork` block. It shares the
same simulation-clock primitive as generated region surveys, without sharing
their progress. Shipped Skill-gated investigations and magical foundations use
this primitive, including in regions that were already 100% surveyed.

```json
{
  "id": "act_research_forest_spoor",
  "displayName": "Study old spoor",
  "regionId": "forest_path",
  "category": "Study",
  "exertion": "Light",
  "persistence": ["persistentProgress", "persistentCompletion"],
  "repeatable": true,
  "visibleIf": [
    { "type": "skillAtLeast", "skillId": "swordsmanship", "competence": 10 }
  ],
  "persistentWork": {
    "key": "work_forest_spoor",
    "goal": 100,
    "unitsPerAction": 20,
    "completionEffects": [
      { "type": "grantJournal", "topicId": "poi_forest_path_blind" }
    ]
  },
  "methods": [{
    "id": "m_research_forest_spoor",
    "label": "Investigate",
    "primaryStat": "muscleMemory:exploration",
    "animationCategory": "explore",
    "baseTimeCostSec": 1200
  }]
}
```

The example illustrates the schema. Shipped Tracking research now uses
`work_first_animal_trail`, independently of the Hollow survey. Beginner Tracking
and Mycology drills require discovered places, never the competence they teach.
Instruction raises a Skill ceiling without awarding competence; Field Dressing
is a retained technique flag, not a broad Skill or physical specimen.

Sema's commission uses ordinary loop resources with `startAmount: 0` and no
Survival policy. Identification projects grant Knowledge only. Gathering/hunting
create specimens, extraction consumes the carcass through Method costs, and
delivery consumes the exact inkcap plus intact tusks. Never substitute remembered
request/location flags for inventory or make quest items routine supplies.

Cabinet primer projects use `work_magic_foundation_<school>` and completion
flags `magic_<school>_foundation_known`. They represent tier-zero comprehension,
not new Aptitude tiers. Require current `sema_archive_key` and loop-local
`magic_cabinet_open` for every session; retained `magic_cabinet_seen` controls
source/title discovery. Book formulas require their own foundation, while
existing public first teachers remain accessible. Never revoke old legitimate
formulas or Aptitude when adding a new source prerequisite.

`SchoolDef.nameKnownIf` optionally declares a non-empty condition list for name
discovery separately from practical `unlockCondition`. Omission keeps the legacy
practical-unlock discovery behavior. The engine projects this distinction;
name-only Schools cards show no practical description, tiers, XP or study control.

Each tier’s `knowledgeFlag` admits practice toward that tier. Earning the last
known tier ends an active exercise; XP from that exercise or later applied uses
cannot spill into the next tier until its formula is learned. Life also
requires `trail_dressing_recipe_known`, earned by preparing Maren’s first
dressing. Her referral reveals the school’s name. The witch’s witnessed trial
teaches the first practical formula. Previously recorded formulas and Aptitude
remain in the save while the commission is unfinished.

- Keys must be unique across all authored and generated actions. Research uses
  `work_<stable_id>`; only generated surveys use `explore_<regionId>`.
  Never reuse a survey key for a gated advanced discovery.
- `goal` and `unitsPerAction` are finite, positive work units. One completed
  action earns up to `unitsPerAction` and a shorter final attempt automatically
  handles the remainder. The ledger banks proportional lived effort during each
  attempt. This is persistent **knowledge/research**, not physical resources,
  Skills, magic Aptitude or repeated Mastery.
- `completionEffects` fire only after the final successful action finishes.
  Do not put project rewards in method grants or `onceSolvedFlag`; both are
  rejected for work projects. Death/expiry at the exact completion boundary
  defeats those rewards. The project itself can survive that final attempt
  just short of the goal, allowing a later legitimate completion.
- `visibleIf` controls access using ordinary, independently earned conditions;
  it does not mint competence. After reaching the goal, the action is blocked
  and the completed research is retained. Do not couple a new discovery to
  `explorationAtLeast` on an existing survey: old 100% saves would qualify.
- World task buttons fill purple for retained projects and one-time learning.
  A project shows the percentage banked across loops. A one-time lesson shows
  the time left to earn its outcome. A repeatable skill drill labels retained
  practice and stays available. Physical tasks fill yellow for this attempt.
  Completed projects move to **Journal → Quests → Completed tasks**. For a
  one-time lesson without a work ledger, declare its source-specific proof in
  `src/content/rememberedTasks.ts`. If several activities teach the same fact,
  record the completed action itself. Leave repeatable physical work available.
  The authoring validator and Content Studio validator check work configuration.

`explorationAtLeast { regionId, percent }` is a tick trigger, so an authored
event can react to the state of the world rather than to the sweep that caused
it — including in a much later loop. That cuts both ways: the world stays
surveyed while `firedEvents` resets every loop, so even a non-repeatable event
on this trigger fires again at the first tick of every later loop. Latch it on a
flag it sets itself, the way `evt_hollow_fully_surveyed` does. Do not latch it on
the region's `explored_<regionId>` flag — that one is set long before 100%, and
the event would then never fire at all.

## Actions and mastery

The canonical Gameplay-owned category, exertion and persistence mappings — including legacy compatibility defaults and method overrides — live in [`docs/gameplay/gameplay-tables.md`](docs/gameplay/gameplay-tables.md). Repository-owned shipped actions must implement that table explicitly; do not infer these semantics from IDs, labels, stats, animations, story context or `actionKind`.

Every repository-authored action declares three independent semantic fields:

- `category`: one of `Explore`, `Search`, `Gather`, `Hunt`, `Combat`, `Craft`, `Study`, `Train`, `Social`, `Stealth`, `Travel`, `Rest`, `Consume`, `Treat`, or `Utility`;
- `exertion`: one of `None`, `Light`, `Moderate`, `Heavy`, or `Extreme`;
- `persistence`: an array containing any combination of `loopLocalPhysicalOutcome`, `persistentProgress`, `persistentCompletion`, and `persistentMastery`. An explicit empty array is valid.

Category and persistence remain descriptive metadata: they do not spend resources, grant progress, reset physical state or award Mastery. **Exertion is behavior-bearing from Slice 9 onward**: the resolved `None | Light | Moderate | Heavy | Extreme` value selects the authoritative Hydration/Satiety drain multipliers for actual lived execution time. Existing conditions, grants/effects, timing and Mastery settings remain authoritative for everything else. A faster mastered/Skilled action naturally consumes fewer needs only because it takes fewer lived seconds; do not add a second generic metabolism discount.

`ActionMethod`s inherit all three dimensions from their parent action. A method may explicitly override `category` and/or `exertion` when the canonical Gameplay table says the approach genuinely changes them. Methods do not override `persistence`; no shipped method does so. Do not add an override just because a method has a different animation, stat or label.

Older imported/browser-override content may omit semantic fields. Resolution then uses the compatibility defaults `Utility`, `None`, and `[]`. Those defaults are for compatibility only: repository-owned JSON, generated Explore actions, load-time constructed actions, system study definitions and travel edges are validated/covered as explicit shipped content.

Continuous school study and route traversal are not `ActionDef`s. School definitions carry `studySemantics` (`Study` / `None` / persistent progress), while each `TravelEdge` carries `Travel` / `Light` / loop-local physical outcome + persistent Mastery. Generator interactions remain generator behavior and should not be turned into fake actions to reuse the taxonomy.

Every action has an exact-task familiarity. Related actions can additionally share a broad mastery family:

```json
{
  "id": "act_pick_berries",
  "displayName": "Pick berries",
  "regionId": "forest_path",
  "category": "Gather",
  "exertion": "Light",
  "persistence": ["loopLocalPhysicalOutcome", "persistentMastery"],
  "actionKind": "gather",
  "masteryGroup": "gathering",
  "taskRepGain": 1,
  "groupRepGain": 0.18,
  "methods": [
    {
      "id": "m_pick_berries",
      "label": "Pick",
      "primaryStat": "muscleMemory:foraging",
      "animationCategory": "gather",
      "baseTimeCostSec": 240,
      "grants": [
        { "type": "resource", "resourceId": "food", "amount": 4 }
      ]
    }
  ]
}
```

The exact task learns quickly and has a literal finite familiarity endpoint. The broad family learns much more slowly and remains independently open-ended under its existing diminishing-return curve. This means:

- picking the same herbs repeatedly can become very fast and eventually **fully familiar**;
- once fully familiar, repeating that exact task grants zero further exact familiarity but remains physically repeatable;
- that repetition may still improve the applicable broad family under its normal rules;
- broad experience also makes the character somewhat better at gathering berries, food, wood, etc.;
- it does **not** make a brand-new gathering task instantly as fast as the practiced herb task.

Exact task ledgers use `rep_task_*`. Local route familiarity uses the existing `rep_travel_<originRegionId>` ledger. Both use `balance.mastery.task.hardCapReps`; broad ledgers such as `rep_group_*`, `rep_foraging`, `rep_woodcraft` and `rep_swordplay` do not inherit that cap merely because they also use repetition curves.

For exact task/local-route mechanics, the effective familiarity is derived as `min(max(0, rawReps), hardCapReps)`. Historical saves are not rewritten when their raw exact ledgers exceed the endpoint: the raw value remains loadable/serializable, execution benefit resolves at the endpoint, and further exact awards are zero. Awards that cross the endpoint are clamped to the remaining capacity, including fractional crossings; excess is never banked in `loop.repsThisLoop`.

Authored `muscleMemoryReps` grants remain legal. When their `repId` targets `rep_task_*` or `rep_travel_*`, the engine applies the same exact-award clamp. Non-exact authored repetition grants retain their previous behavior. Completion is derived from the authoritative exact-familiarity helper; authors should not add a persisted `fullyFamiliar` flag or couple completion to Discovery, Knowledge, Method visibility, story flags or route visibility.

The final action speed is approximately:

`task familiarity × group familiarity`, capped by `balance.mastery.totalMaxSpeed`.

Both curves use smooth diminishing returns:

`1 + (maxSpeed - 1) × (1 - e^(-reps / softCapReps))`

You normally do not need to calculate this manually. **Admin → Content Studio → Diminishing-return simulator** shows the result interactively.

### Global mastery configuration

`balance.json` contains:

```json
"mastery": {
  "task": { "maxSpeed": 4, "softCapReps": 8, "hardCapReps": 12 },
  "group": { "maxSpeed": 2, "softCapReps": 30 },
  "totalMaxSpeed": 6,
  "defaultTaskRepGain": 1,
  "defaultGroupRepGain": 0.2,
  "groups": {
    "gathering": {
      "displayName": "Gathering",
      "maxSpeed": 2,
      "softCapReps": 35,
      "repGain": 0.18
    }
  }
}
```

`mastery.task.hardCapReps` is required and must be a finite number greater than zero. Both `content-schema/validate.mjs` (repository JSON) and `validateEditableContent()` (Content Studio/import/browser-resolved content) enforce the same rule. The current value `12` is tuning; the existence and semantics of the finite exact endpoint are the contract. Broad group curves and group overrides do not require `hardCapReps`. Admin → Content Studio → Diminishing-return simulator clamps exact task input to this endpoint while leaving broad-group simulation unchanged.

Actions can override their gains, and an individual method can override the action:

```json
"mastery": {
  "taskId": "careful_herb_harvest",
  "groupId": "gathering",
  "taskRepGain": 1.2,
  "groupRepGain": 0.12
}
```

## Dangerous continuous practice and Health

Some Methods teach while they are still running. Continuous practice and physical danger are separate explicit authoring concerns:

```json
"practice": {
  "repId": "rep_swordplay",
  "repsPerLoopSec": 0.0016666666666666668
},
"danger": {
  "healthDamagePerHour": 95,
  "disclosure": "known",
  "deathHeadline": "The Hollow sentry kills you. You remember every exchange that came before the end."
}
```

`healthDamagePerHour` must be finite and strictly positive. `disclosure` is exactly `"known"` or `"onFirstLoss"`. Omit `danger` for a physically safe Method; do not infer danger from Method IDs, labels, categories, animation names or enemies.

- `known` allows truthful pre-commit **Health risk** disclosure only when that Method is legitimately rendered.
- `onFirstLoss` reveals nothing before execution and discloses Health only after real Health is lost.
- danger is applied from actual lived execution time only: `rate × livedSeconds / 3600`;
- Slice 8 has no separate defence multiplier. Existing Skill/Mastery/equipment/magic can reduce total damage only by reducing execution time through their already-authorized timing rules;
- any Method with positive Health danger is offline-ineligible in Slice 8;
- Health reaching zero truncates the attempt before completion grants/events. Legitimate continuous practice already earned from the lived interval remains; death itself grants no XP/Mastery/reward.

The old `practice.failure` hidden survival timer is obsolete and is rejected by both validation paths. `framework.json` still exposes `practiceRatesPerSecond` for centralized tuning of continuous-practice rates.

### Health recovery and conditions

Recovery is authored through the generic completion grant:

```json
{ "type": "restoreHealth", "amount": 20 }
```

The amount must be finite and strictly positive. It restores current-loop Health only, clamps at 100, never revives a dead/ended body and creates no permanent progression. Because it is a Method grant, cancellation before completion grants **zero** recovery.

Use the generic read-only condition:

```json
{ "type": "healthBelow", "value": 100 }
```

The threshold must be finite and within `0..100`; semantics are strict `currentHealth < value`. The shipped Slice-8 `Rest and tend yourself` action uses `healthBelow(100)`, takes 1,800 in-loop seconds, restores +20 Health on completion and authors zero Mastery gain so repeating Rest does not become faster.

Health and its disclosure latch are loop-local physical/presentation state. Same-loop save/load preserves wounds and disclosure. A newly created loop starts at 100 Health with disclosure false. Do not author permanent max-Health, wound, scar, resistance or “Health known” progression.

## Hydration, Satiety and Survival supplies

Slice 9 adds two more loop-local physical values, each normalized to `0..100`:

- Hydration starts at 100 and drains at a base 3 points/lived hour.
- Satiety starts at 100 and drains at a base 2 points/lived hour.
- resolved exertion multiplies those base rates through the exact table in `balance.survival.exertionMultipliers`;
- zero Hydration adds 12 Health damage/hour and zero Satiety adds 4 Health damage/hour during lived time;
- those components add to each other and to authored Method danger through the canonical Health/death path;
- no nonzero low-need band applies a hidden speed, Skill, Mastery or combat penalty.

The Slice-9 Survival constants are an integrated balance contract and both validation lanes reject accidental drift. Do not tune one JSON value in isolation.

Resources opt into Survival behavior through generic metadata:

```json
{
  "id": "water_portion",
  "displayName": "Water",
  "icon": "💧",
  "startAmount": 0,
  "showFromStart": false,
  "survival": {
    "need": "hydration",
    "restoreAmount": 40,
    "usePolicy": "routine",
    "routinePriority": 100
  }
}
```

Rules:

- `need` is exactly `hydration` or `satiety`;
- `restoreAmount` is finite and positive;
- `usePolicy: "routine"` requires a finite `routinePriority`; lower numbers win, equal priorities break by resource ID ascending;
- `usePolicy: "protected"` must omit `routinePriority` and is never selected by automatic use;
- resources without `survival` metadata are never treated as food/water by inference;
- one whole unit is required for routine or manual use; imported fractions are preserved but never rounded up;
- manual use is zero-time, one unit per command, and is rejected when the target need is already 100.

Shipped routine thresholds are Hydration `<=40` and Satiety `<=35`. Reconciliation occurs at exact threshold crossings and at legitimate engine boundaries such as supply acquisition, save adoption and activity start. If a small restore leaves the need at/below its threshold, reconciliation may consume more than one item in deterministic priority order.

Use the generic strict condition when an action/method requires physical need headroom:

```json
{ "type": "needAbove", "need": "hydration", "value": 0 }
```

Semantics are `currentNeed > value`. Slice 9's Rest Method requires both Hydration and Satiety above zero. Keep the condition generic; do not add action-ID checks to engine code.

The minimum shipped supply loops are:

- Hollow Cold Spring: persistent `poi_hollow_spring` Knowledge reveals a 300-second Light Gather action that grants two `water_portion`;
- Bellhollow provisions: a 300-second None-exertion Social action costs 4 current-loop gold and grants two `food_ration`.

Physical supplies reset with the body. Source/route Knowledge continues through the existing Journal/map systems. Do not create permanent ration stock, permanent metabolism, permanent need maxima or Survival XP/Mastery.

## Events and knowledge

Story events are data:

```json
{
  "id": "evt_found_map",
  "displayName": "Found the ranger's map",
  "trigger": { "type": "actionPerformed", "actionId": "act_search_cabin" },
  "conditions": [],
  "effects": [
    { "type": "setFlag", "flag": "map_known_north_road", "value": true },
    { "type": "grantJournal", "topicId": "topic_north_road" },
    { "type": "showDialogue", "dialogueId": "dlg_found_map" }
  ]
}
```

Knowledge and skill are intentionally separate. Repeating an action can make execution faster, but it cannot invent a location, spell, construction plan or story fact the character never learned.

Event `priority`, when authored, must be a finite number. Events sharing one trigger instant resolve by descending priority and then stable event ID. Slice 11's corrected-catastrophe causal chain is deliberately locked to `evt_catastrophe_corrected_observed = 300`, `evt_vane_acceleration_proven = 200`, and `evt_act1_complete = 100`; changing that order can suppress Act-1 completion because later conditions depend on Knowledge granted earlier in the same expiry evaluation.

The rescue safety rule applies to every authored `Effect[]` surface, including story events, dialogue choices and exploration milestones: a list that transitions `terminal_coupling` to `prevented` must not also set legacy `campaignComplete` or `endLoop`.

### Physical loop state and catastrophe profiles

Slice 11 adds generic authored physical state without creating a second engine clock. A
`loopStateMachine` owns current-loop state, and may map each state to one authored
`catastropheProfile`:

```json
{
  "id": "terminal_coupling",
  "initialState": "unresolved",
  "states": ["unresolved", "prevented", "coupled"],
  "transitions": [
    { "from": "unresolved", "to": "prevented" },
    { "from": "unresolved", "to": "coupled" }
  ],
  "catastropheProfileByState": {
    "unresolved": "catastrophe_uncorrected",
    "prevented": "catastrophe_corrected",
    "coupled": "catastrophe_uncorrected"
  }
}
```

Profiles are **absolute seconds from loop start**, never durations added to the current
clock. For Act 1 the validated physical truths are `catastrophe_uncorrected = 172800`
and `catastrophe_corrected = 432000`. The initial uncorrected profile must remain
aligned with `balance.doomClockTotalSec`. Only one active state machine may control the
catastrophe profile.

The canonical Act-1 physical wiring is validation-locked, not merely conventional.
`terminal_coupling` starts at `unresolved`; only `unresolved -> prevented` and
`unresolved -> coupled` are allowed; `unresolved` and `coupled` map to
`catastrophe_uncorrected`, while `prevented` maps to `catastrophe_corrected`.
The corrected-observed, Vane-acceleration, and Act-1-complete events must all remain
`catastropheDeadlineReached` hooks for `catastrophe_corrected`.

Use `transitionLoopState` for authored transitions. Same-state transitions are
idempotent; undeclared edges fail closed. A loop-state-machine ID is reserved physical
state: do not write that key with ordinary `setLoopFlag` effects or Method grants.
Validation rejects those writes, and runtime application fails closed. A successful
rescue transition must not also `endLoop` or set the legacy `campaignComplete` flag.

### Strict physical boundaries

Use `inLoopBoundary` when an event belongs to one exact physical instant rather than a
threshold that may fire late:

```json
{
  "id": "evt_terminal_coupling_deadline",
  "trigger": { "type": "inLoopBoundary", "sec": 129600 },
  "effects": [
    { "type": "transitionLoopState", "machineId": "terminal_coupling", "to": "coupled" },
    { "type": "interruptActiveTask", "actionId": "act_confront_wizard" }
  ]
}
```

Strict boundaries are scheduler boundaries: the engine partitions live and safe-offline
progression at them, resolves catastrophe/boundary effects before an exact-tie task
completion, and records the instant as resolved even when its conditions do not fire.
A boundary at `sec: 0` is settled synchronously during fresh-loop startup before normal
`loopStart` events or player actions can run. Do not replace a strict boundary with
`inLoopTimeAtLeast`.

`interruptActiveTask` is generic. `actionId` and `methodIds` are optional selectors;
when supplied they must reference real authored actions/Methods and therefore match only
action tasks. With both omitted it matches any active task (action, travel or study). A
matching interruption clears the task synchronously, never refunds paid costs, never
awards completion grants, and may include optional authored `logText`. Lived-time
Skill/Mastery already earned remains governed by the normal progression rules.

For local encounter pressure that begins partway through a loop, use a scheduled boundary
instead of inventing a second timer or misusing the catastrophe clock. A normal event can
arm an exact loop-local boundary relative to the current physical clock:

```json
{ "type": "scheduleBoundary", "boundaryId": "hollow_sentry_first_search", "delaySec": 1500 }
```

The first amulet binding uses `{ "type": "beginLoopClock" }` to establish
the timed loop after the opening acts. It starts both elapsed clocks at
zero, reopens the strict boundary ledger, and keeps pending relative
appointments at their remaining delays. Absolute Act I appointments are
conditional on a bound character. The orchard uses its own opening timings.
Put the effect before binding schedules new boundaries. The opening
actions and discoveries still belong to the same character and save.


Target it with `{ "type": "scheduledBoundary", "boundaryId": "hollow_sentry_first_search" }`.
Scheduled boundaries are serialized as loop-local physical state, partition live progression
exactly like strict absolute boundaries, and are cleared at their due instant even when the
target event conditions no-op. Offline fast-forward stops at an armed scheduled boundary
before completion grants or later resource production can cross it. Do not add a
`deadlineKnowledge` entry unless the player has legitimately learned exact timing.

`forceAction` is the generic follow-up for an authored interruption that leaves the player
inside an existing encounter/action rather than free to resume unrelated work. It restricts
normal action/travel/study starts to the referenced action until that action completes. Once
the referenced action is underway, it cannot be cancelled back into ordinary free action.
If no currently discovered, requirement-satisfying and affordable Method can start, an optional
`unavailableEndLoop` outcome may resolve the physical consequence. The engine never names
the encounter: content owns the target action and authored death text.

`actionStarted` is available when content needs to mark that a player has proactively entered
an encounter before a later scheduled boundary. Starting is distinct from completing; it does
not award completion effects.

`actionCancelled` fires only after a normal cancellable action has actually been abandoned.
It does not fire for a rejected cancellation of a committed or content-forced action. Use it
when authored physical pressure must resume after the player disengages; costs remain spent
and only progression earned through lived time survives.

`travelStarted` is the equivalent authored start hook for movement. It names an origin region,
fires only after a legitimate route has established its travel task, and therefore composes with
`interruptActiveTask` when local physical pressure controls the exits. The engine does not know
why travel is intercepted; content decides whether to interrupt, log, force an encounter or allow
the journey to continue. Use this instead of special-casing a location or encounter inside
`travelTo()`.

`catastropheDeadlineReached` is the authored observation hook at the active profile's
expiry. Its effects may record Knowledge/narrative/progression, but must not change the
active profile, rescue physical state, start or interrupt a task, or end the loop itself.
Runtime enforces this independently of authoring validation: catastrophe hooks execute
under an observation-only effect policy, and that policy is carried by the effect context
through direct nested events and engine-service cascades such as aptitude level-up checks.
Effects outside the observation-safe allowlist are ignored, so malformed hooks cannot
replace or mutate the authoritative physical expiry. If observation content throws, the
engine records the error and still ends the loop at the authoritative deadline.

### Deadline Knowledge: engine truth versus player projection

Never display a raw physical deadline directly from `doomClock`, a boundary event, or a
profile. Author a `deadlineKnowledge` definition and let the centralized projection
resolve what the player may know:

```json
{
  "id": "deadline_terminal_coupling",
  "target": { "type": "boundaryEvent", "eventId": "evt_terminal_coupling_deadline" },
  "appliesWhen": [
    { "type": "loopState", "machineId": "terminal_coupling", "state": "unresolved" }
  ],
  "stages": [
    {
      "id": "approximate",
      "rank": 10,
      "precision": "approximate",
      "conditions": [{ "type": "journalTopic", "topicId": "evidence_living_anchor" }],
      "text": "Terminal lock comes in the later phase of the second day."
    },
    {
      "id": "exact",
      "rank": 20,
      "precision": "exact",
      "conditions": [{ "type": "flag", "flag": "deadline_terminal_exact_known", "equals": true }]
    }
  ]
}
```

Stage IDs and ranks must both be unique. Approximate wording is authored prose: never
derive it by rounding a hidden exact target. Exact stages must not author `text`: their
target is always derived from the referenced engine boundary/profile. Use optional
`exactPrefix` only for non-numeric phrasing before that engine-derived target, for
example `"complete before"`. When present, `exactPrefix` must be a string.
`historicalWhenInactive` is an optional boolean that may retain learned timing as
historical Knowledge while another profile/state is active. Exact seconds become
available to UI only when an exact stage is legitimately satisfied. Method
`completionDeadlineKnowledgeId` opts a Method into the generic strict completion
feasibility message; it does not itself reveal the target.

Summary, loop history and activity timestamps also use the same projection boundary.
Authors should assume that a timestamp equal to a hidden deadline will be masked until
exact Knowledge permits it.

### Evidence kinds

Journal topics may add `evidenceKind` for player-facing epistemic labels:

- `theory` — a model, claim or interpretation not established as fact;
- `observed` — directly retained observation/documentary evidence;
- `contradiction` — evidence that falsifies or conflicts with a model.

These labels are presentation/meaning metadata, not a proof-count mechanic. Technical
proof actions should require the actual topic IDs they depend on.

## The activity transcript

The World screen contains **Story & Activity Log**, newest first. It records:

- actions started/completed;
- travel;
- fired story events;
- dialogue lines;
- player choices;
- full lore text;
- full journal text;
- notable/system story messages.

The log is meant to be readable history, not merely a debug console. If a dialogue or lore popup was missed, the important text should still be recoverable there.


## Mundane Skills and Method relationships

Define Skills in content packs. Act I uses `swordsmanship`, `sneaking`, `tracking`, `mycology`, `hunting`, `herbology`, `alchemy` and `magic_sense`. Field Dressing remains retained technique Knowledge.

```json
{
  "id": "swordsmanship",
  "name": "Swordsmanship",
  "description": "Broad transferable mundane competence in fighting effectively with swords."
}
```

Skill IDs are stable references. They must be unique across loaded packs and use a non-empty ID, non-blank name and description. Skill competence, the current ceiling and the persistent known marker are engine-owned state; content must not duplicate those facts as story flags or Mastery counters. Skills remain distinct from exact/broad **Mastery** and magical **Aptitude**.

The Learning screen shows the current rank band. Beginner starts at zero competence. Reaching the self-taught ceiling can require instruction partway through that bar. Intermediate normally starts at 50, Expert at 70, Master at 85 and Grandmaster at 100. Act I teachers open the rest of the first bar only.

Use a timed `skillRelationship` for field execution. Tracking also speeds Explore activities and Magic Sense speeds Study activities and Schools exercises. A method that uses the same Skill in both roles gets each factor once. Existing overrides may still contain `doubleSpeedEvery`. That legacy interval no longer controls speed.

A `Train` method with `skillRelationship.practice` keeps its authored drill time regardless of task or family familiarity. Use an adaptive challenge for deliberate practice. Reserve fixed challenges for field problems that can run out of things to teach. A teacher's demonstration must be reachable at the self-taught ceiling, even after a partial or cancelled drill.

Use `skillRankAtLeast` to require a recognized Skill at an earned rank with sufficient instruction. A new `raiseSkillCeilingAtLeast` value must fit the active `skillLearning.instructionCap`. A Skill earns Intermediate by filling its first rank band. The default endpoint is 50 and a tuning may set a lower `intermediateThreshold`, such as Mycology's 40. An advanced teacher must open the next full band before the player can practise toward it. Technique lessons in `src/content/skillTechniques.ts` require Intermediate plus any local evidence. A Skill's `intermediateTechnique` points to its persistent flag and lesson action. An optional list of method IDs lets the learned technique multiply their speed after the normal progression cap. Keep the encounter's regular requirements on any technique-specific method.

For a pursuit that ends once the follower is noticed, an untimed Skill relationship can set `pursuitSecPerCompetence`. This extends the encounter's lived duration from its starting competence. Use the normal `skillRelationship.practice` to credit that time. A loop-local attempt flag can keep walking away from reopening the same pursuit that day.

A Skill can link an `intermediateCourseActionId` to a training action with `persistentWork`. Use credited training seconds for its goal and per-action work allotment. The method’s authored duration controls lived time. Serah’s four-hour shift credits eight hours of course work. The course fills the instructed part of Beginner → Intermediate. Ordinary practice cannot bypass that part of the bar. Use loop flags for attendance and persistent work for time actually practiced. The final technique can be a work completion effect. Training planned for more than two hours uses a foreground playback ramp, while authored duration and offline progression stay in ordinary loop time.

Act-1 redesign Slice 2a adds `act_practice_quiet_footwork` in Bellhollow after
Serah's existing quiet-footwork capability is learned. The 600-second
Train/Moderate drill uses `sneaking`, time performance, quality `1` and
`adaptive_self_practice`. Its per-Skill tuning is ceiling `30`, rate `5` per
effective hour and snap `0.05`. Exact/broad Mastery gains are explicitly zero;
the instruction primary stat supplies no legacy repetition ledger.
The original 900-second lesson is unchanged and grants no Skill competence or
recognition. Older `skill_shadowstep_known` saves gain access to practice only;
they receive no inferred historical Sneaking. Recognition still requires a
resolved positive practice episode. The subsequent implemented curricula and field
applications are recorded in `docs/gameplay/act1-redesign.md`: raw place discovery
permits beginner practice; Skill 5 permits separate investigation or a suitable
lesson; learned technique permits physical extraction. Never infer competence
from surveys, historical Mastery, a lesson flag or a death.

Content can use the generic read-only Skill conditions:

```json
{ "type": "skillAtLeast", "skillId": "swordsmanship", "competence": 1.5 }
{ "type": "skillKnown", "skillId": "swordsmanship" }
{ "type": "skillCeilingBelow", "skillId": "swordsmanship", "value": 50 }
{ "type": "skillAtCurrentCeiling", "skillId": "swordsmanship" }
```

`skillAtLeast.competence` must be finite and strictly greater than zero. `skillCeilingBelow.value` must be finite, strictly greater than zero, and no greater than `skillLearning.competenceMax`. Every `skillId` must reference a defined Skill. `skillAtCurrentCeiling` resolves competence and the current ceiling through the authoritative Skill helpers; do not duplicate the ceiling as a story flag or inspect its persistence key in authored content.

Slice 6 also adds one generic monotonic effect:

```json
{ "type": "raiseSkillCeilingAtLeast", "skillId": "swordsmanship", "value": 50 }
```

The effect resolves the current ceiling, keeps the higher of current/target, and writes it through the Skill ceiling helper. It never grants competence, XP, Mastery, recognition, or historical capped practice. Unknown Skills and invalid/non-finite/out-of-range targets fail validation and runtime application fails closed. Use a normal persistent story flag only for source knowledge that is genuinely a remembered fact; the raised ceiling itself is the mechanical proof that instruction was completed.

The first implementation is intentionally narrow: Serah Rook's Bellhollow chain uses `serah_swordsmanship_source_known` as retained source knowledge, `serah_swordsmanship_demo_complete` as loop-local demonstration state, and `raiseSkillCeilingAtLeast(swordsmanship, 50)` for the lesson. The demonstration and lesson have no `skillRelationship`; the lesson explicitly authors zero exact/broad Mastery gain. Do not generalize this into a trainer catalogue, curriculum tree, purchase flag, or combat Method.

Act I teachers open Intermediate practice. Each lesson can use a different
occasion in the teacher's day.

| Skill | Teacher and occasion |
| --- | --- |
| Swordsmanship | Guard Serah lends a wooden sword in Bellhollow’s market yard. The drill teaches beginners through practice. Once the pupil reaches the self-taught limit, Serah watches a demonstration and teaches measure and recovery. |
| Sneaking | After the pupil has practiced her quiet step, Serah listens to them cross a loose board. |
| Tracking and Hunting | Toren explains how to read spoor. A trail the pupil actually followed gives him a starting point for his Hunting lesson. |
| Mycology | Maren shares her recollection of the bank mushrooms. The player learns specimen effects firsthand. |
| Herbology and Alchemy | Making the trail dressing qualifies the pupil to compare damaged leaves with Maren and test which folds hold. These observations apply both in the field and at the bench. |
| Magic Sense | The forest witch opens Intermediate practice during the basin demonstration, after the pupil earns her trust. Repeated fatal recoil can teach Beginner Magic Sense independently. |

### Authoring Method discovery and availability

A Method can now separate **whether the protagonist knows the approach exists** from **whether they can execute it**.

Use optional `ActionMethod.discoveredIf` for discovery truth:

```json
{
  "id": "method_slip_past",
  "label": "Slip past him",
  "discoveredIf": [
    { "type": "journalTopic", "topicId": "poi_hollow_west_watch" }
  ],
  "requirements": [
    { "type": "flag", "flag": "skill_shadowstep_known", "equals": true }
  ],
  "lockedHint": "a way of moving you have not been taught"
}
```

Semantics:

- omit `discoveredIf` to preserve the legacy behavior: the Method is known whenever its parent action is visible;
- an explicit `discoveredIf` must be a non-empty normal condition array;
- when `discoveredIf` is false, the Method is absent from normal UI, locked UI, accessibility output and execution;
- after discovery, `requirements` control availability;
- a method requirement can carry an optional `unmetHint` sentence. When several
  requirements fail, the first failed requirement with a hint supplies the
  explanation after any disclosed Survival need. Put the physical cause first
  when fetching supplies cannot help. For fieldwork, the same appointment
  supplies the local scene, opening or interruption, and the routine recorded on
  observation. Journal `waiting` means the player can return in the current loop.
  Reserve `nextLoop` for a window that will stay closed. In-loop boundary event
  IDs are recorded in saves, so give a moved boundary a new ID.
- `lockedHint` is safe player-facing wording for a **discovered** but unavailable Method; it never grants permission to reveal an undiscovered Method;
- discovery is evaluated from ordinary retained state such as Journal Knowledge. Do not add Method-known flags, a Method inventory, Method XP or a Method persistence ledger;
- direct execution still checks discovery and requirements in the engine. UI filtering is not a security or gameplay boundary;
- conditions in `discoveredIf` use the same generic condition vocabulary and reference validation as other authored conditions. Persistent `flag` references must be declared in `flagsDefined`;
- Method IDs must be unique within one parent action.

For the Slice-7 west sentry, exact Journal Knowledge `poi_hollow_west_watch` is the discovery truth. The broader `topic_bandit_movements` topic is not an alternate discovery path. Quiet footwork is represented internally by the existing persistent capability flag `skill_shadowstep_known`; the player-facing fiction must not expose that identifier or invent a formal Shadowstep Skill.

Serah Rook's separate Bellhollow quiet-footwork lesson is a 900-second Train / Moderate action. Its method has zero exact and broad Mastery gain, no `skillRelationship`, no resource cost, and grants only `skill_shadowstep_known=true`. It does not teach the west-sentry observation or alter Swordsmanship. Keep it separate from the Slice-6 **measure and recovery** lesson.

### Authoring Skill relevance on a Method

Skill relevance is explicit on `ActionMethod.skillRelationship`; it is never inferred from action category, IDs, labels, animation, equipment, or sword-looking prose.

```json
{
  "id": "m_drill",
  "skillRelationship": {
    "skillId": "swordsmanship",
    "performance": "time",
    "practice": {
      "quality": 1.0,
      "challengeProfileId": "adaptive_self_practice"
    }
  }
}
```

Semantics:

- no `skillRelationship` → the Method has no Skill relevance;
- `performance: "time"` → that Skill may improve this Method's execution time;
- `performance: "none"` → the relationship exists but contributes no time multiplier;
- no `practice` → Skill may help performance but the Method does not teach it;
- `practice` → qualifying **lived execution time** can teach the Skill; `quality` must be positive and finite, and `challengeProfileId` must reference an authored profile;
- the Method itself does not gain XP/progression.

Current production Swordsmanship practice sources are deliberately narrow:

- `act_train_swordplay / m_drill`: quality `1.00`, `adaptive_self_practice`;
- `act_fight_bandit_sentry / method_sword`: quality `0.75`, `fixed_west_sentry`.

Sentry evocation, slip-past, sword acquisition, wizard force/disruption, and unrelated Combat Methods are non-sources unless they receive explicit metadata in a separately approved change. Do **not** add fallback relevance based on `Combat`, `primaryStat`, Method ID, equipment ownership, or animation.

### Skill learning balance and challenge profiles

`src/content/balance.json` owns per-Skill learning tuning plus shared performance constants and named challenge profiles. Every authored Skill must have exactly one `skillLearning.skills.<skillId>` entry, and every tuning key must reference a real Skill. Slice-5 Swordsmanship is authored as:

```json
"skills": {
  "swordsmanship": {
    "selfTaughtCeiling": 25,
    "baseRatePerEffectiveHour": 3.5,
    "plateauSnap": 0.05
  }
}
```

`selfTaughtCeiling` must be finite, greater than zero and no greater than the configured competence maximum (`100` in Slice 5). `baseRatePerEffectiveHour` must be finite and positive. `plateauSnap` must be finite, non-negative and no greater than the competence maximum. The Skill factor grows from 1× to 2× with the fraction of the Beginner band completed. The default rate of 0.02 per point is normalized to a 50-point band, including shorter curricula. Only ordinary task and family Mastery share the 8× cap.

At Intermediate, field execution starts a fresh familiarity factor at 1×, rising to 2× over `mastery.task.hardCapReps` equivalent uses (currently 12). It retains fractional work across loops in `skill:<id>:intermediateReps`. Earlier uses and time spent in drills give no credit. A learned technique adds a separate 2× on its eligible methods or activities. Keep the skill, both kinds of familiarity and the technique separate in time previews.

An `adaptive` challenge profile supplies full relevance while the Skill is below its current ceiling. A `fixedCapability` profile names the broad Mastery group and the retained-capability thresholds/weights used to decide whether one fixed problem still teaches broader technique. Challenge profiles affect broad Skill learning only; they do not gate action availability or exact/broad Mastery.

Both repository validation (`content-schema/validate.mjs`) and runtime/editable validation (`validateEditableContent()`) reject unknown Skill/profile references, invalid performance values, non-positive/non-finite practice quality, invalid Skill balance, malformed ceilings, invalid challenge thresholds/weights, and unknown Mastery-group references. Runtime behavior additionally fails closed: malformed or absent Skill metadata produces no inferred Skill gain or performance.

## Testing content changes

A normal pull request now runs GitHub Actions. The repository CI contract is `CI_CHECKS.md`; the core commands include:

```bash
npm ci
npm run validate:content
npm run typecheck
npm run lint
npm run format:check
npm run build:web
npm run test:content
npm test
npm run test:e2e
npm audit --omit=dev --audit-level=high
```

For local work, use those same commands before committing.

When experimenting in Content Studio, **Apply live** is intentionally quick and permissive. Use **Save browser override & reload** to test a full reload. Export the resolved JSON once the experiment feels right, then move the intended changes into the repository JSON files for source control.

## Food/water Survival timing

The shipped Survival engine distinguishes wall-clock time from **lived in-world time**. If the player is idle in menus, in-world time does not move. Actions, travel and study advance lived time.

Hydration and Satiety drain from that same lived-time path, with the authored/resolved exertion multiplier applied to the lived interval. Reading a menu for ten real minutes therefore does not make the character starve or dehydrate, while spending three in-game hours fighting or travelling does.

### Lessons from fatal hazards

A method's `danger.deathJournalTopicId` may reference a journal observation
earned when a lived interval of that method ends in death. It is not awarded on
start, on manual reset or when a deadline stops the method before the fatal
interval. The topic can drive a later lead or a known warning using the existing
`journalTopic` condition. Once it is known, the same method no longer awards
dangerous Skill practice; leave this field unset for combat where repeated
attempts should keep teaching. Ordinary completion rewards remain separate.


Technical events that update hidden state can set `hideActivity: true` to omit the automatic event entry. Authored logs, dialogue, and journal grants still run; use them for what the character can actually observe. A Deadline Knowledge definition can add `unobservedWhen` conditions to keep an already-earned **approximate** cue stable when the physical deadline has become inactive but the character has not witnessed that change. This does not change physical timing, unlock exact timestamps, or make an action available.
