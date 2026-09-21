# Slice 9 — Agent 00 cross-discipline integration

## Status

This document is the integrated implementation contract for **Slice 9 — Hydration, Satiety, exertion and routine supply use**.

It is planning-only. It does not implement Slice 9, modify the Slice-8 implementation branch, or merge anything.

At this final integration pass:

- **Story:** READY.
- **Gameplay:** READY.
- **UX:** READY.
- **Slice-8 independent Agent-50 acceptance:** **ACCEPTED** at exact implementation HEAD `f315751060a08e7a2fb23af0dc972806685e7ed1` with **BLOCKER 0 / MAJOR 0 / MINOR 0**.
- **Slice-8 exact-HEAD Forgejo checks:** **4/4 required contexts successful** on PR verification run #234.
- **Slice-8 implementation:** **MERGED** through Forgejo PR #9 into `main` as merge commit `b8cb8cc728b29561e10b55c1e6a09b1f4e3aafba`.
- **Slice-9 planning PR:** rebased onto that shipped Slice-8 baseline before this final readiness update.
- **Overall Slice-9 implementation readiness:** **READY**.

The contract below has been refreshed against the exact accepted-and-merged Slice-8 Health implementation. The post-provisional Slice-8 delta tightened dangerous-Skill partition determinism, accessibility/focus behavior and Health display precision; it did **not** change the Health/death/Rest/disclosure/offline seams Slice 9 depends on. No Story, Gameplay or UX specialist repair is required, and no implementation-critical choice remains for Agent 40.

---

# 1. Exact reviewed repository state

Repository authority: Forgejo repository **alexander/Loopbound**.

Exact state refreshed immediately before this integration commit:

| Item | Reviewed state |
| --- | --- |
| Current `main` | **b8cb8cc728b29561e10b55c1e6a09b1f4e3aafba** |
| Slice-9 planning PR | Forgejo PR #10 — Plan Slice 9 Hydration Satiety and exertion |
| Slice-9 planning branch | **mcp/slice-9-readiness** |
| Slice-9 planning HEAD after rebase and before this readiness commit | **ca56f78df0ea4be756ce5a05bc3c7524716cff0c** |
| Story handoff | `sprint-planning/slice 9/10-story.md` — **STORY READY** |
| Gameplay handoff | `sprint-planning/slice 9/20-gameplay.md` — **GAMEPLAY READY** |
| UX handoff | `sprint-planning/slice 9/30-ux.md` — **UX READY** |
| Slice-8 implementation PR | Forgejo PR #9 — Implement Slice 8 Health — **merged** |
| Accepted Slice-8 implementation HEAD | **f315751060a08e7a2fb23af0dc972806685e7ed1** |
| Slice-8 Agent-50 verdict | **BLOCKER 0 / MAJOR 0 / MINOR 0 — ACCEPT** |
| Slice-8 exact-HEAD CI | **4/4 successful**, Forgejo Actions PR verification run #234 |
| Slice-8 merge commit / current `main` | **b8cb8cc728b29561e10b55c1e6a09b1f4e3aafba** |
| Current fixed baseline deadline | **172800 seconds / 48 in-loop hours** |

The three specialists intentionally planned in parallel. Older candidate SHAs recorded inside their handoffs are historical snapshots, not current authority. This integration uses the current exact Forgejo state above.

---

# 2. Start gate and specialist reconciliation

All required specialist handoffs exist.

## 2.1 Story reconciliation

Story establishes the fiction that Hydration and Satiety are ordinary needs of the reset body, not magical amulet penalties or permanent character stats.

Settled Story anchors:

- the body resets; legitimately acquired Knowledge may remain;
- Hydration is the earlier/faster expedition pressure;
- Satiety becomes relevant later as the player survives and travels farther;
- the existing Hollow **Cold Spring** / Journal topic `poi_hollow_spring` is the canonical first remembered water source;
- Bellhollow's public well remains valid ordinary village canon but is **not required** for the minimum Slice-9 production vertical slice;
- water is physically acquired and carried in the current loop;
- Slice 9 does not add container durability or a waterskin-management subsystem;
- ordinary Bellhollow **travel provisions** are the minimum food fiction;
- no hunting, butchering, cooking, nutrition, spoilage or food-shop simulation is required;
- routine automatic eating/drinking represents ordinary competent self-care during natural pauses in lived activity;
- rare, magical, medicinal, quest-valued or strategically scarce consumables are not routine by default;
- depletion harms the body through Health rather than creating magical direct-death meters;
- physical supplies reset; source/route/preparation Knowledge persists only when legitimately represented by existing Knowledge systems;
- NPC physical actions, stock and memories reset normally.

No Story-owned conflict remains.

## 2.2 Gameplay reconciliation

Gameplay supplies all binding state, drain, exertion, restoration, zero-state, auto-use, Rest, persistence, validation and numeric balance decisions.

One cross-discipline omission existed: UX delegated the exact need-disclosure predicate to Gameplay, while the Gameplay handoff supplied the warning bands but did not define the final predicate. Agent 00 resolves this below by composing already-set thresholds, legitimate visible-choice simulation and the required Health → Hydration → Satiety order. No new balance constant is introduced.

No other Gameplay-owned decision remains open.

## 2.3 UX reconciliation

UX establishes:

- genuine absence before relevance, including from the accessibility tree;
- Health as the primary body state;
- compact Hydration/Satiety beneath Health;
- exact current/max values once disclosed;
- semantic text in addition to bars/colors;
- quiet automatic-consumption feedback;
- route/action supply context only when useful;
- no combined doom/survival timer;
- responsive acceptance at about 400 CSS px and 1.3× in-game text scale;
- keyboard/touch parity and no hover-only essential meaning.

This document binds the remaining implementation choices UX intentionally left to integration: disclosure predicates, internal-band-to-visible-state mapping, the single carried-supply quantity surface, Rest-at-zero presentation and exact qualitative projection rules.

No UX-owned conflict remains.

---

# 3. Player experience

Slice 9 should produce this progression:

> I can survive the fight now, but this longer route needs water.

Then:

> I know where to refill and can stay out longer; now food preparation matters too.

The player should gain strategic pressure rather than maintenance clicks.

The intended loop is:

1. survive enough for Health to become understood;
2. spend more lived time on known routes/actions;
3. Hydration becomes a visible planning constraint;
4. discover/remember reliable water and carry ordinary portions;
5. auto-use removes repetitive drinking clicks;
6. improved execution/route familiarity naturally lowers need cost by shortening lived time;
7. longer successful expeditions eventually make Satiety relevant;
8. Bellhollow provisions create a practical return/provisioning decision;
9. physical stock resets, while legitimate Knowledge makes later provisioning more deliberate.

