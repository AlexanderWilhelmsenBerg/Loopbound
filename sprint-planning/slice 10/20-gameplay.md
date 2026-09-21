# Slice 10 — Gameplay Mechanics & Balance handoff

**Owner:** Agent 20 — Gameplay Mechanics & Balance  
**Mode:** Slice-10 wider Hollow/Bellhollow content planning  
**Status:** Gameplay contract complete; planning only

## Reviewed repository state

This handoff is grounded in current Forgejo state rather than remembered project state.

- Repository: alexander/Loopbound.
- Reviewed main: **e82f1307582f713afa859044b4bbfcfb3cada856**.
- Shared Slice-10 planning PR: **#11 — Plan Slice 10 wider Hollow and Bellhollow content**.
- Reviewed shared planning HEAD before drafting: **0dc4e9e263dd597f2661132b837a4eddf86875a2**.
- Slice-8 Health is merged.
- Slice-9 planning is merged.
- Latest inspected Slice-9 implementation candidate was PR #12 at **b3a352c5c5423b80759a5105e3a883807fdeb70c**. It already carries the approved Survival balance values in source, but it is not yet accepted and its current Forgejo static/content check is failing. Final Agent-00 integration must refresh the independently accepted exact Slice-9 HEAD before implementation readiness.
- Slice-10 UX has landed and ends **UX READY**.
- Slice-10 Story had not landed at the final pre-write refresh. Its absence is intentionally not a Gameplay blocker.

Also reviewed:

- AGENTS.md completely;
- .claude/agents/gameplay.md;
- CONTENT_AUTHORING.md;
- CI_CHECKS.md;
- plan.md, especially Slice 10 and Act-1 acceptance;
- current Hollow, Bellhollow, Forest Path, sentry, Serah, resource and travel content;
- current exact/broad Mastery and local-route familiarity implementation;
- current Slice-9 Survival candidate and merged Slice-9 Gameplay contract.

No implementation, Slice-9 implementation change or merge belongs in this handoff.

---

# 1. Gameplay objective

Slice 10 should prove that existing systems combine.

The target player experience is:

**uncertain Hollow**
→ discover useful places
→ remember where physical preparation comes from
→ learn a safe/appropriate Method for the sentry
→ discover a faster way out
→ repeat the same route with exact/local Mastery
→ choose whether a longer expedition justifies a Bellhollow provisioning detour
→ launch quickly without extending the 48-hour loop.

The smallest healthy package does **not** need:

- a new formal Skill;
- a new teacher;
- a new supply resource;
- a second water source;
- a hunting/cooking system;
- a trainer infrastructure layer;
- a shortcut subsystem with its own progression meter.

Slice 10 should primarily give existing production content more combinatorial value.

---

# 2. Production content inventory and gaps

## 2.1 Hollow already has enough POIs

Current Hollow exploration is already mechanically rich enough to support Slice 10:

| Milestone | Current production meaning | Gameplay status before Slice 10 |
| --- | --- | --- |
| 15% — Cold Spring | persistent place Knowledge | becomes Slice-9 water source |
| 25% — Storm Deadfall | unlocks wood search/gather | already useful |
| 35% — Herb Banks | unlocks herb search/gather | already useful |
| 45% — Old Hunter's Campsite | enables first sword discovery and later known retrieval | already strong Knowledge compression |
| 60% — Deer Trail | Journal/POI Knowledge only; currently capability-hinted | **gap: no route effect** |
| 75% — Shrine Stones | Journal/later-capability hook | intentionally later-facing |
| 90% — Western Watch Route | discovers sentry route Knowledge; supports slip-past Method | already strong Method discovery |
| 100% — Hollow Surveyed | persistent survey truth | already meaningful completion |

The Hollow therefore does **not** need another decorative POI ID.

## 2.2 Bellhollow already has community and instruction

Current Bellhollow already contains:

- Serah Rook;
- the Swordsmanship source reveal;
- the 300-second demonstration;
- the 1,800-second ceiling-raising lesson to 50;
- the 900-second quiet-footwork lesson;
- ordinary market/gossip/study actions;
- Maren and Poll interactions;
- 20% Back Lanes;
- 45% Bell Loft;
- 70% Carter's Yard;
- 100% survey.

The important gap is not NPC count. The gap is that Bellhollow's exploration POIs are currently mostly retained facts rather than useful route/economy decisions.

## 2.3 Systems with only one production proof

At the reviewed repository state:

- **Formal broad Skill:** Swordsmanship is the only production Skill.
- **Skill-ceiling instruction:** Serah's measure-and-recovery lesson is the only production ceiling raise.
- **Non-ceiling instruction that unlocks a capability:** Serah's quiet-footwork lesson is the main production example.
- **Contextually discovered alternate Method:** the west-sentry slip-past Method is the main mature production proof.
- **Health recovery:** Rest and tend yourself is the only production recovery action.
- **Knowledge → physical retrieval compression:** the old campsite sword is the strongest production example: first discovery/scavenge is 900 seconds, known retrieval later is 60 seconds.
- **Survival resources:** Slice 9 introduces the first water and ration examples.
- **Knowledge-gated travel shortcut:** **none exists in production.** Local route familiarity makes known departures faster, but no persistent POI Knowledge currently changes authored travel topology/time.
- **Bellhollow exploration with direct mechanical payoff:** currently weak; its named milestones mostly grant knowledge/notables.

