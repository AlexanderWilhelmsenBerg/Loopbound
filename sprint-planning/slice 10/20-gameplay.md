# Slice 10 — Gameplay Mechanics & Balance handoff

**Owner:** Agent 20 — Gameplay Mechanics & Balance  
**Mode:** Slice-10 wider Hollow/Bellhollow content planning  
**Status:** Gameplay contract complete; planning only

## Reviewed repository state

This handoff is grounded in current Forgejo state rather than remembered project state.

- Repository: alexander/Loopbound.
- Reviewed main: **e82f1307582f713afa859044b4bbfcfb3cada856**.
- Shared Slice-10 planning PR: **#11 — Plan Slice 10 wider Hollow and Bellhollow content**.
- Slice-8 Health is merged.
- Slice-9 planning is merged.
- Latest inspected Slice-9 implementation candidate during numerical review was PR #12 at **b3a352c5c5423b80759a5105e3a883807fdeb70c**. Its source already carried the approved Survival balance constants, but it was not independently accepted at that point and its Forgejo static/content check was failing.
- Slice-10 UX is present and ends **UX READY**.
- Slice-10 Story landed in parallel at commit **dc29f2a678297b7b0a55a392eb6b1bc887a74f41** and ends **STORY READY**.
- This Gameplay handoff was revised after reading the landed Story file. The final mechanics below deliberately align with Story's Back Lanes shortcut, Maren treatment, no-new-teacher and no-new-Method decisions.

Also reviewed:

- AGENTS.md completely;
- .claude/agents/gameplay.md;
- CONTENT_AUTHORING.md;
- CI_CHECKS.md;
- plan.md, especially Slice 10 and Act-1 acceptance;
- current Hollow, Bellhollow, Forest Path, sentry, Serah, resource and travel content;
- current exact/broad Mastery and local-route familiarity implementation;
- merged Slice-9 Gameplay/integration contracts and current Slice-9 Survival candidate;
- sprint-planning/slice 10/00-input.md;
- sprint-planning/slice 10/10-story.md;
- sprint-planning/slice 10/30-ux.md.

No implementation, Slice-9 implementation change or merge belongs in this handoff.

---

# 1. Gameplay objective

Slice 10 should prove that existing systems combine.

The target player experience is:

**uncertain Hollow**
→ discover useful places
→ remember where physical preparation comes from
→ learn an appropriate Method for the sentry
→ learn Bellhollow well enough that community help no longer costs a full naive village crossing
→ repeat familiar travel faster through existing Mastery
→ choose whether water, food, treatment or instruction justify a detour
→ launch farther with more of the 48-hour loop intact.

The smallest healthy package does **not** need:

- a new formal Skill;
- a new teacher;
- a new supply resource;
- a second water source;
- a new sentry Method;
- a hunting/cooking system;
- a trainer infrastructure layer;
- a shortcut progression meter.

Slice 10 should make already-authored places and people combine rather than add a checklist of unrelated mechanics.

---

# 2. Production inventory and gaps

## 2.1 Hollow already has enough POIs

Current Hollow exploration already supplies the relevant route pieces:

| Milestone | Existing production role | Slice-10 use |
| --- | --- | --- |
| 15% — Cold Spring | persistent place Knowledge | Slice-9 water source; preparation |
| 25% — Storm Deadfall | wood access | unchanged |
| 35% — Herb Banks | herb access | resource input for Maren treatment |
| 45% — Old Hunter's Campsite | first sword discovery and later known retrieval | preparation compression |
| 60% — Deer Trail | unresolved Tracking-shaped observation | **deferred**; no new Skill just to activate it |
| 75% — Shrine Stones | long-range mystery | deferred |
| 90% — Western Watch Route | discovers sentry timing/coverage | existing Slip Past Him Method discovery |
| 100% — Hollow Surveyed | retained survey completion | unchanged |

The Hollow does not need another POI ID.

## 2.2 Bellhollow already has the right community ingredients

Current Bellhollow includes:

- Serah Rook and the existing Swordsmanship/quiet-footwork instruction;
- Maren;
- Poll;
- Sema/glyph study;
- market/provisions fiction;
- Back Lanes at 20%;
- Bell Loft at 45%;
- Carter's Yard at 70%.

The gap is not “more NPCs.” The gap is that Bellhollow's ordinary community knowledge should alter route and recovery decisions.

Story correctly selects:

- **Back Lanes** as the one explicit shortcut;
- **Maren** as one ordinary Health/community interaction;
- no new teacher;
- no new alternate Method.

Gameplay accepts that shape.

## 2.3 Systems with only one production proof

At the reviewed repository state:

- **Formal broad Skill:** Swordsmanship is the only production Skill.
- **Skill-ceiling instruction:** Serah's measure-and-recovery lesson is the only production ceiling raise.
- **Capability instruction:** Serah's quiet-footwork lesson is the main production example.
- **Contextually discovered alternate Method:** west-sentry Slip Past Him is the mature production proof.
- **Health recovery:** Rest and tend yourself is the only production recovery action before Slice 10.
- **Knowledge → physical retrieval compression:** the campsite sword is the strongest production proof: 900s first scavenge → 60s later retrieval.
- **Survival supplies:** Slice 9 introduces the first water/ration examples.
- **Knowledge-gated route shortcut:** none exists in production; travel familiarity speeds known departures, but retained POI Knowledge does not currently alter an authored edge.
- **Place-based external Health recovery:** none exists; self-treatment is the only current recovery source.

