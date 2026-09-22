# Slice 10 — Final cross-discipline integration and implementation contract

**Owner:** Agent 00 — Planner / Game Director  
**Mode:** final Slice-10 cross-discipline integration and implementation readiness  
**Workspace:** mcp/slice-10-readiness  
**Planning only:** no Slice-10 implementation, no Slice-9 implementation changes, no merge

---

## 1. Readiness gate and reviewed baseline

All three required specialist handoffs exist and are complete:

- 10-story.md — **STORY READY**
- 20-gameplay.md — **GAMEPLAY READY**
- 30-ux.md — **UX READY**

At integration time:

- current main is e82f1307582f713afa859044b4bbfcfb3cada856;
- Slice-10 planning PR #11 was at 970fb93f0d3e2789872def89c00ea2c53f0901e3 before this integration commit;
- Slice-9 implementation PR #12 exact reviewed HEAD is 1c56ffd4e4a3eaf429a51bebdf2db17d6f9dbf16;
- that exact Slice-9 HEAD has independent Agent-50 acceptance with BLOCKER 0 / MAJOR 0 / MINOR 0;
- Forgejo Actions run #315 is green at that same Slice-9 SHA for all four required contexts.

The exact Slice-9 SHA above records the acceptance snapshot; it is **not** a long-lived implementation constant. Agent 40 must re-resolve current repository state before starting work. If Slice-9 moves after the accepted HEAD, Slice-10 dependency readiness must be rechecked against the new exact state.

The accepted Slice-9 implementation is the numerical and semantic Survival baseline for this contract.

---

## 2. Integrated objective

Slice 10 is not a map expansion and not a Bellhollow content dump.

It is the smallest production proof that the systems already built combine into the central Loopbound fantasy:

> **dangerous uncertainty → retained knowledge → deliberate preparation → practiced execution → compact launch route**

The player should become faster because they know:

- where useful water is;
- where a physical sword will be next loop;
- where useful herbs grow;
- how the west sentry watches;
- how Bellhollow is actually crossed by locals;

and because they have separately practiced:

- travel;
- the relevant sentry execution;
- Swordsmanship where chosen;
- Serah's quiet-footwork capability where chosen.

No raw stat is allowed to substitute for discovering those facts.

The fixed ordinary deadline remains **172800 in-loop seconds / 48 hours**.

---

## 3. Final minimal content selection

Slice 10 selects only the following production set.

| Selected content | New in Slice 10? | Existing systems exercised |
| --- | --- | --- |
| Cold Spring — poi_hollow_spring | no | exploration, persistent Knowledge, Hydration supply, physical reset |
| Herb Banks — poi_hollow_herb_banks | no | exploration, persistent Knowledge, current-loop herbs, treatment economy |
| Old Hunter's Campsite — poi_hollow_campsite | no | exploration, Knowledge versus physical reset, retrieval compression |
| Western Watch Route — poi_hollow_west_watch | no | observation Knowledge, Method discovery, capability separation |
| Bellhollow Back Lanes — poi_bellhollow_back_lanes | **mechanical payoff added** | persistent Knowledge, travel, route Mastery, map disclosure, Survival-by-time |
| Maren treatment — act_maren_treat_wounds | **yes** | Health, resources, Bellhollow community, route choice, physical reset |
| Bellhollow travel provisions — act_buy_travel_provisions | no | Satiety supply, gold economy, physical reset |
| Serah's existing instruction | no | Skill ceiling, capability instruction, practice-versus-teaching |
| Existing west-sentry Methods | no | ActionMethod, discovery/capability gating, Skill/Mastery, route choice |

This slice adds:

- **0 new regions**
- **0 new POI IDs**
- **0 new formal Skills**
- **0 new teachers**
- **0 new ActionMethods**
- **0 new Survival resources**
- **1 new contextual community action**
- **1 small generic conditional travel-time authoring capability**

Everything else is reuse.

### Explicitly rejected decorative scope

Do not add in Slice 10:

- Bellhollow public-well gameplay;
- free Hollow food;
- Hunter's Coppice;
- Miller's Cut;
- a Tracking/Wayfinding Skill;
- a First Aid Skill;
- Toren curriculum;
- more Maren/Poll/Sema curriculum;
- another sentry Method;
- a shortcut XP or shortcut-Mastery system;
- an NPC/trainer directory;
- hunting, cooking, nutrition, spoilage or medicine inventory;
- persistent NPC memory;
- a route-optimizer screen;
- Routine Compression.