That last pair is where Slice 10 should spend its design budget.

---

# 3. Selected minimal vertical slice

Slice 10 Gameplay selects this package:

1. **Give the existing Hollow Deer Trail a real route payoff.**
   - Finding the POI is still Discovery.
   - A short one-time verification action turns that discovery into persistent shortcut Knowledge.
   - The known cut changes the Hollow ↔ Forest Path authored base travel time from **900 seconds to 600 seconds**.
   - Existing route familiarity then multiplies that resulting base normally.

2. **Give the existing Bellhollow Carter's Yard a supply/economy payoff.**
   - Its persistent Knowledge reveals one alternate Method on the existing Slice-9 travel-provisions action.
   - Existing coin purchase remains the fast method.
   - The new method trades **6 herbs + 420 seconds** for the same **2 food rations**.
   - It is useful when the player has field resources but wants to preserve/avoid creating gold; it is worse when the player already has spare gold.

3. **Do not add another teacher.**
   - Serah already proves both broad Skill-ceiling instruction and capability instruction.
   - Slice 10 should make those existing lessons matter to the route instead of creating a trainer menu.

4. **Do not add another sentry Method.**
   - Swordplay, Evocation and Slip Past Him already give the sentry three strategically different approaches.
   - Wider content should make preparing for those approaches easier, not replace the encounter.

5. **Do not add another water/food source.**
   - Cold Spring plus Bellhollow provisions already create the intended source contrast.
   - More free sources would weaken Hydration/Satiety before they have had room to matter.

This package adds **zero new POI IDs**, **zero new formal Skills**, **zero new teachers**, **zero new supply resource types**, and only **one new ActionMethod**.

---

# 4. Exact time economy

The fixed loop remains **172,800 in-loop seconds = 48 hours**.

## 4.1 New Slice-10 costs

| Content | Time | % of 48h | Exertion | Other cost | Purpose |
| --- | ---: | ---: | --- | --- | --- |
| Verify the Hollow shortcut | **300s / 5m** | **0.174%** | Light | none | one-time persistent route Knowledge |
| Known Hollow ↔ Forest Path cut | **600s / 10m base** | **0.347%** | Light | none | replaces 900s base only when known |
| Trade herbs for two rations | **420s / 7m** | **0.243%** | None | **6 herbs** | alternate Bellhollow provisions Method |

## 4.2 Existing costs Slice 10 intentionally combines

| Existing content | Base time / cost |
| --- | --- |
| First campsite sword scavenge | 900s |
| Known campsite sword retrieval | 60s |
| Cold Spring fill | Slice-9 contract: 300s Light → 2 water portions |
| Hollow → Forest Path | 900s Light before shortcut |
| Hollow → Bellhollow | 1,500s Light |
| Bellhollow → Forest Path | 1,200s Light |
| Forest Path → Bandit Camp | 600s Light |
| Serah quiet-footwork lesson | 900s Moderate, no direct Skill level |
| Serah Swordsmanship demonstration | 300s Moderate |
| Serah ceiling lesson | 1,800s Moderate; ceiling raised to at least 50, competence unchanged |
| Sentry Swordplay | 13,500s Extreme base; 95 Health/hour danger |
| Sentry Evocation | 600s Heavy; 6 mana; 95 Health/hour danger |
| Sentry Slip Past Him | 660s Moderate; no authored Health danger; requires known west-watch route + quiet-footwork capability |
| Existing coin provisions | Slice-9 contract: 300s None + 4 gold → 2 rations |
| Sell herbs at market | 300s None + 10 herbs → 8 gold |

No ordinary Slice-10 progression changes the 172,800-second deadline.

---

# 5. Hollow shortcut mechanics

## 5.1 Discovery requirement

Use the existing **poi_hollow_game_trail** as the route clue.

Gameplay requirement:

- the protagonist must legitimately know the Deer Trail POI;
- the one-time verification action is hidden before that Knowledge exists;
- Story may settle whether the current capability hint is reworded or whether full Hollow survey is additionally required, but Gameplay explicitly does **not** require creating a new Tracking/Wayfinding Skill just for Slice 10.

Preferred minimum gate:

- Journal Knowledge: **poi_hollow_game_trail**;
- optional Story/Agent-00 reconciliation may additionally require **explored_amulet_hollow** if that better preserves the current fiction.

A missing future Story handoff is not grounds for adding a formal Skill.

## 5.2 Verification action

Provisional mechanics id:

**act_verify_hollow_game_trail_shortcut**

Binding mechanics:

- region: amulet_hollow;
- visible only after legitimate game-trail Knowledge and while shortcut truth is false;
- category: Explore or Search, whichever matches final Story framing;
- exertion: **Light**;
- base time: **300 seconds**;
- costs: none;
- repeatable: **false**;
- direct resource grants: none;
- broad Skill progress: none;
- no special Mastery farming;
- completion sets persistent truth **known_hollow_forest_cut = true**;
- completion may grant/update a Journal entry through the existing event system.

The action is an investment decision, not a click reward. Five minutes now buys a permanent route option in later loops.

## 5.3 Persistent truth and reset

**known_hollow_forest_cut** is persistent protagonist Knowledge.

It survives ordinary death/reset.

It does **not** set:

- path_open;
- sentry_down;
- any current-loop physical world state.

At the start of the next loop:

- the shortcut is still known;
- the west sentry/path gate is physically back;
- Forest Path remains unavailable until the existing sentry/path-open logic is legitimately satisfied.

This is acceptance-critical. Remembering a deer cut must not magically remove a living sentry.

## 5.4 Travel-time effect

Current edge:

- Hollow → Forest Path: **900s Light**.

Known shortcut result:

- Hollow → Forest Path: **600s Light** before route Mastery.
- Forest Path → Hollow: **600s Light** before route Mastery once the same shortcut Knowledge is known.

The shortcut is ordinary travel, not teleportation.

It saves:

- **300s / 5m per traversal**;
- **33.3%** of the authored base for that connection.

## 5.5 Minimal authoring seam

Current TravelEdge authoring has only a fixed baseTimeCostSec and cannot express a persistent conditional base time.

Slice 10 therefore justifies exactly one small reusable content extension if Agent 40 confirms no equivalent generic primitive exists:

> an optional **single conditional base-time override** on an existing TravelEdge, evaluated from normal content Conditions.

Binding semantics are:

- default base remains 900s;
- when known_hollow_forest_cut is true, resolved base becomes 600s;
- resolved base is then passed through the existing effective-travel-time calculation;
- the edge's Travel / Light / persistence semantics remain unchanged.

Do **not** create:

- a Shortcut engine;
- a separate shortcut XP track;
- a duplicate fake region;
- a fake ActionDef that teleports the player;
- a Hollow-specific engine if-statement.

If implementation can express the same rule with an existing generic content representation discovered during coding, prefer that representation.

## 5.6 Mastery interaction

The shortcut and route Mastery are separate truths.

Current local route familiarity is stored as **rep_travel_<originRegionId>**, with Hollow departures using **rep_travel_amulet_hollow**. It is not per edge.

Slice 10 must preserve that model:

- shortcut Knowledge does not grant route reps;
- shortcut discovery does not reset route reps;
- shortcut travel awards the same one completed-origin route repetition as ordinary travel;
- broad Travel Mastery still gains its existing amount;
- no new **rep_shortcut_*** ledger exists;
- exact local route hard cap remains 12 reps;
- familiar-route and shortcut multipliers compose once, not twice.

Illustrative current-curve example, assuming exactly 12 Hollow departures and only the resulting 3.0 broad Travel reps:

- local exact route factor ≈ **3.331×**;
- broad Travel factor ≈ **1.209×**;
- combined ≈ **4.027×**;
- old 900s edge ≈ **223.5s**;
- known 600s cut ≈ **149.0s**.

The relative shortcut benefit remains one-third even when familiarity is high. The absolute time saved becomes smaller naturally as execution improves.

---

# 6. Bellhollow Carter's Yard → alternate provisions Method

## 6.1 Purpose

Bellhollow already has a Slice-9 food source. Slice 10 should not add another shop or free ration source.

Instead, make **poi_bellhollow_carters_yard** useful by revealing an alternate way to acquire the same ordinary travel provisions.

This proves:

- POI Knowledge can discover an ActionMethod;
- Methods can be economic/logistical rather than combat-only;
- the same supply action can offer a time/resource choice without adding a new subsystem.

## 6.2 Discovery

Method id:

**m_trade_herbs_for_travel_provisions**

Discovery condition:

- Journal Knowledge **poi_bellhollow_carters_yard**.

Before that Knowledge exists:

- the Method does not exist to the protagonist;
- it is absent from ordinary UI/accessibility output.

After discovery:

- it becomes a normal contextual Method on the existing provisions action.

Story owns the final fiction/name. Gameplay only requires that the Carter's Yard discovery legitimately explains why the protagonist knows the trade is possible.

## 6.3 Exact method values

**Coin purchase — existing Slice-9 default**

- duration: **300s**;
- exertion: None;
- cost: **4 gold**;
- grant: **2 food_ration**.

**Herb trade — Slice-10 alternate**

- duration: **420s**;
- exertion: None;
- cost: **6 herbs**;
- grant: **2 food_ration**;
- no gold grant;
- no Skill progress;
- normal exact/broad Method Mastery only if existing framework would ordinarily assign it; do not add an exceptional progression reward.