Slice 10 should spend its design budget on the last two gaps.

---

# 3. Minimal selected vertical slice

Gameplay selects the same minimal Story package:

1. **Promote existing Bellhollow Back Lanes Knowledge into the first explicit route shortcut.**
   - No new POI.
   - No new route Skill.
   - No verification grind.
   - Back Lanes Knowledge resolves Bellhollow-connected travel **600 seconds faster at authored base time**.
   - Existing route Mastery applies after that resolved base is chosen.

2. **Add one Maren treatment action in Bellhollow.**
   - **600s None**.
   - **4 herbs**.
   - **restore 30 Health**.
   - Repeatable while injured and affordable.
   - No Skill, no Mastery, no new medicine resource.
   - It competes with Hollow self-treatment through geography and resource cost.

3. **Reuse existing Slice-9 supplies unchanged.**
   - Cold Spring water in the Hollow.
   - Bellhollow travel provisions for food.
   - No second water source and no free Hollow food.

4. **Reuse existing sentry Methods unchanged.**
   - Swordplay.
   - Evocation.
   - Slip Past Him.
   - No fourth Method.

5. **Reuse Serah unchanged.**
   - Existing ceiling lesson and quiet-footwork capability already prove the instruction model.
   - No new teacher.

This adds:

- **0 new regions**;
- **0 new POI ids**;
- **0 new formal Skills**;
- **0 new teachers**;
- **0 new ActionMethods**;
- **0 new supply resource types**;
- **1 new community Treat action**;
- **1 small generic conditional travel-edge authoring capability**, only because the current TravelEdge schema cannot express retained Knowledge changing base travel time.

---

# 4. Fixed 48-hour time economy

The ordinary loop remains:

**172,800 in-loop seconds = 48 hours.**

No Slice-10 mechanic changes that value.

## 4.1 New Slice-10 values

| Content | Time | % of 48h | Exertion | Resource/effect |
| --- | ---: | ---: | --- | --- |
| Maren treats wounds | **600s / 10m** | **0.347%** | None | **4 herbs → +30 Health** |
| Back Lanes saving per applicable crossing | **600s / 10m saved** | **0.347% reclaimed** | travel remains Light | persistent Knowledge only |

## 4.2 Existing values intentionally combined

| Existing content | Base time / cost |
| --- | --- |
| First campsite sword scavenge | 900s |
| Known campsite sword retrieval | 60s |
| Cold Spring fill | Slice-9 contract: 300s Light → 2 water portions |
| Hollow ↔ Bellhollow | 1,500s Light before Back Lanes |
| Bellhollow ↔ Forest Path | 1,200s Light before Back Lanes |
| Hollow ↔ Forest Path | 900s Light |
| Forest Path ↔ Bandit Camp | 600s Light |
| Serah quiet-footwork lesson | 900s Moderate |
| Serah Swordsmanship demonstration | 300s Moderate |
| Serah ceiling lesson | 1,800s Moderate; ceiling → at least 50; competence unchanged |
| Sentry Swordplay | 13,500s Extreme base; 95 Health/hour danger |
| Sentry Evocation | 600s Heavy; 6 mana; 95 Health/hour danger |
| Sentry Slip Past Him | 660s Moderate; no authored Health danger |
| Bellhollow provisions | Slice-9 contract: 300s None + 4 gold → 2 rations |
| Sell herbs | 300s None + 10 herbs → 8 gold |
| Hollow self-treatment | 1,800s None → +20 Health |

---

# 5. Bellhollow Back Lanes shortcut

## 5.1 Discovery requirement

Use existing persistent Journal Knowledge:

**poi_bellhollow_back_lanes**

The shortcut is discovered through ordinary Bellhollow exploration at the existing 20% milestone.

There is no second “verify shortcut” action.

That is not a free click reward: reaching the milestone already costs lived Bellhollow exploration time and the retained fact is the payoff.

Before the POI is known:

- travel uses current authored base times;
- there is no “shortcut known” state in normal UI.

After the POI is known:

- relevant Bellhollow crossings resolve to their shortcut base;
- UX can truthfully explain **Known shortcut** separately from route familiarity.

## 5.2 Exact travel effect

Story's existing Journal prose promises that the lanes cut “a good ten minutes off any crossing.”

Gameplay accepts that exact promise:

**600 seconds saved from every existing travel edge whose journey plausibly includes the Bellhollow village crossing.**

For the current graph:

| Edge | Before | After Back Lanes |
| --- | ---: | ---: |
| Hollow → Bellhollow | 1,500s | **900s** |
| Bellhollow → Hollow | 1,500s | **900s** |
| Bellhollow → Forest Path | 1,200s | **600s** |
| Forest Path → Bellhollow | 1,200s | **600s** |

All remain:

- category Travel;
- exertion Light;
- physical travel;
- subject to normal reachability/gating;
- subject to normal route Mastery after the base is resolved.

No unrelated forest/camp/tower edge is changed.

## 5.3 Persistent truth and reset

The persistent truth is the existing Back Lanes Journal Knowledge.

No new persistent state is required if the conditional edge can directly test that topic.

After death/reset:

- the protagonist still knows the Back Lanes;
- current location resets normally;
- NPCs/world state reset normally;
- no travel is auto-completed;
- no supply is minted.

The shortcut represents remembered geography, not a physical gate left open across loops.

## 5.4 Minimal authoring seam

Current TravelEdge authoring has only fixed baseTimeCostSec and cannot express retained Knowledge changing the edge's base.

Slice 10 therefore justifies one small reusable content extension if Agent 40 confirms there is no existing equivalent:

> an optional **single conditional base-time override** on TravelEdge, evaluated through normal content Conditions.

Binding semantics:

- normal authored base remains the fallback;
- when the Back Lanes Journal condition is true, use the reduced base above;
- pass the resolved base into the existing effectiveTravelTimeSec path;
- leave category/exertion/persistence unchanged.

Do **not** create:

- a Shortcut engine;
- a shortcut XP bar;
- per-shortcut Mastery;
- fake intermediate regions;
- fake teleport actions;
- Bellhollow-specific engine branching.

If an existing generic content representation can express the same rule, use it instead of extending the schema.

## 5.5 Mastery interaction

Shortcut Knowledge and route familiarity are separate.

Current route familiarity is origin-local:

**rep_travel_<originRegionId>**

and completed travel also advances broad Travel familiarity.

Preserve that model:

- learning Back Lanes grants **zero** route reps;
- discovering the POI does not reset reps;
- completed shortcut travel grants exactly the same origin-local rep as normal travel;
- broad Travel gains its normal amount exactly once;
- the current 12-rep exact/local hard cap remains unchanged;
- no rep_shortcut_* ledger exists;
- resolved shortcut base is multiplied by route Mastery once.

Illustrative current-curve example with 12 local departures and only the resulting 3.0 broad Travel reps:

- local exact route factor ≈ **3.331×**;
- broad Travel factor ≈ **1.209×**;
- combined ≈ **4.027×**.

For Bellhollow → Forest Path:

- old 1,200s edge ≈ **298.0s**;
- known 600s shortcut ≈ **149.0s**.

For Bellhollow → Hollow:

- old 1,500s edge ≈ **372.5s**;
- known 900s shortcut ≈ **223.5s**.

The shortcut remains meaningful at high familiarity without becoming another progression meter.

---

# 6. Maren treatment mechanics

## 6.1 Action contract

Provisional action id from Story:

**act_maren_treat_wounds**

Binding Gameplay values:

- region: village_bellhollow;
- category: **Treat**;
- exertion: **None**;
- visible/usable while Health is below 100;
- duration: **600 seconds**;
- cost: **4 herbs**;
- grant: **restore 30 Health**, clamped to 100;
- repeatable: **true** while injured and affordable;
- no broad Skill progress;
- no exact/broad Mastery reward;
- no new medicine resource;
- no persistent treatment completion;
- physical treatment and herb expenditure reset with the loop normally.

Maren is a community service, not a teacher.

## 6.2 Why 600s / 4 herbs / +30 Health

Existing Hollow self-treatment is:

- 1,800s;
- None;
- +20 Health;
- no resource cost.

Maren is deliberately more time-efficient **once the player is already in Bellhollow**, but it costs a useful resource and location time.

This creates three healthy states:

### Small injury, no other Bellhollow reason

For damage of 20 or less:

- self-treatment: 30 minutes, no herbs;
- a dedicated Bellhollow trip is not worth it.

Self-treatment remains useful.

### Moderate injury, Bellhollow already useful

If the player is already visiting for provisions/instruction:

- Maren adds only 10 minutes and 4 herbs;
- +30 Health is meaningfully better route recovery.

Bellhollow gains community value.

### Dedicated treatment trip

With Back Lanes known:

- Hollow → Bellhollow: 900s;
- Maren: 600s;
- Bellhollow → Hollow: 900s;
- total: **2,400s = 40 minutes** + 4 herbs for +30 Health.

Without Back Lanes:

- 1,500 + 600 + 1,500 = **3,600s = 60 minutes** + 4 herbs.

Compare Hollow Rest:

- one rest: 1,800s → +20;
- two rests: 3,600s → +40.

A dedicated Maren trip therefore does not erase self-treatment:

- with no shortcut, two rests give more Health for the same time and no herbs;
- with shortcut, Maren is faster for a moderate amount but gives less total recovery and costs herbs;
- if Bellhollow already serves another purpose, Maren becomes efficient by combining errands, which is exactly the Slice-10 goal.

## 6.3 Resource opportunity cost

Known Herb Banks support:

- gather 6 herbs in the existing 240s gather action after discovery.

Four herbs are therefore significant but not punitive.

They also have market opportunity cost:

- 10 herbs → 8 gold in 300s.

Maren treatment consumes half a market batch's order of magnitude rather than inventing a new medicine currency.