---

## 4. Exact POI contracts

### 4.1 Cold Spring

**ID:** poi_hollow_spring  
**Region:** amulet_hollow  
**Discovery:** existing Hollow exploration milestone at **15%**. Hollow exploration has existing sweep base **2400s** and existing generic sweep growth/Mastery rules. There is no separate POI-click cost and Slice 10 adds none.  
**Knowledge:** existing persistent Journal topic poi_hollow_spring.  
**Effect:** reveals existing act_fill_water_at_hollow_spring.  
**Supply action:** **300s, Gather, Light → +2 water_portion**.  
**Per portion:** **+40 Hydration**, accepted Slice-9 routine-use rules.  
**Persistence:** source Knowledge persists; carried water and Hydration are loop-local and reset.  
**UX:** undiscovered source is absent. Once legitimately known, World exposes the source action and Routes may show concise known-supply context. Knowledge must never imply that water is currently carried.

No Bellhollow water source is added.

### 4.2 Herb Banks

**ID:** poi_hollow_herb_banks  
**Region:** amulet_hollow  
**Discovery:** existing Hollow exploration milestone at **35%**; no separate POI action cost.  
**Knowledge/effect:** existing found_hollow_herbs flag plus Journal topic poi_hollow_herb_banks.  
**Gather action:** existing act_forage_herbs, **240s, Gather, Light → +6 herbs**.  
**Slice-10 use:** herbs become a real route/economy choice because Maren treatment costs 4 herbs. Existing market sale remains **10 herbs + 300s None → 8 gold**.  
**Persistence:** discovery Knowledge persists; physical herbs reset under the existing current-loop resource model.

No new medicine resource is introduced.

### 4.3 Old Hunter's Campsite

**ID:** poi_hollow_campsite  
**Region:** amulet_hollow  
**Discovery:** existing Hollow exploration milestone at **45%**; no separate POI-click cost.  
**Knowledge/effect:** existing hollow_campsite_known state and Journal topic. The first legitimate sword search uses existing act_scavenge_sword at **900s, Search, Light** and establishes known_old_campsite_sword.  
**Later-loop retrieval:** existing act_get_known_sword at **60s, Gather, Light**.  
**Persistence:** campsite/sword-location Knowledge persists; the physical has_sword loop flag resets, so the blade must be physically retrieved each loop.  
**UX:** no permanent-sword implication.

This is the reference proof for Knowledge compressing repeated physical work.

### 4.4 Western Watch Route

**ID:** poi_hollow_west_watch  
**Region:** amulet_hollow  
**Discovery:** existing Hollow exploration milestone at **90%**; no separate POI-click cost.  
**Knowledge/effect:** grants existing Journal topics topic_bandit_movements and poi_hollow_west_watch.  
**Meaning:** the protagonist learns that the west sentry has an exploitable timing/coverage gap. This reveals the existing Slip Past approach; it does not teach quiet footwork.  
**Capability:** existing persistent skill_shadowstep_known from Serah is separate.  
**Persistence:** observation and learned capability persist; sentry/path physical state resets.

Discovery without capability and capability without discovery must remain distinct states.

### 4.5 Bellhollow Back Lanes

**ID:** poi_bellhollow_back_lanes  
**Region:** village_bellhollow  
**Discovery:** existing Bellhollow exploration milestone at **20%**. Bellhollow exploration has existing sweep base **3600s** and existing generic sweep growth/Mastery rules. There is no second verification action.  
**Knowledge:** existing persistent Journal topic poi_bellhollow_back_lanes.  
**Story truth:** the service lanes behind the cooperage shorten village crossings.  
**Mechanical effect:** exactly **600 seconds** removed from the authored base time of each existing Bellhollow crossing listed below, before normal route Mastery is applied.

| Edge | Before Knowledge | With Back Lanes Knowledge |
| --- | ---: | ---: |
| amulet_hollow → village_bellhollow | 1500s | **900s** |
| village_bellhollow → amulet_hollow | 1500s | **900s** |
| forest_path → village_bellhollow | 1200s | **600s** |
| village_bellhollow → forest_path | 1200s | **600s** |

All four edges remain:

- Travel;
- Light exertion;
- physical travel;
- subject to normal destination reachability;
- subject to ordinary origin-local and broad Travel Mastery;
- unchanged in persistence semantics.