## 6.4 Strategic tradeoff

If the player already has 4 spare gold:

- coin purchase is 120s faster;
- herb trade costs a field resource and is therefore inferior for pure speed.

If the player has herbs but zero gold:

- existing route to coin is sell 10 herbs for 8 gold in 300s, then buy rations in 300s;
- total: **600s**, 10 herbs spent, 4 gold retained;
- herb trade: **420s**, 6 herbs spent, 0 residual gold.

The herb Method therefore saves **180s** and preserves 4 herbs, but gives up the **4 gold remainder** that could fund later lessons, magitek/glyph study or another purchase.

Neither Method is globally dominant.

The decision is:

> Do I spend more time converting field resources into flexible gold, or take a faster direct trade and leave Bellhollow with less currency?

No new economy layer is required.

---

# 7. Teachers and Skill

## 7.1 No new teacher in Slice 10

Gameplay explicitly selects **no additional formal teacher**.

Reason:

- only one formal Skill currently exists;
- Serah already provides the correct ceiling-raising pattern;
- Serah also provides quiet-footwork capability instruction;
- adding another instructor before another broad Skill genuinely exists would create trainer-menu pressure without a mechanic to justify it.

If Story proposes another instructional character, that character may provide story/community knowledge, but must not create a second generic trainer pattern unless Agent 00 identifies a real Skill-owned need.

## 7.2 Existing Serah values remain binding

### Swordsmanship demonstration

- prerequisite: Serah source known;
- Swordsmanship known;
- competence at least 25;
- at current ceiling;
- ceiling below 50;
- duration: **300s Moderate**;
- immediate effect: loop-local demonstration completion only.

### Measure and recovery lesson

- prerequisite: demonstration complete;
- ceiling below 50;
- duration: **1,800s Moderate**;
- gold cost: **0**;
- exact/group Mastery gain: **0**;
- effect: raise Swordsmanship learning ceiling to at least **50**;
- current competence remains unchanged;
- practice is still required.

### Quiet footwork

- prerequisite: skill_shadowstep_known false;
- duration: **900s Moderate**;
- gold cost: **0**;
- exact/group Mastery gain: **0**;
- immediate effect: persistent quiet-footwork capability flag;
- it does not grant broad Swordsmanship competence.

No Slice-10 economy cost is added to Serah merely to make the village feel shop-like.

---

# 8. Sentry relevance

The west sentry remains the opening graduation wall.

Slice 10 must not create a travel edge that bypasses its current-loop path gate.

The shortcut changes **how quickly the player travels after solving the gate**, not whether the gate exists.

Current Methods remain:

| Method | Core role |
| --- | --- |
| Swordplay | dangerous, long, practice/Skill-rich learning path |
| Evocation | fast but dangerous and mana-gated |
| Slip Past Him | safe route-knowledge/capability payoff after exploration + Serah |

Slice 10 adds no fourth sentry Method.

The sentry still has coherent progression value because:

- early Swordplay attempts teach exact encounter Mastery and broad Swordsmanship while Health limits suicide grinding;
- Evocation remains a costly magical alternative;
- Slip Past Him is an earned late opening-route solution, not initial access;
- the shortcut cannot set path_open or sentry_down;
- current-loop reset restores the physical sentry.

Once Slip Past Him is learned, Swordplay may cease to be the best **route utility**. That is acceptable. A time-loop game should allow learned alternate solutions to replace earlier inefficient ones. Swordplay remains a transferable Skill-development path, not a mandatory toll forever.

---

# 9. Supply balance

## 9.1 Use accepted Slice-9 values

The current Slice-9 candidate matches the merged Gameplay constants:

### Hydration

- max/start/reset: 100;
- base drain: **3/hour**;
- auto-use threshold: **40**;
- zero-state Health damage: **12/hour**.

### Satiety

- max/start/reset: 100;
- base drain: **2/hour**;
- auto-use threshold: **35**;
- zero-state Health damage: **4/hour**.

### Exertion multipliers

| Exertion | Hydration | Satiety |
| --- | ---: | ---: |
| None | 0.65 | 0.75 |
| Light | 1.00 | 1.00 |
| Moderate | 1.25 | 1.15 |
| Heavy | 1.60 | 1.35 |
| Extreme | 2.10 | 1.60 |

Agent 00 must refresh these against the final independently accepted Slice-9 implementation HEAD. If acceptance changes a value, Slice-10 calculations must be updated rather than silently preserving stale numbers.

## 9.2 Water

No new water source.

Use the existing Cold Spring Slice-9 contract:

- persistent source Knowledge from poi_hollow_spring;
- fill action: **300s Light**;
- grant: **2 water_portion**;
- each portion restores **+40 Hydration**;
- physical water resets each loop.

This keeps water preparation geographically tied to the Hollow.