Do not add a gold payment option in Slice 10. One treatment Method is enough.

## 6.4 No sentry exploit

Maren cannot trivialize the dangerous Swordplay action.

The sentry fight is committed/continuous danger; the player cannot leave mid-action, receive treatment and resume the same physical attempt.

Maren is recovery **between** problems.

Evocation may leave manageable injury, creating a real choice:

- spend time resting;
- detour to Maren if Bellhollow has other value;
- continue injured;
- reset.

Slip Past Him remains the safe learned route if its Knowledge/capability prerequisites are met.

---

# 7. Teachers and Skill

## 7.1 No new teacher

Gameplay agrees with Story: **no additional Slice-10 teacher**.

Reason:

- only one formal Skill currently exists;
- Serah already proves the intended Skill-ceiling pattern;
- Serah already proves separate capability instruction;
- adding another instructor before another healthy broad Skill exists would create trainer-menu pressure.

Maren treatment is explicitly **not** First Aid curriculum.

Poll, Sema, Maren and Toren do not gain new formal curricula in this slice.

## 7.2 Existing Serah contract remains unchanged

### Swordsmanship demonstration

- source known;
- Swordsmanship at least 25;
- at current ceiling;
- ceiling below 50;
- **300s Moderate**;
- no direct competence.

### Measure and recovery lesson

- demonstration complete;
- **1,800s Moderate**;
- **0 gold**;
- **0 Mastery**;
- raises Swordsmanship learning ceiling to at least **50**;
- competence unchanged;
- later practice still required.

### Quiet footwork

- **900s Moderate**;
- **0 gold**;
- **0 Mastery**;
- persistent capability flag;
- no direct broad Swordsmanship grant.

This one NPC already demonstrates two instruction shapes without becoming a shop.

---

# 8. Alternate Methods

Gameplay selects **no new Slice-10 ActionMethod**.

The production proof already exists at the west sentry:

| Method | Strategic identity |
| --- | --- |
| Swordplay | dangerous, long, exact encounter + Swordsmanship learning path |
| Evocation | fast, mana-gated magical bypass with Health risk |
| Slip Past Him | safe route-knowledge/capability solution |

Slip Past Him already proves the complete Method contract:

- authored existence is not protagonist Knowledge;
- Western Watch Route reveals the approach;
- quiet footwork separately provides capability;
- discovery and capability do not grant one another;
- known-but-unavailable can be shown truthfully;
- current-loop sentry state still resets.

A fourth Method would add list length, not a new decision.

---

# 9. Sentry relevance

The sentry remains the opening graduation wall.

Back Lanes do **not**:

- set path_open;
- set sentry_down;
- reveal a sentry Method;
- create a Hollow → Forest bypass;
- change the sentry's Health danger.

The shortcut only makes Bellhollow-connected travel cheaper.

Current sentry Methods remain:

- Swordplay: **13,500s Extreme**, 95 Health/hour;
- Evocation: **600s Heavy**, 6 mana, 95 Health/hour;
- Slip Past Him: **660s Moderate**, no authored Health danger, requires legitimate west-watch Knowledge + quiet-footwork capability.

Once Slip Past Him is known and executable, Swordplay may cease to be the best route utility. That is healthy time-loop progression. Swordplay remains a transferable Skill-development path rather than a mandatory forever-toll.

---

# 10. Supplies and economy

## 10.1 Accepted/current Slice-9 constants

The latest inspected Slice-9 source matches the merged contract:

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

Agent 00 must refresh the exact accepted Slice-9 HEAD. If acceptance changes a value, update all Slice-10 arithmetic instead of preserving stale numbers.

## 10.2 Water

No new water source.

Use Cold Spring:

- persistent source Knowledge from poi_hollow_spring;
- **300s Light** fill;
- **2 water portions**;
- **+40 Hydration** per portion under the approved Slice-9 contract;
- water stock is loop-local.

This keeps the Hollow as the efficient water-preparation node.

## 10.3 Food

No free Hollow food source.

Use ordinary Bellhollow travel provisions:

- **300s None**;
- **4 gold**;
- **2 food rations**;
- **+35 Satiety** each under the approved Slice-9 contract;
- ration stock is loop-local.

Back Lanes make reaching/leaving the village cheaper after exploration; they do not reduce the gold cost.

## 10.4 Why this does not trivialize Survival

A short camp launch should not require supplies.

That is intentional.

Supplies matter when the player expects:

- a longer tower expedition;
- several route legs;
- study/training;
- recovery detours;
- a damaged/depleted body continuing rather than resetting.

Cold Spring is cheap preparation at the starting node.

Bellhollow food still costs:

- route time;
- 4 gold;
- purchase time.

No public-well gameplay is added in Slice 10.

No free food is added to the Hollow.

---

# 11. Survival arithmetic

All values below use the approved/current Slice-9 rates.

## 11.1 Back Lanes

Every 600 seconds of Light travel removed saves:

- **0.50 Hydration**;
- **0.3333 Satiety**.

This is not a special Survival bonus. It is simply less lived travel time.

### Hollow ↔ Bellhollow

Before:

- 1,500s Light;
- Hydration loss 1.25;
- Satiety loss 0.8333.

After:

- 900s Light;
- Hydration loss 0.75;
- Satiety loss 0.50.

### Bellhollow ↔ Forest Path

Before:

- 1,200s Light;
- Hydration loss 1.00;
- Satiety loss 0.6667.

After:

- 600s Light;
- Hydration loss 0.50;
- Satiety loss 0.3333.

## 11.2 Maren treatment

600s None:

- Hydration loss: **0.325**;
- Satiety loss: **0.25**;
- Health restored: **30**;
- herbs consumed: **4**.

Compare self-treatment:

1,800s None:

- Hydration loss: **0.975**;
- Satiety loss: **0.75**;
- Health restored: **20**;
- no herbs.

Maren is better treatment efficiency but has geography and resource cost.

## 11.3 Existing sentry examples

Slip Past Him — 660s Moderate:

- Hydration loss: **0.6875**;
- Satiety loss: **0.4217**;
- authored Health danger: 0.

Evocation — 600s Heavy:

- Hydration loss: **0.80**;
- Satiety loss: **0.45**;
- Health danger at 95/hour: about **15.83 Health** if it runs the full 600s.

Swordplay remains far more dangerous and is not made safe by provisioning.

---

# 12. Expected route compression

## 12.1 First uncertain route

The opening route is intentionally inefficient and dangerous:

- useful Hollow POIs are not yet known;
- the first sword scavenge costs 900s;
- the west sentry is unsolved;
- Swordplay starts at 13,500s Extreme and 95 Health/hour;
- Bellhollow is physically reachable but not yet known as an optimized multi-purpose detour;
- Back Lanes are unknown;
- carried supplies reset.

The player is expected to learn rather than brute-force a perfect first loop.

## 12.2 Learned direct launch

After the relevant existing Knowledge but without a Bellhollow errand:

- known sword retrieval: **60s**;
- Slip Past Him: **660s**;
- Hollow → Forest Path: **900s**;
- Forest Path → Bandit Camp: **600s**.

Raw authored total before Mastery:

**2,220s = 37 minutes = 1.285% of the 48-hour loop.**

Raw need drain:

- Hydration ≈ **1.99**;
- Satiety ≈ **1.29**.

This route is short enough that supplies are not mandatory.

That is good.

## 12.3 Learned direct launch with water prep

Add Cold Spring fill:

- +300s.

Total:

**2,520s = 42 minutes = 1.458% of the loop.**

The immediate route still does not consume enough Hydration to need the water. The player is carrying it for the expedition **after** the camp.

That is preparation, not a tax.

## 12.4 Bellhollow provisioning route before Back Lanes

With known sword + slip-past, then Bellhollow provisions:

- known sword: 60s;
- slip sentry: 660s;
- Hollow → Bellhollow: 1,500s;
- buy provisions: 300s;
- Bellhollow → Forest Path: 1,200s;
- Forest Path → Camp: 600s.

Total:

**4,320s = 72 minutes = 2.50% of the loop.**

Compared with direct 37-minute launch:

- Bellhollow provisions cost **35 extra raw minutes** plus 4 gold.

## 12.5 Bellhollow provisioning route after Back Lanes

Same route, with Back Lanes known:

- known sword: 60s;
- slip sentry: 660s;
- Hollow → Bellhollow: **900s**;
- buy provisions: 300s;
- Bellhollow → Forest Path: **600s**;
- Forest Path → Camp: 600s.

Total:

**3,120s = 52 minutes = 1.806% of the loop.**

Compared with direct 37-minute launch:

- food detour now costs **15 extra raw minutes** plus 4 gold;
- Back Lanes reclaimed exactly **20 minutes** on this two-crossing route.

Raw need drain:

- Hydration ≈ **2.65**;
- Satiety ≈ **1.75**.

This is the desired route choice:

> Is 15 minutes + 4 gold worth two carried rations for what I plan to do after the camp?

For a short camp trip, usually no.

For a long tower expedition, often yes.

## 12.6 Combined Bellhollow errand

If the player is injured and also wants rations:

add Maren:

- +600s;
- +4 herbs;
- +30 Health.

Total from the route above:

**3,720s = 62 minutes = 2.153% of the loop.**

This is why Maren belongs in Slice 10: the village becomes efficient by **combining errands**, not because one service is individually mandatory.

## 12.7 Mastery on top

All authored route figures above are pre-Mastery.

Existing local route familiarity and broad Travel familiarity then shorten lived travel.

Existing exact/action Mastery shortens eligible repeated actions.

Knowledge and Mastery therefore stack in the intended order:

1. Knowledge selects a better route/base.
2. Mastery makes executing that known route faster.
3. Reduced lived time naturally lowers Survival drain.
4. Nothing extends the loop.

---

# 13. What each system proves

## Knowledge

- Spring: where water is.
- Campsite: where the sword physically will be.
- West Watch: what sentry approach exists.
- Back Lanes: how to cross Bellhollow efficiently.

## Exact/local Mastery

- repeated departures become faster;
- exact sentry/action execution becomes faster;
- finite exact endpoint remains meaningful.