The shortcut does **not** affect:

- amulet_hollow ↔ forest_path;
- forest_path ↔ bandit_camp;
- tower travel;
- sentry state;
- path_open;
- any supply stock.

Learning the shortcut grants **0 route reps**, **0 broad Travel reps**, **0 Skill**, and no new persistent flag. The effect is derived from the existing Journal Knowledge every time travel is resolved.

---

## 5. Bellhollow community contract

Bellhollow remains a place first, not a trainer menu.

Slice 10 adds exactly one new ordinary community service:

### Maren treatment

**Action ID:** act_maren_treat_wounds  
**Method ID:** method_maren_treat_wounds  
**Region:** village_bellhollow  
**Identity:** Maren the Herbalist treating an injured local as part of her normal role.  
**Category:** Treat  
**Exertion:** None  
**Visible condition:** Health below 100.  
**Repeatable:** yes, while injured and able to pay.  
**Duration:** **600s / 10 minutes**.  
**Cost:** **4 herbs**.  
**Effect:** **restore 30 Health**, clamped to 100.  
**Mastery:** task rep gain 0; group rep gain 0.  
**Skill:** none.  
**Persistent completion/progression:** none.  
**NPC memory:** none.

Use existing generic healthBelow, resource cost and restoreHealth primitives. No Maren-specific engine path is allowed.

The interaction should read as treatment, not instruction. It must not appear in Learning and must not create a First Aid curriculum.

### Balance against Hollow self-treatment

Existing act_rest_tend_self remains:

- **1800s / 30 minutes**;
- None exertion;
- no resource cost;
- **+20 Health**;
- zero exact/broad Mastery.

Dedicated Maren round trip:

- before Back Lanes: 1500 + 600 + 1500 = **3600s + 4 herbs → +30 Health**;
- after Back Lanes: 900 + 600 + 900 = **2400s + 4 herbs → +30 Health**.

Therefore:

- a small injury with no Bellhollow reason still favors self-treatment;
- treatment becomes attractive when Bellhollow already has another purpose;
- a dedicated treatment trip spends herbs and geography to save some time;
- Maren cannot interrupt or resume a committed sentry attempt.

That is the intended decision.

---

## 6. Teacher decision

### No new Slice-10 teacher

Serah is sufficient to exercise the teacher model and remains unchanged.

Existing binding values:

- **Show Serah your sword form:** 300s Moderate; demonstration only.
- **Measure and recovery lesson:** 1800s Moderate; raises Swordsmanship learning ceiling to at least 50; no direct competence; zero lesson Mastery.
- **Quiet footwork lesson:** 900s Moderate; sets persistent skill_shadowstep_known; no broad Swordsmanship grant; zero lesson Mastery.

Instruction raises potential or grants a specific capability. Practice still creates competence.

Maren treatment is not a teacher interaction.

---

## 7. Supply decision

Slice 10 uses the accepted Slice-9 supply loops unchanged.

### Water

- source: Cold Spring;
- gate: poi_hollow_spring Knowledge;
- action: act_fill_water_at_hollow_spring;
- **300s Light → 2 water_portion**;
- each restores **40 Hydration**;
- physical stock resets.

### Food

- source: ordinary Bellhollow market/travel-provision trade;
- action: act_buy_travel_provisions;
- **300s None + 4 gold → 2 food_ration**;
- each restores **35 Satiety**;
- physical stock resets.

### Treatment input

- existing Herb Banks Knowledge enables efficient herb gathering;
- act_forage_herbs is **240s Light → 6 herbs**;
- Maren consumes **4 herbs** for **+30 Health**.

### Deliberate non-additions

- no Bellhollow public-well gameplay;
- no free Hollow food;
- no medicine item;
- no pantry or persistent stock.

The asymmetry is useful:

- Hollow: water, herbs, known sword;
- Bellhollow: food, treatment, existing instruction/community;
- player decides whether the detour is worth it.

---

## 8. Alternate Method decision

### No new Slice-10 ActionMethod

Reuse the current west-sentry set:

| Method | Current binding | Slice-10 role |
| --- | --- | --- |
| Swordplay | 13500s Extreme, 95 Health/hour danger | dangerous Skill/Mastery path |
| Evocation | 600s Heavy, 6 mana, 95 Health/hour danger | fast magical resource solution |
| Slip Past Him | 660s Moderate, no authored Health danger | learned observation + capability solution |