## 9.3 Food

No free Hollow ration source.

Bellhollow remains the ordinary food-provisioning place:

- 4 gold / 300s / 2 rations;
- or, after Carter's Yard Knowledge, 6 herbs / 420s / 2 rations.

Each ration uses the accepted Slice-9 restore of **+35 Satiety** and remains loop-local.

## 9.4 Why this does not trivialize Survival

A short bandit-camp launch should **not** require provisioning.

That is deliberate.

Supplies become meaningful when the player is planning:

- a longer tower expedition;
- extended training/study;
- several route legs before returning;
- a damaged/need-depleted body continuing rather than resetting.

Cold Spring costs only five minutes and is on the starting-region circuit.

Bellhollow rations require either:

- an expensive detour plus gold; or
- an expensive detour plus herbs.

That preserves route choice.

Do not add:

- a Bellhollow public well in Slice 10;
- free rations at the Hollow campsite;
- food drops on every exploration milestone;
- a Survival-stat discount that makes supplies irrelevant.

---

# 10. Survival interaction with the selected route

Using the approved/current Slice-9 rates:

## 10.1 New shortcut verification

300s Light:

- Hydration loss: **0.25**;
- Satiety loss: **0.1667**.

It is a small one-time persistent-knowledge investment.

## 10.2 Shortcut traversal

600s Light:

- Hydration loss: **0.50**;
- Satiety loss: **0.3333**.

Previous 900s route:

- Hydration loss: **0.75**;
- Satiety loss: **0.50**.

The shortcut therefore saves needs only because it saves lived time. There is no extra “efficient route metabolism” modifier.

## 10.3 Quiet-footwork lesson

900s Moderate:

- Hydration loss: **0.9375**;
- Satiety loss: **0.575**.

## 10.4 Slip-past sentry

660s Moderate:

- Hydration loss: **0.6875**;
- Satiety loss: **0.4217**;
- authored Health danger: **0**.

## 10.5 Bellhollow provision purchase

300s None:

- Hydration loss: **0.1625**;
- Satiety loss: **0.125**.

420s None herb trade:

- Hydration loss: **0.2275**;
- Satiety loss: **0.175**.

These numbers keep provisioning from becoming a supply-tax treadmill. The time detour, not the tiny act of shopping, is the real cost.

---

# 11. Expected route transformation

## 11.1 First uncertain route

The first meaningful westward attempt is intentionally poor:

- campsite/sword location must first be discovered;
- first sword scavenge is 900s;
- Swordplay is 13,500s Extreme at 95 Health/hour before Skill/Mastery compression;
- Forest Path remains behind the current-loop sentry/path-open gate;
- no shortcut exists yet;
- no carried supplies survive reset.

The player is expected to fail, learn and return better informed.

This is not a route that should be made comfortably completable by adding food/water everywhere.

## 11.2 Learned but not yet compact

A later route may use:

- known sword retrieval: 60s;
- Cold Spring fill: 300s when preparing for a long expedition;
- a learned sentry Method;
- Hollow → Forest Path: still 900s before shortcut;
- Forest Path → Bandit Camp: 600s;
- current local/broad Travel Mastery.

The player now knows what to do, but the Hollow has not yet become fully efficient.

## 11.3 Compact launch route

After relevant Knowledge:

- get known sword: **60s**;
- optional Cold Spring fill: **300s**;
- Slip Past Him: **660s** before its own Mastery;
- known Hollow cut: **600s** before travel Mastery;
- Forest Path → Bandit Camp: **600s** before travel Mastery.

Without water prep:

**1,920s = 32 minutes = 1.11% of the 48-hour loop** before Mastery compression.

With water prep:

**2,220s = 37 minutes = 1.28% of the loop** before Mastery compression.

Raw Survival drain for the 37-minute version, before any routine supply fires:

- Hydration ≈ **1.99**;
- Satiety ≈ **1.29**.

The carried water is therefore not needed just to survive the camp trip. It is preparation for what comes **after** the camp.

That is the desired distinction.

## 11.4 Bellhollow provisioning detour

Using the learned sentry solution, then provisioning in Bellhollow before Forest Path:

- known sword: 60s;
- slip sentry: 660s;
- Hollow → Bellhollow: 1,500s;
- coin provisions: 300s;
- Bellhollow → Forest Path: 1,200s;
- Forest Path → Bandit Camp: 600s.

Total:

**4,320s = 72 minutes = 2.50% of the loop** before travel/action Mastery.

Compared with the direct compact route at 32 minutes, food provisioning costs roughly **40 extra raw minutes**.

That is a real decision.

The Bellhollow detour should be justified by a longer expedition, not become mandatory before every sentry/camp run.

---

# 12. How each progression axis contributes

The efficient route must be explainable without saying “your stats got bigger.”

## Knowledge

- remembers Cold Spring;
- remembers sword location;
- remembers west-watch route;
- remembers the Hollow shortcut;
- remembers Carter's Yard trade option.