## Broad Mastery

- Travel familiarity transfers modestly across departures;
- Combat/Stealth groups remain execution familiarity rather than Skills.

## Skill

- Swordsmanship still improves broad execution on Swordplay;
- self-teaching ceiling still creates the Serah problem;
- no fake Tracking/First Aid Skill is added.

## Methods

- existing sentry Methods remain the contextual solution proof;
- Slice 10 does not create a global Method catalogue.

## Teachers

- Serah ceiling instruction raises potential rather than competence;
- quiet footwork grants a capability rather than a broad Skill level;
- no trainer infrastructure appears.

## Health

- dangerous sentry approaches injure/kill;
- self-treatment is slow and free;
- Maren is quicker but requires geography + herbs;
- safe learned route choice can avoid damage entirely.

## Hydration/Satiety

- longer routes cost more because of lived time and exertion;
- shortcuts reduce needs only by reducing travel time;
- water/rations are preparation choices, not opening chores.

## Resources/economy

- herbs now compete between market value and treatment;
- gold still buys rations;
- no economy overhaul is introduced.

---

# 14. Persistence and reset

| State | Persists? | Reset semantics |
| --- | --- | --- |
| Cold Spring Knowledge | yes | retained |
| water portions | no | physical stock resets |
| campsite/sword-location Knowledge | yes | retained |
| sword possession | no | reacquire physically |
| Western Watch Knowledge | yes | retained |
| quiet-footwork capability | yes | retained |
| sentry_down / sentry_slipped / path_open | no | physical world resets |
| Back Lanes Knowledge | yes | retained |
| Back Lanes conditional travel effect | derived from retained Knowledge | available next loop, but travel still physical |
| route familiarity | yes | retained |
| broad Travel Mastery | yes | retained |
| Swordsmanship competence/ceiling | yes | retained |
| Health/Hydration/Satiety | no | fresh body resets |
| herbs/gold/rations | current physical resource semantics | reset per existing loop-local model |
| Maren treatment performed | no | Maren/current wound reset |
| NPC memory | no new persistence | NPCs experience each loop fresh |
| 48-hour baseline | fixed | unchanged |

No persistent NPC memory is introduced.

---

# 15. Economy, dominance and grind audit

## 15.1 Back Lanes

Once known, the shorter crossing is intentionally better.

That is not a bad dominant Method because the meaningful decision is the earlier exploration investment. The game should not make the player choose a worse road merely to preserve symmetry.

The shortcut does **not** bypass the sentry or remove the cost of Bellhollow.

## 15.2 Maren versus self-treatment

### Self-treatment dominates when:

- injury is small;
- the player has no other Bellhollow reason;
- herbs are scarce;
- Back Lanes are not known.

### Maren becomes attractive when:

- injury is moderate;
- Bellhollow is already on the route;
- the player wants provisions/instruction too;
- Back Lanes are known;
- time matters more than herbs.

Neither option globally dominates.

## 15.3 Supplies

Water before every 37-minute camp trip would be unnecessary busywork.

Food before every camp trip remains unnecessary even after Back Lanes.

That is deliberate. Survival should create preparation decisions for **long routes**, not demand three chores at loop start.

## 15.4 Rejected dominated additions

- Free Hollow food would undercut Bellhollow provisions.
- Bellhollow water in this slice would weaken the Cold Spring's identity.
- A fourth sentry Method would dilute the current three approaches.
- A Tracking Skill only for one shortcut would have no healthy breadth.
- A First Aid Skill only for Maren treatment would turn a community action into trainer scaffolding.
- Another teacher would push Bellhollow toward a trainer menu.
- Repeated shortcut verification would be meaningless grind.
- Currency/XP for re-clicking POIs is rejected.

## 15.5 Repetition must reveal, shorten or enable

Healthy repetition in this package:

- travel repetition improves finite local familiarity;
- sentry repetition teaches exact encounter familiarity and relevant Skill;
- supplies repeat because physical stock resets;
- Maren can repeat because physical wounds and herbs reset;
- exploration Knowledge itself does not need to be rediscovered;
- teacher ceiling/capability lessons do not become farmable XP.

---

# 16. Loop-band pacing

These are experience targets, not hard story locks.

## Loops 1–3

Player emphasis:

- survive/learn from the sentry;
- begin Hollow exploration;
- find Spring/campsite/resource POIs;
- learn physical sword/supplies reset;
- use self-treatment when necessary.

Do not require Bellhollow provision optimization immediately.

## Loops 4–8

Player emphasis:

- West Watch and quiet-footwork combine into Slip Past Him when legitimately earned;
- Bellhollow exploration reveals Back Lanes;
- travel starts to feel materially cheaper from both Knowledge and Mastery;
- Maren becomes a route choice when injury and village errands coincide;
- the player starts deciding which preparation steps to skip.

This is the main Slice-10 transformation window.

## Loops 9–15

Player emphasis:

- choose direct launch versus Bellhollow multi-purpose detour based on expedition length/injury;
- local route familiarity approaches its finite endpoint;
- Swordplay-focused players may use Serah's ceiling path;
- supplies support longer camp/tower work rather than opening maintenance.