No Survival rule grants extra catastrophe-clock time.

---

# 4. Slice-8 Health boundary

The accepted and shipped Slice-8 implementation at exact HEAD `f315751060a08e7a2fb23af0dc972806685e7ed1` is authoritative for Health.

Agent 00 refreshed the final Slice-9 contract against that exact implementation and the merged `main` result. The ten commits after the earlier provisional candidate `ca5b1763f6a74b68dedd3b9f39d389c2499463bb` strengthen dangerous-Skill partition invariance, accessibility/focus behavior, E2E acceptance and Health recovery display precision. They do not change the following Slice-9 implementation seams:

- Health maximum/start/reset = **100**;
- Health is loop-local;
- old save with genuinely missing Health = 100;
- malformed present Health = 0;
- Health disclosure uses the separate loop-local `healthDisclosed` latch;
- known Method danger may disclose before commitment only when legitimately rendered;
- `onFirstLoss` danger discloses on actual first loss;
- ordinary lived time does not passively drain Health;
- Method danger is explicit and data-driven;
- Health damage is proportional to exact lived dangerous time;
- Health zero truncates action execution at the exact fatal instant;
- legitimate learning/practice already lived before death remains;
- completion-only rewards do not rescue or complete an action when Health reaches zero at the same instant;
- normal death/summary/reset remains the only fatal flow;
- **Rest and tend yourself** remains 1,800 seconds / +20 Health / completion-only / Rest–None.

Slice 9 must **not**:

- change Health maximum/start;
- replace or generalize away Slice-8 Health disclosure;
- change Rest's +20 Health;
- add passive Health regeneration;
- introduce dehydration/starvation direct-death flags;
- alter Slice-8 fatal ordering.

Need depletion contributes additional Health-damage rates through the same lived-time body simulation. Health remains the fatal authority.

---

# 5. Hydration — authoritative model

| Property | Binding value |
| --- | ---: |
| Scale | 0–100 |
| Maximum | 100 |
| Fresh-loop value | 100 |
| Next-loop reset | 100 |
| Same-loop valid save/load | preserve exact finite value |
| Old save with field absent | 100 |
| Present malformed / wrong type / null / non-finite | 0 |
| Present finite below 0 | clamp to 0 |
| Present finite above 100 | clamp to 100 |
| Base drain | 3.0 points / lived in-loop hour |
| Routine auto-use threshold | <= 40 inclusive |
| Zero-state Health pressure | 12 Health / lived in-loop hour |

Hydration never underflows below zero.

Hydration is loop-local physical state. No Knowledge, Skill, Mastery, loop count or permanent progression changes its maximum, start value, base metabolism or zero-state resistance.

Hydration is the faster pressure at every canonical exertion level.

---

# 6. Satiety — authoritative model

| Property | Binding value |
| --- | ---: |
| Scale | 0–100 |
| Maximum | 100 |
| Fresh-loop value | 100 |
| Next-loop reset | 100 |
| Same-loop valid save/load | preserve exact finite value |
| Old save with field absent | 100 |
| Present malformed / wrong type / null / non-finite | 0 |
| Present finite below 0 | clamp to 0 |
| Present finite above 100 | clamp to 100 |
| Base drain | 2.0 points / lived in-loop hour |
| Routine auto-use threshold | <= 35 inclusive |
| Zero-state Health pressure | 4 Health / lived in-loop hour |

Satiety never underflows below zero.

Satiety is loop-local physical state and has the same no-permanent-metabolism rule as Hydration.

---

# 7. Exertion and lived-time drain

Slice 9 uses the **existing exertion taxonomy**. It does not add Stamina, Fatigue, Exhaustion or another effort resource.

## 7.1 Exact exertion multipliers

| Existing exertion | Hydration multiplier | Effective Hydration / hour | Satiety multiplier | Effective Satiety / hour |
| --- | ---: | ---: | ---: | ---: |
| None | 0.65 | 1.95 | 0.75 | 1.50 |
| Light | 1.00 | 3.00 | 1.00 | 2.00 |
| Moderate | 1.25 | 3.75 | 1.15 | 2.30 |
| Heavy | 1.60 | 4.80 | 1.35 | 2.70 |
| Extreme | 2.10 | 6.30 | 1.60 | 3.20 |

## 7.2 Exact formula

For a simulated interval `dt` in-loop seconds:

`HydrationLoss = 3.0 × HydrationMultiplier(exertion) × dt / 3600`

`SatietyLoss = 2.0 × SatietyMultiplier(exertion) × dt / 3600`

Then clamp each need to `0..100`.

The engine must use **actual simulated/lived in-loop seconds only**.

Drain applies to:

- authored actions;
- generated exploration;
- travel;
- study/training;
- Rest;
- dangerous action execution;
- explicit wait/time-passing actions;
- legitimate safe offline simulation.

Drain does **not** apply to unsimulated wall-clock time, including:

- idle menus;
- reading Journal/Routes;
- changing tabs;
- sim-pausing dialogue;
- closing/leaving the application when no activity is deliberately progressing.

## 7.3 Exertion resolution

Use existing semantics:

- Method exertion override first;
- otherwise parent Action exertion;
- otherwise existing compatibility fallback for legacy/imported content;
- Travel uses authored `TravelEdge.exertion`;
- generated exploration uses Explore / Light;
- study uses existing study semantics;
- Rest uses Rest / None.

Repository-owned content must continue authoring semantics explicitly. Do not infer exertion from IDs, labels, animation, danger or narrative prose.

## 7.4 Mastery and Skill

There is no metabolism discount from Mastery or Skill.

If progression makes an action or route faster, the player uses fewer needs because fewer lived seconds occur. Holding lived duration and exertion constant must produce identical need loss regardless of Skill/Mastery.

This preserves the game's existing progression logic: efficiency reclaims time; it does not permanently alter the body.

---

# 8. Deterministic event integration

Simulation results must be invariant to chunk size.

Behavior must be equivalent to splitting a time-advancing interval at the earliest applicable boundary:

1. routine auto-use threshold crossing;
2. Hydration zero;
3. Satiety zero;
4. Health zero under the current additive Health-damage composition;
5. task/travel/study completion;
6. existing catastrophe/deadline boundary.

For each exact lived segment:

- apply need drain for only that segment;
- apply already-active zero-state Health pressure for only that segment;
- apply independent Slice-8 Method danger for only the dangerous lived portion;
- process a threshold auto-consumption event before simulating later time;
- continue from the resulting canonical state.