## Exact/local Mastery

- known sword retrieval can become faster through normal action Mastery;
- slip-past execution can become faster through exact/broad Stealth Mastery;
- Hollow departures become faster through rep_travel_amulet_hollow;
- Forest Path departures build their own origin-local familiarity.

## Broad Skill

- Swordsmanship remains relevant if the player uses the combat route;
- Skill competence affects Swordplay execution;
- reaching the self-taught ceiling creates the Serah instruction problem;
- no broad Skill is fabricated for the shortcut.

## Methods

- Swordplay / Evocation / Slip Past Him remain contextual sentry solutions;
- Carter's Yard Knowledge reveals the economic herb-trade provisions Method.

## Supplies

- Spring Knowledge lets the player spend five minutes to carry water;
- Bellhollow lets the player spend time/resources to carry rations;
- carried stock resets;
- source Knowledge persists.

## Health

- dangerous sentry Methods remain dangerous;
- safe route Knowledge can eliminate that risk only after legitimate Method/capability progression;
- Rest still costs time and Survival drain.

---

# 13. Persistence and reset table

| State | Persists? | Reset behavior |
| --- | --- | --- |
| Hollow Deer Trail POI Knowledge | yes | retained |
| known_hollow_forest_cut | yes | retained |
| Carter's Yard Knowledge | yes | retained |
| herb-trade Method discovery | derived from retained Knowledge | remains known |
| route exact/local familiarity | yes | retained |
| broad Travel Mastery | yes | retained |
| Swordsmanship competence/ceiling | yes | retained |
| quiet-footwork capability | yes | retained |
| Cold Spring Knowledge | yes | retained |
| water_portion inventory | no | resets |
| food_ration inventory | no | resets |
| herbs/gold physical resource stock | existing loop-local semantics | resets per current resource model |
| has_sword / has_better_sword | no | physical equipment reacquired |
| path_open | no | sentry/world reset closes the route |
| sentry_down / sentry_slipped | no | physical sentry returns |
| Health/Hydration/Satiety | no | fresh body per accepted Survival model |
| 48-hour deadline | fixed | returns to ordinary baseline |

No NPC persistent memory is introduced.

---

# 14. Economy and grind review

## 14.1 Dominant strategy audit

### Shortcut

Once known, taking the 600s route is intentionally better than taking the same 900s route.

That is not an unhealthy dominant Method. The meaningful decision happened when the player invested in exploration/verification and retained Knowledge. The game should not force the player to choose a worse road merely to preserve symmetry.

### Water

Filling at the Spring before every short route would be unnecessary busywork.

Because the short compact route drains only about two Hydration before Mastery, the rational player can skip water when the expedition is short.

That is good.

### Food

Bellhollow rations are too expensive in detour time to be the mandatory opening move.

That is good.

### Herb trade

The herb trade must not make gold purchase obsolete.

At 420s/6 herbs it is slower than a coin purchase when gold is already available, but faster than doing a fresh herb sale plus purchase when the player has no gold. The residual 4 gold from the sale route is the counterweight.

## 14.2 Dominated-strategy audit

- Adding a free Hollow food source would dominate Bellhollow provisions and is rejected.
- Adding a Bellhollow water source would reduce the Cold Spring's route value and is rejected for Slice 10.
- Adding a fourth sentry Method would dilute the current three-way choice and is rejected.
- Adding a Tracking Skill solely to authorize one shortcut would create a Skill with no healthy breadth and is rejected.
- Adding another trainer would be content without a new learning problem and is rejected.
- Repeated shortcut verification would be meaningless grind; it is one-time and persistent.
- Repeated POI clicking for currency/XP is rejected.

## 14.3 Repetition must change strategy

The selected content repeats only where repetition has a reason:

- travel repetition increases route familiarity until the existing finite exact endpoint;
- sentry repetition teaches exact encounter Mastery and, where relevant, broad Skill;
- supplies repeat because physical stock resets and preparation is a current-loop choice;
- shortcut discovery does **not** repeat;
- teacher lessons that create persistent capability/ceiling do **not** become currency farming.

---

# 15. Loop-band pacing

These are experience targets, not hard story locks.

## Loops 1–3

Player emphasis:

- survive the sentry;
- discover that death preserves useful learning;
- begin Hollow exploration;
- find Spring/campsite/resource POIs;
- learn that physical sword/supplies reset.

Do not push Bellhollow ration planning into the first minutes.

## Loops 4–8

Player emphasis:

- Hollow exploration reaches game-trail/west-watch/survey depth;
- verify and retain the shortcut;
- discover/learn quiet footwork;
- use Slip Past Him when legitimately earned;
- begin seeing exact route familiarity combine with persistent route Knowledge;
- Bellhollow exploration can reveal the Carter's Yard trade.

This is the main Slice-10 transformation window.

## Loops 9–15

Player emphasis:

- choose direct launch versus Bellhollow provisioning based on expedition length;
- exact/local route familiarity approaches its finite endpoint;
- players who favor Swordplay may hit the self-taught Skill ceiling and use Serah's correction/lesson path;
- supply preparation supports longer tower/camp work rather than opening chores.

## Loops 16+

Slice-10 early-route content should mostly be solved.

The player should not be farming Deer Trail Knowledge, Serah lessons or Carter's Yard reveals for more numbers.

Future Routine Compression may eventually automate solved setup, but Slice 10 must not implement that later subsystem.

---

# 16. Acceptance tests

## Content inventory / hidden information

1. Existing Hollow POIs remain hidden until normal exploration thresholds reveal them.
2. Slice 10 adds no hidden POI denominator or decorative placeholder.
3. Deer Trail Knowledge alone does not create a new Skill.
4. Carter's Yard trade Method is absent before Carter's Yard Knowledge.

## Shortcut discovery

5. Before legitimate game-trail Knowledge, shortcut verification action is unavailable.
6. Verification takes exactly **300s Light**.
7. Cancelling before completion does not persist shortcut Knowledge.
8. Completing it sets persistent shortcut truth once.
9. Repeating it is impossible/unnecessary after completion.
10. Reset retains shortcut Knowledge.

## Shortcut travel

11. Before shortcut truth, Hollow → Forest Path authored base is **900s**.
12. After shortcut truth, resolved authored base is **600s**.
13. Reverse Forest Path → Hollow uses the same 600s known cut.
14. Travel remains Light.
15. Shortcut Knowledge does not set path_open.
16. A fresh loop still requires legitimate sentry resolution before Forest Path becomes reachable.
17. Completing shortcut travel awards the normal Hollow-origin local-route rep exactly once.
18. It awards the normal broad Travel rep exactly once.
19. No shortcut-specific rep ledger is created.
20. Existing 12-rep local-route exact endpoint remains unchanged.
21. Existing effective travel speed applies once to the resolved 600s base.
22. Save/reload preserves shortcut Knowledge without duplicating discovery feedback.

## Sentry preservation

23. Swordplay remains 13,500s base and 95 Health/hour unless changed by its own existing progression.
24. Evocation remains 600s, 6 mana and 95 Health/hour.
25. Slip Past Him remains 660s Moderate and requires both legitimate Method Knowledge and quiet-footwork capability.
26. Shortcut discovery alone reveals no sentry Method.
27. Shortcut discovery alone cannot reach Forest Path.
28. Loop reset restores the physical sentry/path gate.

## Teacher

29. Serah demonstration remains 300s and does not raise competence.
30. Serah ceiling lesson remains 1,800s, raises ceiling to at least 50 and grants zero direct competence.
31. Quiet-footwork remains 900s, persistent capability only, no direct broad Skill grant.
32. Slice 10 introduces no new teacher directory/infrastructure.

## Bellhollow provisions Method

33. Coin purchase remains **300s + 4 gold → 2 rations**.
34. Herb trade is undiscovered before **poi_bellhollow_carters_yard**.
35. Once discovered, herb trade is **420s + 6 herbs → 2 rations**.
36. Insufficient herbs blocks the Method through normal affordability rules.
37. Herb trade grants no gold and no special Skill reward.
38. Both Methods acquire the same physical ration resource.
39. Rations reset next loop; Method Knowledge remains derived from persistent POI Knowledge.

## Supply balance

40. Cold Spring remains the only selected Hollow water source.
41. Fill action remains **300s Light → 2 water portions** using accepted Slice-9 content.
42. Water portion restores the accepted **+40 Hydration**.
43. Food ration restores the accepted **+35 Satiety**.
44. No free Bellhollow water source is added.
45. No free Hollow food source is added.
46. Short bandit-camp route is viable without mandatory ration purchase.

## Survival arithmetic

47. 300s Light shortcut verification costs 0.25 Hydration / 0.1667 Satiety under accepted constants.
48. 600s Light shortcut travel costs 0.50 / 0.3333 before routine use.
49. 660s Moderate slip-past costs 0.6875 / 0.4217.
50. 300s None coin provisions costs 0.1625 / 0.125.
51. 420s None herb trade costs 0.2275 / 0.175.
52. Faster Mastery reduces need consumption only by reducing lived duration; no second metabolism discount exists.
53. Existing Health danger and zero-need Health pressure compose under Slice-8/Slice-9 rules without Slice-10 exceptions.

## Route before/after

54. A fixture with known sword + slip-past + shortcut and zero Mastery produces raw authored launch time **1,920s** to Bandit Camp through Hollow → Forest Path → Camp.
55. Adding Cold Spring fill produces **2,220s**.
56. A coin-provisioning Bellhollow detour produces **4,320s** before Mastery.
57. Route Mastery reduces each applicable travel/action duration through existing curves while preserving the shortcut/base-time distinction.
58. The route UI can identify both familiar route and known shortcut without conflating them.

## Persistence/reset