## Loops 16+

The opening route should mostly be solved.

The player should not be farming Back Lanes Knowledge, Serah lessons or Maren interactions for new permanent numbers.

Future Routine Compression may later automate solved setup, but Slice 10 does not implement it.

---

# 17. Acceptance tests

## Production inventory / hidden information

1. No new Slice-10 POI id is required.
2. Back Lanes remain absent before legitimate Bellhollow exploration reveals them.
3. Deer Trail remains deferred and does not silently grant a new Skill/shortcut.
4. Bell Loft and Carter's Yard are not forced to acquire mechanics merely to fill a checklist.
5. No hidden POI denominator/count is introduced.

## Back Lanes discovery and persistence

6. At existing Bellhollow 20% exploration, poi_bellhollow_back_lanes is legitimately learned.
7. The retained Journal Knowledge survives reset.
8. No separate shortcut flag is needed if the travel condition can test the Journal topic.
9. Reset does not auto-travel the player or alter NPC memory.
10. Back Lanes discovery grants zero route reps and zero Skill progress.

## Back Lanes travel values

11. Hollow → Bellhollow is **1,500s** before Knowledge and **900s** after.
12. Bellhollow → Hollow is **1,500s** before and **900s** after.
13. Bellhollow → Forest Path is **1,200s** before and **600s** after.
14. Forest Path → Bellhollow is **1,200s** before and **600s** after.
15. Unrelated Hollow → Forest Path remains **900s** authored base.
16. Unrelated Forest Path → Bandit Camp remains **600s**.
17. All affected edges remain Light travel.
18. Normal reachability rules still apply.
19. Back Lanes do not set path_open or sentry_down.

## Mastery composition

20. Shortcut travel awards the normal origin-local route repetition exactly once.
21. It awards normal broad Travel progress exactly once.
22. No shortcut-specific repetition ledger is created.
23. Existing local-route exact hard cap remains 12.
24. Conditional base resolution happens before effective travel Mastery.
25. Mastery applies once; no double multiplication.
26. UI can truthfully distinguish **Known shortcut** from **Familiar route**.

## Maren treatment

27. Maren treatment is visible/usable only while injured and affordable.
28. Duration is exactly **600s**.
29. Exertion is **None**.
30. Cost is exactly **4 herbs**.
31. Health restoration is exactly **30**, clamped to 100.
32. Treatment can repeat while injured and affordable.
33. It grants zero Skill progress.
34. It grants zero exact/broad Mastery.
35. It creates no persistent “treated” progression.
36. Insufficient herbs blocks treatment truthfully.
37. Reset restores Maren/current physical state normally.

## Self-treatment preservation

38. Hollow Rest remains **1,800s None → +20 Health**.
39. Without Back Lanes, dedicated Maren round trip is 3,600s + 4 herbs → +30, so Rest remains competitive.
40. With Back Lanes, dedicated Maren round trip is 2,400s + 4 herbs → +30; one Rest is still better for small injuries and no-resource recovery.
41. Maren cannot be used mid-committed sentry attempt.
42. No new medicine resource/First Aid Skill is introduced.

## Sentry

43. Swordplay remains 13,500s Extreme / 95 Health per hour before its own progression.
44. Evocation remains 600s Heavy / 6 mana / 95 Health per hour.
45. Slip Past Him remains 660s Moderate and requires legitimate west-watch Knowledge + quiet footwork.
46. Back Lanes reveal no sentry Method.
47. Maren grants no sentry capability.
48. Loop reset restores the physical sentry/path state.

## Teacher

49. Serah demonstration remains 300s and grants no competence.
50. Serah ceiling lesson remains 1,800s and raises ceiling to at least 50 with zero direct competence.
51. Quiet footwork remains 900s persistent capability instruction with no broad Skill grant.
52. Slice 10 introduces no additional teacher/curriculum infrastructure.

## Supplies

53. Cold Spring remains the selected Hollow water source.
54. Fill remains **300s Light → 2 water portions** using accepted Slice-9 content.
55. Each water portion restores accepted **+40 Hydration**.
56. Bellhollow provisions remain **300s None + 4 gold → 2 rations**.
57. Each ration restores accepted **+35 Satiety**.
58. No Bellhollow public-well gameplay is added.
59. No free Hollow food source is added.
60. Short camp route is viable without mandatory ration purchase.

## Survival arithmetic

61. Every 600s Light saved by Back Lanes saves 0.50 Hydration / 0.3333 Satiety under accepted constants.
62. 600s None Maren treatment costs 0.325 Hydration / 0.25 Satiety.
63. 660s Moderate slip-past costs 0.6875 / 0.4217.
64. 300s None provisions purchase costs 0.1625 / 0.125.
65. Faster Mastery reduces needs only by reducing lived duration.
66. No second metabolism/shortcut Survival discount exists.
67. Existing Health danger and zero-need Health pressure compose normally.

## Route before/after