Slip Past Him remains gated by:

1. legitimate poi_hollow_west_watch Knowledge; and
2. existing quiet-footwork capability skill_shadowstep_known.

Back Lanes does not reveal or enable a sentry Method.

No global Method catalogue or undiscovered Method count is added.

---

## 9. Required generic travel authoring seam

Current TravelEdge supports only one fixed baseTimeCostSec. No existing primitive can express a retained Knowledge condition changing that base while keeping the same physical edge.

Slice 10 therefore authorizes one small generic extension:

**TravelEdge.baseTimeOverride** — optional, singular.

Required shape:

    baseTimeOverride?: {
      conditions: Condition[];
      baseTimeCostSec: number;
      activeLabel: string;
    }

Binding semantics:

1. baseTimeCostSec remains the unconditional fallback.
2. If every authored conditions entry is true, the override baseTimeCostSec is selected.
3. The resolved base is selected **before** existing Travel Mastery is applied.
4. Travel Mastery is then applied exactly once.
5. activeLabel is player-facing only while the override conditions are true.
6. Slice-10 edges use the existing condition:
   - journalTopic: poi_bellhollow_back_lanes
7. Slice-10 activeLabel is:
   - **Known shortcut in use**
8. The field grants no persistence of its own.
9. Validation must require:
   - non-empty conditions;
   - a finite positive override base time;
   - a non-empty activeLabel;
   - normal Condition/reference validation.
10. One canonical resolver must supply the resolved travel base/active override to:
   - travel execution;
   - Survival projection/disclosure;
   - map/route effective-time presentation;
   - tests.

Do not independently reimplement the condition in Game, MapView and tests. One resolver is the source of truth.

Do not build a Shortcut class, shortcut ledger, shortcut XP system or Bellhollow-specific engine branch.

Update CONTENT_AUTHORING.md because TravelEdge authoring changes.

---

## 10. Deterministic route transformation

There is no single mandatory “best route.” Player agency requires that the direct route remain sensible when food, treatment or instruction are unnecessary.

The deterministic route below is an **acceptance benchmark**, not an optimizer that tells the player how to play.

### 10.1 Initial uncertain state

In a fresh/early Hollow state before the relevant discoveries:

- Cold Spring supply action is absent;
- Herb Banks fast forage is absent;
- known-sword retrieval is absent;
- Slip Past Him is absent before legitimate west-watch observation;
- Back Lanes shortcut label/effect is absent;
- the Forest Path remains physically gated by the sentry/path state;
- no hidden POI/source/shortcut placeholder or denominator appears.

The first traversal is intentionally not a guaranteed successful speedrun. Swordplay is dangerous enough that learning/failure is part of the opening design.

### 10.2 Discovery and preparation sequence

Across legitimate play, the protagonist may learn:

1. Cold Spring at Hollow 15%.
2. Herb Banks at Hollow 35%.
3. Old Hunter's Campsite at Hollow 45%.
4. The physical campsite sword and its exact location.
5. Western Watch Route at Hollow 90%.
6. Quiet footwork separately from Serah.
7. Back Lanes at Bellhollow 20%.

These are not required to occur in this exact chronological order. The acceptance test must support legitimate ordering variations while preserving each gate.

After reset:

- the retained Knowledge/capability remains;
- sword, water, rations, herbs, Health, Hydration, Satiety, current location and sentry state reset.

### 10.3 Isolated Back Lanes benchmark — zero Travel Mastery

Use a controlled state with:

- known sword location;
- west-watch Knowledge;
- quiet-footwork capability;
- path made available through the existing Slip Past completion;
- enough gold for provisions;
- zero Travel Mastery;
- no Back Lanes Knowledge for the “before” fixture.

**Before Back Lanes:**

- Get known sword: 60s
- Slip Past Him: 660s
- Hollow → Bellhollow: 1500s
- Buy provisions: 300s
- Bellhollow → Forest Path: 1200s
- Forest Path → Bandit Camp: 600s

Total: **4320s / 72 minutes**

After learning poi_bellhollow_back_lanes, with every other state identical:

- Get known sword: 60s
- Slip Past Him: 660s
- Hollow → Bellhollow: 900s
- Buy provisions: 300s
- Bellhollow → Forest Path: 600s
- Forest Path → Bandit Camp: 600s

Total: **3120s / 52 minutes**