59. Persistent Knowledge/Skill/Mastery survive.
60. water, rations, Health/Hydration/Satiety and physical sentry state reset.
61. known shortcut does not mint starting supplies.
62. known Carter trade does not mint starting rations.
63. known sword location still requires 60s physical retrieval each loop.

## Deadline

64. doomClock.totalDurationSec remains **172800**.
65. Shortcut, teacher, Method, supply and Mastery progression do not extend the loop.
66. No Slice-11 36-hour or corrected 120-hour deadline state is introduced or leaked.

---

# 17. Implementation constraints for Agent 40

The smallest coherent implementation should prefer current validated content packs.

Do not expand src/content/index.ts with another Slice-10 story patch if repository JSON + a minimal generic TravelEdge extension can represent the content.

Expected content changes are approximately:

- update existing Hollow Deer Trail integration;
- add one one-time shortcut verification action and its event/flag/journal truth;
- author one conditional travel base-time override on the existing Hollow ↔ Forest Path edges;
- extend the existing Bellhollow travel-provisions action with one discovered alternate Method;
- give Carter's Yard Knowledge the Method discovery role;
- update authoring docs for the new conditional travel-edge field if a schema extension is required;
- add deterministic content/engine/E2E tests.

Do not build:

- formal Tracking/Wayfinding solely for this shortcut;
- a generic NPC trainer service;
- a shortcut XP subsystem;
- per-shortcut Mastery;
- a new food/water inventory subsystem;
- a hunting/cooking layer;
- a route-planner optimization engine;
- Routine Compression;
- rescue/ritual/deadline changes.

---

# 18. Slice-11 exclusions

Slice 10 does not implement or plan:

- final Wren/Kestrel rescue completion;
- terminal-coupling prevention;
- failed-salvation reveal;
- precise 36-hour rescue/coupling timing;
- corrected 120-hour catastrophe state;
- Vane's complete Act-1 reveal payload;
- post-rescue recurring routine compression;
- any UI derived from future hidden deadline precision.

The fixed ordinary baseline remains 48 hours.

---

# 19. Cross-discipline reconciliation

## UX

The landed UX handoff is compatible.

This Gameplay handoff supplies its missing values:

- shortcut source: existing Hollow Deer Trail;
- verification: 300s Light;
- route effect: Hollow ↔ Forest Path 900s → 600s authored base;
- shortcut persists as Knowledge;
- local route familiarity stays separately visible/meaningful;
- no map pin cloud is required;
- selected-region “Known here” can show the shortcut and Cold Spring;
- Carter's Yard reveals the herb provisions Method;
- effective resulting time remains primary.

UX's keyboard/touch/accessibility requirements remain presentation authority.

## Story

Story had not landed at the final pre-write refresh.

Gameplay-owned mechanics are complete without it.

Agent 00 should reconcile two Story-owned details if/when 10-story.md lands:

1. **Deer Trail wording/gate.** Gameplay does not create Tracking/Wayfinding in Slice 10. Story may:
   - allow the already-revealed trail to be verified through careful repeated observation; or
   - require full Hollow survey in addition to the POI before verification.
   It must not force a whole new formal Skill merely to preserve old placeholder text.

2. **Carter's Yard fiction.** The exact person/reason that makes herb-for-provisions barter believable is Story-owned. Mechanics remain 420s + 6 herbs → 2 rations, discovered from legitimate Carter's Yard Knowledge unless Agent 00 moves the same Method discovery to a better existing Bellhollow POI for narrative consistency.

These are reconciliation points, not Gameplay blockers.

## Slice 9

The latest inspected Slice-9 candidate is not accepted and currently has a failing static/content check.

Its source balance values match the merged Slice-9 Gameplay contract used above, but the current candidate had not yet completed the whole accepted content vertical slice at earlier inspection points and its HEAD was moving during planning.

Agent 00 must refresh the final accepted exact Slice-9 implementation before declaring Slice 10 implementation-ready.

If accepted values differ, update the arithmetic in sections 9–16. Do not silently preserve stale calculations.

---

# 20. Gameplay readiness verdict

No Gameplay-owned design decision remains open.

Slice 10 should make two existing discoveries matter rather than create a pile of new systems:

- **Deer Trail → persistent 900s-to-600s Hollow/Forest route shortcut**, with route Mastery remaining separate;
- **Carter's Yard → 420s / 6-herb alternate provisions Method**, preserving the existing 300s / 4-gold Method.

Everything else is deliberately composed from shipped/approved systems:

- known sword retrieval;
- Serah instruction;
- sentry Methods;
- exact and broad Mastery;
- Cold Spring;
- rations;
- Health;
- Hydration;
- Satiety;
- the fixed 48-hour loop.

The result is a Hollow that becomes a launch route because the player **knows more, chooses better Methods, prepares intentionally and executes familiar work faster** — not because the loop got longer or a generic stat erased the route.

**GAMEPLAY READY**