A one-hour step, two half-hour steps and many small steps must converge to the same state within normal floating-point tolerance.

If a need reaches zero exactly when a safe action completes, zero-duration zero-state pressure deals no Health damage.

If Health reaches zero exactly when an action would complete, Slice-8 fatal ordering wins and completion grants do not rescue the player.

---

# 9. Semantic need states and visible wording

Gameplay's internal bands remain available to engine logic.

## 9.1 Hydration internal bands

| Value | Internal state |
| ---: | --- |
| 70–100 | Comfortable |
| >40 and <70 | Thirsty |
| >15 and <=40 | Dehydrated |
| >0 and <=15 | Severe |
| 0 | Depleted |

## 9.2 Satiety internal bands

| Value | Internal state |
| ---: | --- |
| 70–100 | Fed |
| >40 and <70 | Hungry |
| >15 and <=40 | Famished |
| >0 and <=15 | Starving |
| 0 | Depleted |

These nonzero bands create warnings and routine-use timing only. Slice 9 adds no movement, action-speed, combat, Skill-learning or Mastery penalty for nonzero low needs.

## 9.3 UX mapping

UX uses four player-facing states per need rather than exposing every internal tuning band.

Hydration:

- 70–100: **Hydrated**
- >40 and <70: **Thirsty**
- >0 and <=40: **Dehydrated**
- 0 while Health pressure applies: **Dehydrated — Health falling**

Satiety:

- 70–100: **Fed**
- >40 and <70: **Hungry**
- >0 and <=40: **Starving**
- 0 while Health pressure applies: **Starving — Health falling**

The engine may expose the <=15 internal severe band so presentation can strengthen structure/warning intensity, but the UI does not add a fifth always-visible vocabulary tier.

Display formatting must never round upward into a safer-looking value. Mirror Slice-8 Health philosophy: 0 and 100 are exact; values below 0.1 may show `<0.1`; otherwise floor to one decimal for display while persistence retains full simulation precision.

---

# 10. Zero-state Health consequences

## 10.1 Hydration zero

At exactly Hydration 0:

- Hydration remains 0 until restored;
- add **12 Health/hour** for subsequent lived time;
- damage begins only after the exact zero crossing;
- exertion does not multiply the 12/hour rate;
- restoring Hydration above zero immediately removes this component for future lived time;
- reaching zero itself does not instantly kill.

## 10.2 Satiety zero

At exactly Satiety 0:

- Satiety remains 0 until restored;
- add **4 Health/hour** for subsequent lived time;
- damage begins only after the exact zero crossing;
- exertion does not multiply the 4/hour rate;
- restoring Satiety above zero immediately removes this component.

## 10.3 Both zero and Method danger

Rates add:

- Hydration zero = 12/hour;
- Satiety zero = 4/hour;
- both zero = **16/hour**;
- both zero during a Method with 95 Health/hour authored danger = **111 Health/hour**.

No direct dehydration/starvation `endLoop` path exists.

All fatal outcomes remain:

`Health <= 0 → Slice-8 normal death/end-loop settlement`.

---

# 11. Water production loop

Slice 9 ships one minimum coherent water loop.

## 11.1 Resource

- id: **`water_portion`**
- player meaning: ordinary carried water portion;
- start amount: **0**;
- loop-local: yes;
- restore: **+40 Hydration** per whole unit;
- use policy: **routine**;
- routine priority: **100**;
- carry cap: none in Slice 9.

One unit abstracts ordinary carried water. No bottle-size, container durability or sip simulation is added.

## 11.2 Acquisition

- action id: **`act_fill_water_at_hollow_spring`**
- region: **`amulet_hollow`**
- source: existing **The Cold Spring**;
- visibility/Knowledge gate: existing persistent Journal condition **`journalTopic: poi_hollow_spring`**;
- category: **Gather**;
- exertion: **Light**;
- base time: **300 in-loop seconds**;
- resource cost: none;
- completion grant: **+2 `water_portion`**;
- repeatable: yes;
- renewable in loop: yes.

The 300 lived seconds themselves consume Hydration/Satiety normally.

The action does not directly refill the meter. After the grant becomes inventory, normal routine reconciliation runs. If Hydration is already <=40, exactly the required routine portion(s) are consumed and the remainder stays carried.

Cancellation before completion grants no water and refunds no lived-time need cost.

## 11.3 Persistence

Physical water resets with the loop.

`poi_hollow_spring` Knowledge remains persistent through the existing Journal system.

Knowledge of the source never grants water remotely.

Bellhollow's public well remains Story-approved future/secondary source content but is **not part of the minimum Slice-9 production contract**. Agent 40 must not add it independently.

---

# 12. Food production loop

Slice 9 ships one minimum coherent food loop.

## 12.1 Resource

- id: **`food_ration`**
- player meaning: ordinary travel ration / food portion;
- start amount: **0**;
- loop-local: yes;
- restore: **+35 Satiety** per whole unit;
- use policy: **routine**;
- routine priority: **100**;
- carry cap: none in Slice 9.

No calories, macros, spoilage, meal quality or ingredient simulation exists.

## 12.2 Acquisition

- action id: **`act_buy_travel_provisions`**
- region: **`village_bellhollow`**
- source: existing Bellhollow market/community provisioning fiction;
- Knowledge gate: none beyond legitimate access to Bellhollow;
- category: **Social**;
- exertion: **None**;
- base time: **300 in-loop seconds**;
- cost: **4 gold**;
- completion grant: **+2 `food_ration`**;
- repeatable: yes;
- renewable in loop while current-loop gold is affordable.

The existing upfront action-cost/no-refund semantics remain authoritative. Cancelling after cost payment grants no ration and does not refund the cost.

## 12.3 Persistence

Physical rations reset with the loop.

Slice 9 creates no permanent pantry or ration stock.

Existing Bellhollow/world/route Knowledge remains governed by existing persistent systems.

---

# 13. Generic survival-resource authoring

Extend `ResourceDef` with one optional generic Survival-restoration descriptor whose semantics are:

- target need: `hydration | satiety`;
- positive finite restore amount;
- use policy: `routine | protected`;
- deterministic routine priority for routine items.

Exact TypeScript property names are Agent-40 implementation detail; these semantics are not.

Rules:

- simply restoring a need does not make an item routine;
- **routine** resources participate in automatic consumption;
- **protected** resources never auto-consume;
- protected resources may still be manually used;
- special/magical/medicinal/quest-valued items must be protected or omit Survival restoration unless a later contract explicitly says otherwise;
- engine rules must never hard-code `water_portion` or `food_ration`.