The learned shortcut therefore reclaims exactly:

**1200s / 20 minutes**

on this two-crossing route.

### 10.4 Prepared launch benchmark

Add one Cold Spring fill to the learned route:

- Fill water: 300s
- Get known sword: 60s
- Slip Past Him: 660s
- Hollow → Bellhollow using Back Lanes: 900s
- Buy provisions: 300s
- Bellhollow → Forest Path using Back Lanes: 600s
- Forest Path → Bandit Camp: 600s

Total: **3420s / 57 minutes**

The player reaches the camp carrying:

- 2 water portions;
- 2 food rations;

assuming routine thresholds were not crossed during this short benchmark.

Those supplies are preparation for what happens **after** the opening route, not a mandatory tax needed merely to reach the camp.

### 10.5 Direct learned launch remains valid

If food is not worth a Bellhollow detour:

- Fill water: 300s
- Get known sword: 60s
- Slip Past Him: 660s
- Hollow → Forest Path: 900s
- Forest Path → Bandit Camp: 600s

Total: **2520s / 42 minutes**

The game must not portray the 57-minute prepared route as universally superior. The value of Bellhollow comes from combining errands for a longer expedition.

### 10.6 Maren as a combined errand

If the player is already using the post-shortcut Bellhollow route and arrives injured with 4 herbs:

- add Maren treatment: **600s + 4 herbs → +30 Health**.

The corresponding no-water provisioning benchmark becomes **3720s / 62 minutes**. With the Cold Spring fill included it becomes **4020s / 67 minutes**.

Maren is therefore valuable when recovery and another village reason coincide, not an obligatory opening stop.

---

## 11. Accepted Survival arithmetic

Use the independently accepted Slice-9 constants exactly:

### Need rates

- Hydration: **3/hour**
- Satiety: **2/hour**
- Hydration routine threshold: **40**
- Satiety routine threshold: **35**
- zero-Hydration Health damage: **12/hour**
- zero-Satiety Health damage: **4/hour**

### Exertion multipliers

| Exertion | Hydration | Satiety |
| --- | ---: | ---: |
| None | 0.65 | 0.75 |
| Light | 1.00 | 1.00 |
| Moderate | 1.25 | 1.15 |
| Heavy | 1.60 | 1.35 |
| Extreme | 2.10 | 1.60 |

### Slice-10 exact route effects

- each **600s Light** Back Lanes saving avoids **0.50 Hydration** and **0.3333 Satiety** drain;
- two shortcut crossings avoid **1.00 Hydration** and **0.6667 Satiety**;
- **600s None** Maren treatment costs **0.325 Hydration** and **0.25 Satiety**;
- **660s Moderate** Slip Past costs **0.6875 Hydration** and approximately **0.4217 Satiety**;
- **300s None** provisions costs **0.1625 Hydration** and **0.125 Satiety**;
- **300s Light** Cold Spring fill costs **0.25 Hydration** and approximately **0.1667 Satiety**.

Zero-Mastery Bellhollow provision benchmark:

- before Back Lanes: approximately **3.65 Hydration / 2.4133 Satiety**;
- after Back Lanes: approximately **2.65 Hydration / 1.7467 Satiety**.

Prepared benchmark with the Cold Spring fill:

- approximately **2.90 Hydration / 1.9133 Satiety**.

Shortcut Knowledge has no hidden Survival modifier. It changes needs only because the character spends less lived time traveling.

Mastery likewise changes needs only through shorter lived duration.

No Slice-10 mechanic changes the 48-hour deadline.

---

## 12. Persistence classification

| Truth/state | Classification |
| --- | --- |
| poi_hollow_spring Journal Knowledge | persistent |
| found_hollow_herbs / Herb Banks Knowledge | persistent intended Knowledge |
| poi_hollow_campsite / hollow_campsite_known | persistent intended Knowledge |
| known_old_campsite_sword | persistent intended Knowledge |
| poi_hollow_west_watch | persistent Knowledge |
| skill_shadowstep_known | persistent learned capability |
| poi_bellhollow_back_lanes | persistent Knowledge |
| Back Lanes time effect | derived from persistent Knowledge; no new stored state |
| Swordsmanship competence/ceiling | persistent Skill |
| exact/local and broad Mastery | persistent progression |
| route familiarity | persistent Mastery |
| sword possession | loop-local physical |
| water_portion | loop-local physical |
| food_ration | loop-local physical |
| herbs/gold and ordinary resources | existing current-loop physical resource semantics |
| Health/Hydration/Satiety | loop-local physical |
| current location/travel task | loop-local |
| sentry_down / sentry_slipped / path_open | loop-local physical world |
| Maren treatment performed | loop-local; no persistent completion |
| Maren/NPC memory | resets; no new persistence |
| ordinary deadline | fixed 172800s baseline |