68. Known-sword + slip direct Camp route with zero Mastery is **2,220s**.
69. Adding Cold Spring fill makes it **2,520s**.
70. Bellhollow provisions route before Back Lanes is **4,320s**.
71. Same provisioning route after Back Lanes is **3,120s**.
72. Back Lanes therefore reclaim **1,200s / 20m** on that route because two village crossings use the known shortcut.
73. Adding Maren treatment to that post-shortcut provisioning route makes it **3,720s** and costs 4 herbs while restoring 30 Health.
74. Route/action Mastery further compresses lived time through existing curves without changing authored Knowledge distinctions.

## Persistence/reset

75. Spring/campsite/west-watch/back-lanes Knowledge persists.
76. Skill/Mastery persist.
77. water/rations/Health/Hydration/Satiety/current wounds reset.
78. sword possession resets but its location remains known.
79. sentry/path state resets.
80. Maren does not remember prior-loop treatment.
81. shortcut Knowledge does not mint supplies or physical route completion.

## Deadline

82. doomClock.totalDurationSec remains **172800**.
83. Knowledge, Mastery, Skill, teacher, treatment, shortcut and supplies do not extend the loop.
84. No Slice-11 36-hour/corrected-120-hour state is introduced or leaked.

---

# 18. Implementation constraints for Agent 40

Prefer validated content packs and existing primitives.

Expected minimal implementation shape:

- keep existing Back Lanes exploration milestone/Journal truth;
- add one generic conditional travel base-time override mechanism only if no current primitive can express it;
- author the 600-second reductions on Bellhollow-connected edges;
- add one Bellhollow Treat action for Maren;
- reuse herbs and restoreHealth;
- keep Serah/sentry Methods unchanged;
- reuse Slice-9 water/rations unchanged;
- update CONTENT_AUTHORING.md if TravelEdge schema gains a conditional base field;
- add deterministic content/engine/E2E tests.

Do not expand src/content/index.ts with Slice-10 one-off story patches if repository JSON can represent the action/conditions.

Do not build:

- a formal Tracking/Wayfinding Skill;
- a First Aid Skill;
- a generic NPC trainer service;
- a shortcut XP subsystem;
- per-shortcut Mastery;
- a new medicine inventory;
- a new water/food subsystem;
- hunting/cooking;
- route-planner optimization;
- Routine Compression;
- rescue/ritual/deadline mechanics.

---

# 19. Cross-discipline reconciliation

## Story

The landed Story handoff is now mechanically accepted.

Gameplay adopts:

- Back Lanes, not Deer Trail, as the one shortcut;
- the existing “ten minutes” prose as the exact 600s saving;
- Maren treatment as the one new community action;
- no new teacher;
- no new ActionMethod;
- no Bellhollow well gameplay;
- Deer Trail/Shrine/Carter/Bell Loft restraint.

Gameplay-owned values supplied here:

- Back Lanes: minus **600s** on each Bellhollow-connected Hollow/Forest crossing;
- Maren: **600s None + 4 herbs → +30 Health**;
- exact route budgets and Survival arithmetic.

No Story/GamePlay blocker remains.

## UX

The landed UX contract is compatible.

UX should present:

- effective resulting travel time first;
- **Known shortcut** separately from route familiarity;
- Back Lanes only after legitimate discovery;
- known sources separately from carried supplies;
- Maren as a contextual Bellhollow action, not a teacher card;
- existing Methods contextually;
- no map pin cloud;
- no hidden POI counts.

UX keyboard/touch/accessibility rules remain presentation authority.

## Slice 9

The final accepted exact Slice-9 implementation must still be refreshed by Agent 00 before implementation readiness.

The current calculations use the merged contract/current candidate values:

- Hydration 3/hour;
- Satiety 2/hour;
- exertion table above;
- water +40;
- ration +35;
- fill 300s → 2 water;
- provisions 300s + 4 gold → 2 rations.

If final accepted values differ, update the arithmetic and tests rather than preserving stale values.

---

# 20. Slice-11 exclusions

Slice 10 does not implement or plan:

- Wren/Kestrel final rescue;
- terminal-coupling prevention;
- 36-hour rescue/coupling precision;
- Relief Anchor / failed-salvation reveal;
- corrected 120-hour catastrophe state;
- Vane's full Act-1 reveal payload;
- post-rescue routine compression;
- hidden/future deadline UI.

The ordinary baseline remains 48 hours.

---

# 21. Gameplay readiness verdict

The smallest coherent Slice-10 package is now cross-discipline compatible:

- **Back Lanes Knowledge** is the first explicit mundane route shortcut and saves 600s per Bellhollow crossing;
- **Maren treatment** makes Health part of a real community/route decision at 600s + 4 herbs for +30 Health;
- **Cold Spring and provisions** make preparation optional and route-dependent;
- **known sword retrieval** proves retained Knowledge versus physical reset;
- **Serah** remains the teacher/ceiling proof;
- **west-sentry Methods** remain the alternate-solution proof;
- **exact/local and broad Mastery** continue to compress execution independently of Knowledge;
- **Hydration/Satiety** reward shorter lived routes naturally;
- the **48-hour loop remains unchanged**.

The Hollow/Bellhollow opening becomes efficient because the player knows the place, combines errands, chooses the right Method and executes familiar work faster — not because a generic stat erased the world.

**GAMEPLAY READY**