---

# 14. Routine auto-consumption

## 14.1 Exact triggers

Routine reconciliation runs:

1. at the exact downward crossing to/below Hydration 40 or Satiety 35 during lived simulation;
2. immediately after a qualifying routine resource is acquired;
3. immediately after load/repair before further live/offline time is simulated;
4. immediately before beginning a new time-advancing activity if the relevant need is already at/below its threshold.

These are game-state transitions, not wall-clock timers.

## 14.2 Exact quantity and priority

Per need, at one reconciliation event:

1. if the need is above its threshold, stop;
2. collect eligible routine resources with at least one whole unit available;
3. sort by numeric priority ascending;
4. break equal priority by resource id ascending;
5. consume exactly one unit from the first resource;
6. restore its authored amount, clamped to 100;
7. if the need remains at/below threshold, repeat;
8. otherwise stop.

With shipped resources:

- Hydration 40 + one `water_portion` → 80;
- Satiety 35 + one `food_ration` → 70.

## 14.3 No opt-out

There is **no player opt-out** for resources authored as routine in Slice 9.

If consumption timing is strategically valuable, the content item must be authored **protected** rather than requiring routine-use babysitting.

Do not add a Survival settings page or disabled future toggle.

## 14.4 Where auto-use operates

Routine auto-use remains active during:

- ordinary actions;
- travel;
- exploration;
- study/training;
- Rest;
- safe offline-simulated work;
- committed dangerous Method execution.

Auto-use takes **0 additional in-loop seconds** and does not cancel/restart the current task.

For dangerous Methods, UI/narrative feedback must describe routine use across the lived interval or a natural pause. Do not narrate literal mid-swing drinking.

## 14.5 Insufficient inventory

With no qualifying routine stock:

- the need continues downward;
- no supply is created;
- zero-state Health pressure begins at the exact zero crossing;
- later acquisition triggers normal reconciliation.

---

# 15. Manual consumption

Manual use remains an optional player-agency path rather than the normal maintenance loop.

Rules:

- one manual command consumes exactly one eligible whole unit;
- target need must be below 100;
- restore authored amount and clamp to 100;
- manual use costs 0 in-loop seconds;
- use at target 100 is rejected and spends nothing;
- both routine and protected resources may be manually used;
- manual use grants no Skill, Mastery, Knowledge or persistent progression.

Progressive-disclosure integration:

- the engine API may support the generic manual operation regardless of presentation;
- the player-facing **Drink** control is shown only after Hydration is disclosed;
- the player-facing **Eat** control is shown only after Satiety is disclosed;
- before disclosure, ordinary carried water/rations may exist and auto-use according to engine truth without leaking a future meter or formula.

---

# 16. Carried-supply presentation

Routine Survival resources use **one** carried-quantity surface.

They must **not** appear both as ordinary generic top-bar resource chips and as a second permanent supply summary.

Binding Slice-9 choice:

- any resource with Survival-restoration metadata is excluded from the generic top-bar resource-chip list through that generic metadata, never by resource id;
- the CharacterPanel/status strip contains one compact **Supplies** area below disclosed need rows and above active-task progress;
- a carried survival resource appears in that area when its physical quantity is >0;
- once its target need is disclosed, the row may additionally show restore amount and routine/protected classification in compact details;
- `water_portion` and `food_ration` have `showFromStart: false`; zero stock never creates an empty placeholder;
- before a target need is disclosed, the supply may be named mundanely (**Water ×2**, **Rations ×1**) without exposing hidden Hydration/Satiety state;
- after disclosure and below max, 44px-equivalent **Drink** / **Eat** controls may provide the optional one-unit manual use path;
- at max, no misleading active use control is shown.

At phone width, supply rows wrap/stack below the need meters. They may not force a wider status strip or horizontal document overflow.

This choice avoids crowding the already-wrapping top bar and keeps physical provisioning adjacent to the body-state decision it serves.

---

# 17. Rest reconciliation

Slice-8 Rest remains exactly:

- **1,800 seconds**;
- **+20 Health** on successful completion;
- **Rest / None**;
- zero resource cost;
- completion-only;
- no passive regeneration;
- repeatable while otherwise eligible and Health <100.

During one normal Rest:

- Hydration loss = **0.975** before threshold boundary reconciliation;
- Satiety loss = **0.75** before threshold boundary reconciliation;
- routine auto-consumption remains active;
- existing zero-state Health pressure continues for lived time where a need is already zero.

## 17.1 Anti-exploit start rule

A repeatable +20 Rest could otherwise out-heal deprivation and make supplies optional.

Therefore Rest may **start only when**:

- Hydration >0; and
- Satiety >0.

Author this with a generic need condition, not an `act_rest_tend_self` engine exception.

Semantically the reusable condition is **need above finite threshold**, and Slice 9 uses `hydration > 0` and `satiety > 0`.

If Rest begins while both are positive and a need reaches zero during the final Rest:

- Rest may finish if Health survives;
- +20 Health remains unchanged;
- another Rest cannot start until both needs are above zero again.

## 17.2 Rest UX

At ordinary state:

> **Rest and tend yourself**  
> 30m · Restores +20 Health  
> Light supply use while time passes

When Hydration or Satiety is already zero, the action is **Unavailable** rather than merely warning that resting is dangerous. Give an exact player-safe reason such as:

- **Need water before resting**
- **Need food before resting**
- **Need water and food before resting**

If exact pre-commit projection shows an otherwise-startable Rest will reach zero before completion, show a truthful warning that water/food will run out while resting. Do not change the +20 contract.

---

# 18. Progressive disclosure — final predicates

Health remains first and keeps Slice-8's independent `healthDisclosed` architecture.

Slice 9 adds separate loop-local presentation latches:

- `hydrationDisclosed`;
- `satietyDisclosed`.

They are **not** persistent Knowledge.

For each latch:

- fresh loop = false;
- next loop = false;
- same-loop save/load preserves a valid boolean;
- absent/malformed old-save value repairs to false;
- once true, it remains true for that loop.

React must consume engine-owned relevance/disclosure truth. It must not recalculate hidden route/action mechanics.

## 18.1 Hydration disclosure

Hydration may disclose only after **Health is already disclosed**.

With `healthDisclosed === true`, set `hydrationDisclosed = true` when any one of these legitimate conditions becomes true:

1. actual Hydration is **<70**, entering the first warning band; or
2. the player physically carries at least one whole Hydration-restoring resource; or
3. a **legitimately rendered and currently startable** time-advancing choice, evaluated using its current exact effective duration, resolved exertion, current Hydration and current routine inventory, would:
   - finish below 70;
   - auto-consume a Hydration routine resource; or
   - reach Hydration zero / Hydration-caused Health pressure.

The projection may examine only player-legitimate current choices. It must not scan hidden actions, undiscovered Methods, unknown routes, unknown sources or inaccessible future content.

If water was acquired before Health disclosure, it may remain ordinary visible inventory. Once Health is legitimately disclosed, the carried-water relevance condition may then reveal Hydration.

## 18.2 Satiety disclosure

Satiety may disclose only after **Hydration is already disclosed**.

With `hydrationDisclosed === true`, set `satietyDisclosed = true` when either:

1. actual Satiety is **<70**, entering the first warning band; or
2. a legitimately rendered and currently startable time-advancing choice, evaluated with exact current duration/exertion/state/inventory, would:
   - finish below 70;
   - auto-consume a Satiety routine resource; or
   - reach Satiety zero / Satiety-caused Health pressure.

**Merely carrying or buying food while still Fed does not disclose Satiety.**

That asymmetry is deliberate: water is the first expedition-planning lesson; ordinary provisions can exist fictionally before the player has survived long enough for food pressure to become a system they must manage.

## 18.3 No future placeholders

Before disclosure, render nothing for that need:

- no bar;
- no disabled meter;
- no question mark;
- no `1/3` or `2/3` survival count;
- no unlabeled future icon;
- no reserved blank slot;
- no accessibility-only future-meter text.

Hydration disclosure alone does not disclose Satiety.

---

# 19. HUD hierarchy and responsive contract

Hydration and Satiety live in the existing CharacterPanel/status strip, not beside the catastrophe clock and not as permanent top-bar chips.

When all three are visible:

1. **Health** is the full-width primary body row;
2. **Hydration** is the first compact secondary need row;
3. **Satiety** is the second compact secondary need row;
4. compact carried **Supplies** follow;
5. active action/travel progress remains below body state and must remain readable.

Health keeps the strongest visual weight.

Hydration/Satiety use thinner tracks than Health and do not become three equal full-width bars.

At wider layouts, Hydration and Satiety may use a two-column compact grid beneath Health.

At approximately **400 CSS px width and 1.3× in-game text scale**:

- Health, Hydration and Satiety stack vertically;
- supply rows wrap/stack;
- active task remains visible;
- no three-column meter layout is forced;
- no document-level horizontal overflow is permitted;
- labels/current/max/state words may wrap but never truncate away meaning;
- Method/action time and cost remain primary;
- touch targets for interactive use/disclosures remain at least 44 CSS px in the relevant dimension.

Do not create:

- a Survival tab;
- a giant Survival dashboard;
- rings/gauges;
- a combined “survival time” readout;
- a combined doom/thirst/hunger countdown.

---

# 20. Accessibility and feedback

Every disclosed need shows:

- visible text label;
- exact current/max display;
- semantic state word;
- progress track.

Color, icons, bar length and motion are supplemental.

Each visible meter exposes accessible progress semantics:

- accessible name;
- min 0;
- current value;
- max 100;
- value text including semantic state.

The continuously changing meter itself is **not** an aria-live region.

Announce meaningful transitions only:

- first entry into a visible low/critical state;
- routine auto-consumption;
- depletion;
- transition from depletion into Health pressure;
- deliberate recovery/resupply that materially changes state;
- death through the existing Slice-8 fatal surface.

Do not announce every tiny decrement or Health-damage tick.

Auto-consumption feedback is one coherent event per affected need per reconciliation batch and contains enough truth for:

- automatic/manual status;
- resource;
- quantity consumed;
- before need value;
- after need value;
- physical stock remaining.

Multiple items used in one event and offline reconciliation are coalesced rather than producing a notification wall.

While depletion damages Health, causal text must be explicit:

- **Dehydration is reducing Health**
- **Starvation is reducing Health**
- **Dehydration and starvation are reducing Health**

The existing Health death/summary remains the fatal surface.

---

# 21. Action and route supply projection

The player must understand meaningful pressure without reading metabolism formulas.

For a visible, startable action/Method/travel choice, time remains primary.

Once the relevant need is disclosed, the engine may expose one qualitative supply advisory computed from the **same exact deterministic simulation** used for execution.

Binding output rules:

- if the choice causes no threshold auto-use and the projected need remains in its current non-warning/safer band, omit the advisory;
- if routine stock will be auto-used during the choice, say **water likely needed**, **food likely needed**, or combined equivalent;
- if no qualifying routine stock is available and the choice will enter the first warning band, say **water recommended** / **food recommended**;
- if exact projection reaches zero before completion, strengthen to **water will run out during this activity** / **food will run out during this activity**;
- combine water/food into one compact line when both apply;
- never show raw multipliers, per-tick formulas, hidden future events or a “you will die in X hours” estimate.

Exertion may be shown as plain authored text such as **Heavy exertion** after a need is disclosed.

Known resupply-source tags may appear only from legitimate persistent Knowledge. Unknown wells/caches/sources produce no placeholder or leak.

---

# 22. Offline behavior

No active simulated activity means:

- no Hydration drain;
- no Satiety drain;
- no deprivation Health damage;
- no automatic consumption merely because wall-clock time passed.

A legitimate offline-safe activity uses the **same** exact need drain, exertion, boundary, auto-use and zero-state Health rules as live simulation.

There is no separate approximate offline metabolism.

Slice-8 positive Method danger remains offline-ineligible.

An otherwise safe offline activity may legitimately reach a need zero and then Health zero. In that case:

- simulate only to the exact fatal in-loop instant;
- stop remaining offline progress;
- run normal Health/death/summary settlement;
- do not simulate the remainder after death.

Ended-loop saves remain ended and do not drain or auto-consume behind the summary.

---

# 23. Cancellation and atomicity

Cancellation never refunds lived body cost.

When a cancellable activity is abandoned:

- already-drained Hydration/Satiety remain spent;
- already-taken deprivation Health damage remains;
- already-auto-consumed supplies remain consumed;
- existing upfront action costs remain subject to existing no-refund semantics;
- future unsimulated time does not drain.

Slice-8 committed dangerous Methods remain un-cancellable.

Auto-consumption must update **resource decrement + need restoration** as one synchronous game-state transition before notification/autosave can observe an intermediate state.

Save/reload around a threshold must produce the same final result as uninterrupted simulation.