No persisted model field is required by Slice 10 if the travel override derives directly from existing Journal Knowledge.

Therefore no save migration should be necessary for the selected design. If implementation reality disproves that assumption, Agent 40 must stop and return the persistence decision rather than inventing a new stored shortcut flag.

---

## 13. UX integration contract

### Routes/map

Keep the SVG/map as a **region-scale route overview**.

Do not add local POI pin clutter.

For an affected route:

1. display the actual final effective travel time first;
2. when the conditional override is active, show **Known shortcut in use**;
3. route familiarity remains separately understandable as **Familiar route** or the existing speed information;
4. the UI must never expose the override label before its Knowledge condition is true.

Do not make the player multiply base time × shortcut × Mastery.

### Known local preparation

Routes may derive concise route-planning context from already-visible content rather than create a new source catalogue.

Minimum required behavior:

- after Cold Spring Knowledge, the selected Hollow detail can truthfully expose the visible water-supply action as known local preparation;
- Bellhollow can truthfully expose its already-visible travel-provisions action;
- a source cue never claims the stock is carried;
- current water/ration quantities remain the accepted Slice-9 physical-stock UI.

World's Region Knowledge surface remains the detailed POI surface.

### POI disclosure

For discovered milestones:

- title remains visible;
- required meaning must not be hover-only;
- existing hint text must be available through visible text or a touch/keyboard-accessible disclosure;
- no hidden POI count, denominator, grey placeholder or silhouette.

### Bellhollow interaction

Maren appears as an ordinary contextual World action while injured.

Do not add:

- a teacher tab;
- a trainer card row;
- a curriculum shop;
- a persistent “lesson available” badge.

Serah stays in the existing contextual World flow.

### Map input/accessibility

Slice 10 map work must close the current input gap:

- every interactive map region is activatable with pointer/touch;
- keyboard Enter and Space provide equivalent activation;
- focus is visible;
- practical hit target is approximately **44 CSS px or larger** at the accepted narrow viewport;
- selected/current/locked/shortcut/source meaning is not conveyed by color alone;
- no required hint is hover-only.

Implementation may use native controls or an accessible SVG technique, but the behavior above is mandatory.

### Responsive target

At **400 × 800 CSS px** and **1.3× in-game text scale**:

- no document-level horizontal overflow;
- region targets remain usable;
- route time remains legible;
- known-source/shortcut detail wraps rather than shrinking;
- Bellhollow actions remain single-column usable;
- Method chooser and Survival HUD remain usable.

### Information hierarchy

- World: local context → actions/Methods → secondary retained detail.
- Routes: current location/effective travel time → reachability → known shortcut/source context.
- Learning: Skill/Mastery only.
- Journal: durable facts, not a required route calculator.

---

## 14. Discovery feedback

Use existing notable/activity/Journal paths.

Back Lanes first discovery must produce one causal beat equivalent to:

> **Shortcut learned: Bellhollow's Back Lanes. The route is now faster.**

Do not repeat that announcement each loop.

Cold Spring and other retained POI discoveries continue to use their existing one-time discovery feedback.

Maren treatment may use the existing generic Health-restored feedback on completion; it does not require a new persistent story event.

---

## 15. Authoring and architecture contract

Agent 40 should implement the smallest coherent cross-lane change.

### Lane A — content/engine/model

Expected work:

- add the optional TravelEdge baseTimeOverride authoring field;
- validate it in content-schema with existing Condition validation/reference checks;
- add one canonical resolver for the active travel base/label;
- use that resolver for travel execution and Survival projection;
- author the four Back Lanes edge overrides in data;
- author Maren treatment in Bellhollow story content;
- update CONTENT_AUTHORING.md;
- add deterministic engine/content tests.

### Lane B — UI

Expected work:

- consume the same canonical resolved route truth in MapView;
- show the active shortcut reason only when legitimately known;
- add concise visible supply context from legitimately visible local actions;
- make discovered POI hints non-hover-only;
- provide keyboard/touch/focus parity and practical map hit targets;
- retain 400px / 1.3× usability;
- add E2E acceptance.