An imported active non-ended state at/below a threshold with routine stock present receives exactly one deterministic load reconciliation before additional live/offline time.

---

# 24. Persistence and reset contract

## 24.1 Loop-local physical state

Loop-local:

- Health;
- Hydration;
- Satiety;
- Health/Hydration/Satiety disclosure latches;
- physical `water_portion`;
- physical `food_ration`;
- all other ordinary physical Survival supplies unless explicitly authored otherwise later.

At Begin Next Loop:

- Health resets according to Slice 8;
- Hydration = 100;
- Satiety = 100;
- Hydration/Satiety disclosure latches = false;
- physical water/food return to authored start amount 0.

## 24.2 Persistent knowledge

Existing systems remain the authority for durable understanding:

- source Knowledge, such as `poi_hollow_spring`;
- route/map Knowledge;
- existing route Mastery/familiarity;
- legitimately authored preparation Journal Knowledge if a later Story contract adds it.

Slice 9 does **not** create a generic persistent `survivalWisdom`, metabolism, ration-stock or “needs unlocked forever” stat.

Knowing a source does not create its physical supply.

## 24.3 Need repair

For Hydration and Satiety independently:

1. genuinely absent old-save field → 100;
2. finite 0..100 → preserve exact value;
3. finite <0 → 0;
4. finite >100 → 100;
5. null/wrong type/non-finite → 0.

Do not round persisted simulation values.

## 24.4 Supply repair

For a resource carrying Survival-restoration metadata:

- missing resource key → 0;
- valid finite non-negative quantity → preserve;
- malformed/non-finite/negative quantity → 0;
- routine/manual use requires at least one whole unit;
- never round a fractional imported amount upward into a free usable portion.

Shipped Slice-9 grants/costs use whole supply units.

---

# 25. Fixed deadline

The ordinary loop remains exactly:

**172800 in-loop seconds = 48 in-loop hours.**

Hydration, Satiety, auto-use, manual use, Rest, Skill, Mastery and Survival Knowledge do not:

- extend it;
- shorten it;
- pause it;
- add extra time;
- mutate `doomClock.totalDurationSec`.

Zero-time routine eating/drinking adds no loop time and does not freeze the clock.

The separately approved story/world-state intervention that can replace a current-loop catastrophe deadline is outside Slice 9. Survival must neither reproduce nor alter that causal world-state mechanic.

---

# 26. Validation contract

Do not create a parallel validator.

Every new content primitive must be enforced by both:

1. repository/static validation;
2. runtime/editable Content Studio/import validation.

## 26.1 Survival balance validation

Reject:

- missing Hydration/Satiety config;
- non-finite or <=0 base drain;
- non-finite or <=0 zero-state Health rate;
- auto-use threshold outside 0..100;
- missing canonical exertion multiplier;
- unknown exertion key;
- non-finite or <=0 multiplier.

Also assert:

- Hydration base drain > Satiety base drain;
- effective Hydration drain > effective Satiety drain at every canonical exertion;
- Hydration zero-state Health pressure > Satiety zero-state pressure.

## 26.2 Survival resource metadata validation

Reject:

- unknown target need;
- non-finite or <=0 restore amount;
- restore amount >100 for these normalized needs;
- unknown use policy;
- routine item without finite non-negative integer priority;
- protected item with routine-priority participation;
- malformed restoration metadata.

Existing action/grant/cost reference validation continues rejecting unknown resource ids.

## 26.3 Need-condition validation

The generic need-above condition must reject:

- unknown need id;
- non-finite threshold;
- threshold outside 0..100;
- malformed comparison authoring.

Slice 9 uses strict `currentNeed > 0` for Rest.

## 26.4 Runtime fail-closed behavior

Editable/imported content must never create free Survival:

- invalid Survival balance is rejected before simulation;
- malformed restoration metadata is not auto-use eligible;
- invalid restoration cannot increase a need;
- invalid need condition fails closed;
- no NaN may enter Health/Hydration/Satiety clocks;
- engine behavior never infers Survival semantics from resource/action IDs or labels.

---

# 27. Deterministic implementation-acceptance matrix

Agent 40 must implement deterministic coverage at model/engine/content/E2E layers as appropriate. Agent 50 must independently accept the resulting implementation.

| ID | Area | Deterministic acceptance |
| --- | --- | --- |
| S9-001 | State | Fresh loop starts Hydration 100 / Satiety 100. |
| S9-002 | State | Begin Next Loop restores Hydration/Satiety to 100. |
| S9-003 | State | Same-loop save/load preserves 63.25 / 71.5 exactly within serialization precision. |
| S9-004 | State | Active-task save/load does not refill needs. |
| S9-005 | Repair | Old save missing Hydration repairs to 100. |
| S9-006 | Repair | Old save missing Satiety repairs to 100. |
| S9-007 | Repair | Present malformed/non-finite Hydration repairs to 0. |
| S9-008 | Repair | Present malformed/non-finite Satiety repairs to 0. |
| S9-009 | Repair | Negative needs clamp to 0; >100 clamps to 100. |
| S9-010 | Repair | Missing/malformed disclosure latches repair false. |
| S9-011 | Ended save | Ended save neither drains nor auto-consumes behind summary; next loop is 100/100. |
| S9-012 | Drain | One lived Light hour from full produces Hydration 97 / Satiety 98. |
| S9-013 | Drain | None hour loses 1.95 / 1.50. |
| S9-014 | Drain | Moderate hour loses 3.75 / 2.30. |
| S9-015 | Drain | Heavy hour loses 4.80 / 2.70. |
| S9-016 | Drain | Extreme hour loses 6.30 / 3.20. |
| S9-017 | Drain | Hydration loss exceeds Satiety loss at every canonical exertion. |
| S9-018 | Chunking | One long step vs many smaller steps produces equivalent state. |
| S9-019 | Wall clock | UI/menu wall-clock time with no simulated activity drains neither need. |
| S9-020 | Dialogue | Sim-pausing/non-advancing dialogue drains neither need. |
| S9-021 | Travel | 1,500s Light Hollow→Bellhollow loses 1.25 Hydration / 0.833333… Satiety when no threshold fires. |
| S9-022 | Travel efficiency | 750s effective Light travel loses 0.625 / 0.416666…, proving time reduction is the Survival benefit. |
| S9-023 | Travel semantics | Travel uses authored TravelEdge exertion rather than action labels/ids. |
| S9-024 | Exploration | Generated exploration drains using Explore / Light. |
| S9-025 | Rest | 1,800s Rest loses 0.975 Hydration / 0.75 Satiety before boundary reconciliation. |
| S9-026 | Rest | Successful Rest still restores exactly +20 Health. |
| S9-027 | Rest cancel | Cancelling Rest before completion restores 0 Health but retains lived need drain. |
| S9-028 | Rest gate | Rest cannot start at Hydration 0. |
| S9-029 | Rest gate | Rest cannot start at Satiety 0. |
| S9-030 | Rest crossing | Rest started above zero may cross a need to zero and finish if Health survives. |
| S9-031 | Rest repeat | After such a zero crossing, another Rest is unavailable until both needs are >0. |
| S9-032 | Danger | 30s Extreme dangerous execution loses 0.0525 Hydration / 0.026666… Satiety. |
| S9-033 | Danger | 30s Heavy dangerous execution loses 0.04 Hydration / 0.0225 Satiety. |
| S9-034 | Slice-8 regression | Nonzero needs do not modify the authored 95 Health/hour sentry danger. |
| S9-035 | Slice-8 regression | Need integration does not alter committed-method cancellation semantics. |
| S9-036 | Fatal ordering | Health zero at nominal completion still suppresses completion grants and preserves only legitimate lived learning. |
| S9-037 | Cancellation | Cancelling after 600 lived Light seconds retains 0.5 Hydration / 0.333333… Satiety loss. |
| S9-038 | Cancellation | Restarting never restores needs or consumed supplies. |
| S9-039 | Cancellation | Auto-consumption that occurred before cancellation is never refunded. |
| S9-040 | Offline | Offline-safe 1,800s Light simulation loses exactly 1.5 Hydration / 1 Satiety before reconciliation. |
| S9-041 | Offline | No active activity plus arbitrary away time produces zero need drain. |
| S9-042 | Offline | Routine auto-use during legitimate offline simulation matches live simulation. |
| S9-043 | Offline | Safe offline work that reaches need zero begins exact post-zero Health pressure. |
| S9-044 | Offline death | Offline simulation stops at the exact Health-zero instant and settles normal death. |
| S9-045 | Slice-8 offline | Positive-danger Slice-8 task remains blocked from offline progress. |
| S9-046 | Mastery | Faster mastered action uses less only because exact lived duration is shorter. |
| S9-047 | Skill | Holding duration/exertion constant while changing Skill/Mastery leaves metabolism unchanged. |
| S9-048 | Persistence | No permanent max/metabolism/resistance upgrade is created. |
| S9-049 | Hydration zero | Setting Hydration to 0 does not instantly damage Health. |
| S9-050 | Hydration zero | One lived hour at Hydration 0 / Satiety >0 / no Method danger loses exactly 12 Health. |
| S9-051 | Hydration zero | Hydration remains 0 until restored. |
| S9-052 | Hydration zero | 12/hour is unchanged by None vs Extreme exertion. |
| S9-053 | Hydration crossing | If zero occurs partway through an interval, Health damage applies only to post-zero lived time. |
| S9-054 | Hydration recovery | Restoring above 0 removes the 12/hour component immediately. |
| S9-055 | Satiety zero | Setting Satiety to 0 does not instantly damage Health. |
| S9-056 | Satiety zero | One lived hour at Satiety 0 / Hydration >0 loses exactly 4 Health. |
| S9-057 | Satiety zero | Satiety remains 0 until restored. |
| S9-058 | Satiety zero | 4/hour is unchanged by exertion. |
| S9-059 | Satiety recovery | Restoring above 0 removes the 4/hour component immediately. |
| S9-060 | Both zero | Both zero for one lived hour loses exactly 16 Health with no Method danger. |
| S9-061 | Composition | Both zero during 95/hour Method danger produces 111 Health/hour. |
| S9-062 | Death | Need depletion never invokes a parallel dehydration/starvation death path. |
| S9-063 | Death | Health <=0 always uses Slice-8 canonical death/reset settlement. |
| S9-064 | Water state | `water_portion` starts 0 and resets 0 next loop. |
| S9-065 | Water gate | Spring fill action is absent/unavailable before legitimate `poi_hollow_spring` Knowledge. |
| S9-066 | Water knowledge | Persistent spring Knowledge makes the refill source available in later loops. |
| S9-067 | Water acquire | Spring action is 300s Light and grants exactly 2 water portions on completion. |
| S9-068 | Water cancel | Cancelling spring fill grants 0 water and retains lived need drain. |
| S9-069 | Water restore | One water portion restores exactly +40 Hydration, clamped to 100. |
| S9-070 | Water renewable | Spring action is repeatable/renewable within the loop. |
| S9-071 | Food state | `food_ration` starts 0 and resets 0 next loop. |
| S9-072 | Food acquire | Bellhollow provisions costs exactly 4 gold, takes 300s None, grants exactly 2 rations. |
| S9-073 | Food affordability | Insufficient gold blocks purchase through existing affordability rules. |
| S9-074 | Food cancel | Cancellation after upfront cost follows existing no-refund semantics and grants 0 rations. |
| S9-075 | Food restore | One ration restores exactly +35 Satiety, clamped to 100. |
| S9-076 | Food fiction | No extra food-shop/cooking/nutrition subsystem is required to buy the abstract provisions. |
| S9-077 | Auto Hydration | Crossing from above to exactly Hydration 40 with water consumes one and restores to 80. |
| S9-078 | Auto Satiety | Crossing to exactly Satiety 35 with ration consumes one and restores to 70. |
| S9-079 | Auto threshold | Both trigger comparisons are inclusive. |
| S9-080 | Auto no stock | No inventory means no phantom use; the need keeps draining. |
| S9-081 | Auto acquire | Acquiring routine supply while already <= threshold reconciles immediately. |
| S9-082 | Auto start | Starting a time-advancing activity while already <= threshold reconciles before later lived time. |
| S9-083 | Auto repeat | A fixture whose small restore leaves need <= threshold may consume multiple routine items in one event. |
| S9-084 | Auto priority | Lower numeric routine priority wins. |
| S9-085 | Auto tie | Equal routine priority is deterministic by resource-id ascending. |
| S9-086 | Auto control | Shipped routine auto-use has no player disable toggle. |
| S9-087 | Manual use | Manual routine use below max consumes exactly one unit and 0 in-loop seconds. |
| S9-088 | Manual full | Manual use at 100 rejects and spends nothing. |
| S9-089 | Protected | Protected Hydration-restoring fixture is never auto-consumed but remains manually usable. |
| S9-090 | Protected | Protected Satiety-restoring fixture is never auto-consumed but remains manually usable. |
| S9-091 | Protected | A rare/magical resource lacking Survival metadata is never selected by routine policy. |
| S9-092 | Atomic save | Save after auto-use preserves both restored need and decremented stock. |
| S9-093 | Atomic reload | Reload after auto-use does not consume a second copy. |
| S9-094 | Threshold reload | Save just before threshold then continue vs save/reload/continue converges to same state. |
| S9-095 | Imported threshold | Imported active state <= threshold with routine stock reconciles once and becomes canonical. |
| S9-096 | Supply repair | Missing/malformed/negative Survival supply does not become a free usable whole unit. |
| S9-097 | Disclosure | Fresh opening renders no Hydration/Satiety placeholder in visual or accessibility output. |
| S9-098 | Disclosure order | Hydration cannot disclose before Slice-8 Health disclosure. |
| S9-099 | Hydration relevance | After Health disclosure, actual Hydration <70 discloses Hydration. |
| S9-100 | Hydration supply | After Health disclosure, carrying a whole Hydration-restoring resource discloses Hydration. |
| S9-101 | Hydration projection | A legitimate visible/startable choice projected to cross Hydration relevance discloses it; hidden choices do not. |
| S9-102 | Satiety order | Satiety cannot disclose before Hydration. |
| S9-103 | Satiety relevance | After Hydration disclosure, actual Satiety <70 or a legitimate projected choice discloses Satiety. |
| S9-104 | Satiety later | Merely carrying/buying food while still Fed does not by itself disclose Satiety. |
| S9-105 | Disclosure latch | Once disclosed, each need remains visible that loop and resets/re-evaluates next loop. |
| S9-106 | HUD | With all three visible, Health is structurally primary; needs are compact secondary rows. |
| S9-107 | HUD | Need current/max and semantic state are visible and progressbar-accessible. |
| S9-108 | Supplies | Survival resources are not duplicated in generic topbar and status-strip quantity surfaces. |
| S9-109 | Auto feedback | One auto-use reconciliation produces one coherent Activity event/announcement per affected need, not per-tick spam. |
| S9-110 | Causality | Dehydration/Starvation Health pressure is named explicitly, including combined pressure. |
| S9-111 | Responsive | 400×800 CSS px at 1.3× text scale has no horizontal document overflow with all three needs and supplies visible. |
| S9-112 | Responsive | Method chooser/action progress remains readable and 44px controls remain usable under the same viewport. |
| S9-113 | Accessibility | Keyboard and touch can reach every new manual-use/disclosure control; no essential meaning is color/hover-only. |
| S9-114 | Accessibility | Continuous drain over a representative long action does not generate live-region announcements for tiny decrements. |
| S9-115 | Routes | Known-source tags render only from legitimate Knowledge; unknown resupply sources do not leak. |
| S9-116 | Projection | Action/travel supply advisories come from exact engine simulation and never expose raw tuning/death countdowns. |
| S9-117 | Learning | Hydration/Satiety do not appear as Learning/XP/Mastery tracks. |
| S9-118 | Deadline | Slice 9 never mutates `doomClock.totalDurationSec`. |
| S9-119 | Deadline | Auto/manual consumption neither pauses nor extends elapsed catastrophe time. |
| S9-120 | Slice-8 regression | Fresh Health remains 100; Health disclosure, Rest +20, sentry danger, fatal truncation, retained lived learning and death/reset semantics remain unchanged. |