### Do not

- put shortcut rules in React;
- hard-code Bellhollow or poi_bellhollow_back_lanes in engine rules;
- hard-code Maren treatment in Game;
- create a second route-time formula;
- expand src/content/index.ts with new Slice-10 Story patches;
- add persistent shortcut fields when Journal Knowledge already represents the truth.

Existing legacy content already synthesized in src/content/index.ts does not authorize adding new Slice-10 content there.

---

## 16. Deterministic acceptance matrix

Agent 40 implementation is not complete until automated tests prove this matrix.

| ID | Proof |
| --- | --- |
| S10-001 | Fresh/early Hollow does not expose Cold Spring supply before legitimate poi_hollow_spring Knowledge. |
| S10-002 | Fresh/early route UI exposes no Back Lanes label, shortcut placeholder or hidden POI denominator. |
| S10-003 | Hollow exploration crossing 15% grants poi_hollow_spring and reveals the existing 300s Light water action. |
| S10-004 | Hollow exploration crossing 35% grants Herb Banks truth and enables the existing 240s Light → 6 herbs forage. |
| S10-005 | Campsite discovery/first sword path establishes persistent location Knowledge; after reset the physical sword is absent but 60s known retrieval is available. |
| S10-006 | West-watch Knowledge alone can reveal Slip Past as known-but-unavailable when quiet footwork is absent. |
| S10-007 | Quiet footwork alone does not reveal Slip Past before west-watch discovery. |
| S10-008 | With both existing prerequisites, Slip Past remains exactly 660s Moderate and completes through ActionMethod without Swordsmanship gain. |
| S10-009 | Bellhollow exploration crossing 20% grants poi_bellhollow_back_lanes exactly once and produces one causal shortcut-discovery feedback beat. |
| S10-010 | Before Back Lanes Knowledge the four affected edge bases remain 1500/1500/1200/1200 seconds. |
| S10-011 | After Knowledge the affected bases resolve to 900/900/600/600 seconds; unrelated edges remain unchanged. |
| S10-012 | Back Lanes Knowledge grants zero route reps, zero broad Travel reps and zero Skill progress at discovery. |
| S10-013 | Shortcut travel completion grants the same normal origin-local and broad Travel progress exactly once as ordinary travel. |
| S10-014 | Resolved shortcut base is selected before Mastery and Mastery is applied exactly once. |
| S10-015 | Reset retains Back Lanes Knowledge/effect but resets current location/travel execution and does not auto-complete any journey. |
| S10-016 | Maren action is absent when Health is 100 and available while injured if 4 herbs are affordable. |
| S10-017 | Maren is exactly 600s None + 4 herbs → +30 Health clamped to 100; zero Skill and zero exact/broad Mastery. |
| S10-018 | Insufficient herbs truthfully blocks Maren; treatment cannot occur mid-committed sentry action. |
| S10-019 | Reset removes current wound/treatment state and Maren has no prior-loop memory/progression flag. |
| S10-020 | Existing Hollow self-treatment remains 1800s None → +20 Health and remains a meaningful alternative. |
| S10-021 | Cold Spring remains 300s Light → 2 water; each water restores accepted +40 Hydration. |
| S10-022 | Bellhollow provisions remain 300s None + 4 gold → 2 rations; each ration restores accepted +35 Satiety. |
| S10-023 | No Bellhollow public-well gameplay and no free Hollow food source appear. |
| S10-024 | Zero-Mastery pre-shortcut provision benchmark totals exactly 4320s. |
| S10-025 | Same benchmark after Back Lanes totals exactly 3120s, a 1200s saving. |
| S10-026 | Prepared learned route with one Spring fill totals exactly 3420s and leaves two water/two rations carried when thresholds are not crossed. |
| S10-027 | Direct learned water-prep route remains 2520s, proving Bellhollow is a choice rather than a mandatory optimization. |
| S10-028 | Pre/post shortcut Survival drain matches accepted Slice-9 arithmetic; no extra shortcut metabolism modifier exists. |
| S10-029 | Maren's 600s None exposure drains exactly 0.325 Hydration / 0.25 Satiety under accepted constants. |
| S10-030 | doomClock.totalDurationSec remains exactly 172800; no ordinary Slice-10 action changes it. |
| S10-031 | Routes displays resulting effective time first and only shows Known shortcut in use while the override condition is actually true. |
| S10-032 | Shortcut semantics and route familiarity are separately understandable; no raw multiplier worksheet is required. |
| S10-033 | Known supply/source context never implies carried stock; physical quantities continue through Slice-9 UI. |
| S10-034 | Discovered POI meaning is reachable without hover; still-undiscovered POIs are absent from visual and accessibility output. |
| S10-035 | Keyboard Enter and Space activate every map region; touch/pointer parity and visible focus are proven. |
| S10-036 | At 400×800 CSS px / 1.3× text, Routes and Bellhollow have no horizontal overflow and practical map targets remain usable. |
| S10-037 | Learning contains no POI catalogue, teacher directory, supply-source inventory or Method catalogue. |
| S10-038 | Normal early/Slice-10 UI contains no rescue-resolution, failed-salvation, Relief Anchor, 36-hour terminal-coupling or corrected-120-hour leakage. |
| S10-039 | Existing Serah ceiling instruction still raises learning potential without directly buying competence; later practice is still required. |
| S10-040 | Exact accepted Slice-9 Survival tests remain green, protecting reset, disclosure, auto-use and partition determinism while Slice 10 composes with them. |