Passing the matrix is necessary but not sufficient. Agent 50 still owns independent game acceptance.

---

# 28. Engineering ownership notes for Agent 40

Slice 9 is a **cross-lane** Agent-40 implementation:

Lane A:

- loop-local need state and repair;
- balance configuration;
- exertion-driven lived-time integration;
- zero-state Health-rate composition;
- generic Survival resource metadata;
- routine/manual consumption;
- generic need condition;
- water/food content;
- validation;
- deterministic engine/content tests;
- authoring docs.

Lane B:

- progressive-disclosure projection;
- CharacterPanel need/supply hierarchy;
- exact state/accessibility semantics;
- action/route advisory presentation;
- auto-use feedback;
- responsive E2E coverage.

Lane B must consume engine/model semantic truth rather than recalculate gameplay rules in React.

Prefer one reusable Survival integration path over separate action/travel/offline formulas.

Do not hard-code story/resource IDs in core Survival logic.

---

# 29. Explicit exclusions

Slice 9 does not add:

- Fatigue;
- Stamina;
- sleep;
- temperature;
- encumbrance;
- disease;
- detailed nutrition;
- calories;
- macros;
- body weight;
- spoilage;
- cooking;
- a food-shop simulator;
- container durability;
- permanent metabolism;
- permanent thirst resistance;
- permanent hunger resistance;
- permanent need maxima;
- a permanent Survival progression tree;
- Hydration/Satiety XP or Mastery;
- direct dehydration/starvation death flags;
- a separate Hunger/Thirst engine beside the integrated Survival path;
- a replacement Health/death screen;
- a Survival settings page;
- routine auto-use opt-out;
- a Bellhollow well interaction in the minimum production slice;
- arbitrary carry caps introduced only to punish stockpiling;
- a combined doom/survival timer.

---

# 30. Final readiness verdict

All final gates are satisfied:

- Story handoff exists and is **STORY READY**;
- Gameplay handoff exists and is **GAMEPLAY READY**;
- UX handoff exists and is **UX READY**;
- Slice-8 Health was independently accepted by Agent 50 at exact implementation HEAD `f315751060a08e7a2fb23af0dc972806685e7ed1` with **BLOCKER 0 / MAJOR 0 / MINOR 0**;
- all four required Forgejo check contexts passed for that exact accepted HEAD;
- the accepted Slice-8 implementation was merged through PR #9 as `main` commit `b8cb8cc728b29561e10b55c1e6a09b1f4e3aafba`;
- the shared Slice-9 planning PR was rebased onto that merged baseline;
- the final accepted Health/death/Rest/disclosure/offline behavior is compatible with this Slice-9 contract;
- every Story/Gameplay/UX overlap identified from parallel planning is reconciled here;
- persistence, old-save repair, validation, auto-consumption, resource protection, lived-time drain, zero-state Health composition, Rest behavior, progressive disclosure, HUD/accessibility, offline/cancellation behavior, the fixed 48-hour deadline and deterministic acceptance coverage are all settled;
- no implementation-critical design or balance choice remains for Agent 40.

Agent 40 may implement the smallest coherent cross-lane Slice-9 change against this contract. Any implementation reality that contradicts the contract returns to the owning discipline rather than being silently reinterpreted.

**SLICE 9 IMPLEMENTATION READY**