In addition to focused tests, the implementation PR must satisfy the current CI_CHECKS.md contract at its exact HEAD.

---

## 17. Slice-11 exclusion boundary

Slice 10 must not implement, reveal, reserve UI for, or mechanically infer:

- Wren/Kestrel rescue resolution;
- terminal-coupling prevention;
- the failed-salvation reveal;
- Relief Anchor;
- the 36-hour terminal-coupling boundary;
- corrected absolute 120-hour state;
- post-intervention deadline changes;
- full Vane culpability/evidence resolution;
- Act-1 final acceptance;
- imprisoned-entity / prison / source-of-magic cosmology.

The Carter's Yard and Shrine Stones remain existing texture only.

No hidden countdown, placeholder, disabled future action, map badge, color state or accessibility text may leak Slice-11 facts.

---

## 18. Implementation order

This plan is implementation-ready, but Agent 40 must refresh Forgejo again before coding.

Recommended build order:

1. resolve current main and confirm it contains, or explicitly depends on, the independently accepted Slice-9 implementation;
2. add and validate the generic TravelEdge baseTimeOverride field;
3. add the single canonical route-base resolver and route-engine tests;
4. author the four Back Lanes overrides;
5. author Maren treatment in Bellhollow data;
6. add persistence/reset/economy/Survival composition tests;
7. update Map/World disclosure and accessibility without moving rules into React;
8. add narrow-screen and keyboard/touch E2E acceptance;
9. update CONTENT_AUTHORING.md;
10. run the full exact-head Forgejo PR gate;
11. hand the implementation to independent Agent 50.

If Slice-9 implementation moves after its accepted snapshot, stop and re-run the dependency reconciliation before trusting the arithmetic in this document.

---

## 19. Final cross-discipline resolution

### Story / Gameplay

Resolved in favor of Story's smaller content set and Gameplay's exact values:

- Back Lanes, not Deer Trail, is the one shortcut;
- Maren treatment, not a new curriculum, is the one new community action;
- existing ten-minute Back Lanes prose matches the exact 600s per crossing;
- no new teacher;
- no new Method;
- no Bellhollow well;
- no new Skill.

### Gameplay / UX

Resolved by making route time authoritative and semantic explanation secondary:

- one canonical route resolver supplies engine, Survival projection and UI;
- actual resulting time is primary;
- Known shortcut in use is shown only when its condition is true;
- route familiarity remains separately visible;
- no calculation dashboard.

### Story / UX

No conflict remains:

- local discoveries stay hidden until legitimate Knowledge;
- Bellhollow stays a community;
- Maren is contextual treatment;
- Serah remains contextual instruction;
- no trainer directory or hidden-content leakage.

### Persistence

No new stored shortcut state is allowed. Existing Journal Knowledge is sufficient.

---

# SLICE 10 IMPLEMENTATION READY

All required specialist handoffs are READY, the exact Slice-9 implementation dependency has independent acceptance, the selected scope is minimal and coherent, numerical decisions are bound, persistence is explicit, the one missing generic primitive is justified, UX acceptance is bound, and no cross-discipline blocker remains.
