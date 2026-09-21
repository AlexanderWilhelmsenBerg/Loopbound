# Slice 9 — Gameplay Mechanics & Balance handoff

**Owner:** Agent 20 — Gameplay Mechanics & Balance  
**Mode:** Slice-9 Hydration, Satiety & exertion planning  
**Status:** Gameplay contract complete; planning only

## Reviewed repository state

This handoff is grounded in current Forgejo state.

- Reviewed main: **331aa252753a8279a56c2a44b0ed34963336c3f2**.
- Reviewed Slice-9 planning HEAD immediately before finalization: **f09f5324ebd32d4e6435e612522160533f570673** from PR #10, Plan Slice 9 Hydration Satiety and exertion.
- Reviewed Slice-8 implementation HEAD immediately before finalization: **5427ef0fc2e4174b4e1d9577d4b41c2cf18fb00c** from PR #9, Implement Slice 8 Health.
- Slice-8 implementation is still under active independent acceptance. Agent 00 must refresh its finally accepted exact HEAD before declaring Slice 9 implementation-ready.
- Story handoff exists and ends STORY READY.
- UX handoff exists and ends UX READY.
- This file does not modify Slice-8 implementation and does not implement source code.

Current Slice-8 implementation at the reviewed HEAD already establishes the implementation seams Slice 9 must reuse: loop-local Health 0–100, exact lived-time Health damage, normal Health-zero death settlement, data-driven Method danger, missing-old-save versus malformed-save repair, and Hollow Rest at 1,800 seconds / +20 Health. Slice 9 extends those seams; it does not replace them.

---

# 1. Gameplay purpose and balance target

Slice 9 adds two current-body expedition clocks:

- **Hydration** — faster pressure, intended to become strategically relevant first;
- **Satiety** — slower pressure, intended to become strategically relevant after longer excursions are normal.

The player should not spend the opening route clicking food and water every few minutes. The desired pressure curve is:

short familiar route
→ negligible supply concern
→ longer route makes water worth planning
→ learned refill route solves much of that pressure
→ still-longer expedition makes food worth carrying
→ better route knowledge and faster execution reduce total need use naturally.

Hydration/Satiety are not permanent progression tracks. Persistent progress comes from discovering sources, learning routes, mastering actions and making better plans.

Ordinary progression must not increase:

- maximum Hydration;
- maximum Satiety;
- baseline metabolism;
- zero-state resistance.

There is no generic Skill/Mastery metabolism discount.

---

# 2. Authoritative state models

## 2.1 Hydration

| Property | Binding value |
| --- | ---: |
| Scale | 0–100 |
| Maximum | 100 |
| Fresh-loop value | 100 |
| Normal reset value | 100 |
| Same-loop save/load | preserve exact finite value |
| Old save with field absent | 100 |
| Present NaN / non-finite / wrong type | 0 |
| Present negative | clamp to 0 |
| Present above 100 | clamp to 100 |

Hydration remains at 0 while depleted. It does not underflow below zero.

## 2.2 Satiety

| Property | Binding value |
| --- | ---: |
| Scale | 0–100 |
| Maximum | 100 |
| Fresh-loop value | 100 |
| Normal reset value | 100 |
| Same-loop save/load | preserve exact finite value |
| Old save with field absent | 100 |
| Present NaN / non-finite / wrong type | 0 |
| Present negative | clamp to 0 |
| Present above 100 | clamp to 100 |

Satiety remains at 0 while depleted. It does not underflow below zero.

## 2.3 Persistence boundary

Hydration and Satiety belong directly to the current loop/body, alongside Health. They are not persistent progression.

- A same-loop save at Hydration 63.25 / Satiety 71.5 reloads at exactly 63.25 / 71.5.
- An ended-loop save preserves the ended body's repaired values behind the existing summary flow; loading an ended save does not create a free refill before the summary.
- Beginning the next loop creates a new body at Hydration 100 / Satiety 100.
- Physical water and food inventory resets through the existing loop-local resource model.
- Persistent Journal/Knowledge about supply locations remains governed by existing persistent systems.

A field being **absent** is treated as an old schema and defaults to full. A field being **present but malformed** is treated as corruption and repairs conservatively to zero. This mirrors Slice-8 Health's old-save/corruption distinction while avoiding a malformed save becoming a free refill.

---

# 3. Baseline metabolism and exact exertion multipliers

The prototype rates in docs/gameplay/survival.md are now binding Slice-9 implementation values.

## 3.1 Baseline rates

- **Hydration base drain:** 3.0 points per lived in-loop hour.
- **Satiety base drain:** 2.0 points per lived in-loop hour.

Hydration is therefore intrinsically faster before exertion is considered.

## 3.2 Exertion table

| Existing exertion | Hydration multiplier | Effective Hydration / hour | Satiety multiplier | Effective Satiety / hour |
| --- | ---: | ---: | ---: | ---: |
| None | 0.65 | 1.95 | 0.75 | 1.50 |
| Light | 1.00 | 3.00 | 1.00 | 2.00 |
| Moderate | 1.25 | 3.75 | 1.15 | 2.30 |
| Heavy | 1.60 | 4.80 | 1.35 | 2.70 |
| Extreme | 2.10 | 6.30 | 1.60 | 3.20 |

Every existing exertion level already has gameplay meaning. Slice 9 consumes that authoring; it does not add another effort taxonomy.

At every exertion level Hydration drains faster than Satiety.

---

# 4. Exact lived-time drain formula

For a simulated interval of dt in-loop seconds:

**HydrationLoss = 3.0 × HydrationExertionMultiplier × dt / 3600**

**SatietyLoss = 2.0 × SatietyExertionMultiplier × dt / 3600**

Then:

**newNeed = clamp(oldNeed - NeedLoss, 0, 100)**

The formula uses actual simulated in-loop time only.

It applies to:

- ordinary authored actions;
- generated exploration actions;
- travel;
- continuous study/training;
- Rest;
- dangerous action execution;
- explicit wait/time-passing actions;
- legitimate safe offline simulation.

It does not apply to unsimulated wall-clock time.

If no activity is active and Loopbound advances no in-world time, Hydration and Satiety do not drain. Menu indecision, reading the Journal, reading Routes, changing tabs, leaving the application with no deliberately progressing activity, and sim-pausing dialogue do not consume needs merely because real time passed.

---

# 5. Activity exertion resolution

Slice 9 must use the existing action-semantic system rather than infer effort from ids, names or animation.

- Action execution uses the resolved Action/Method exertion: Method override first, then parent Action semantics, then the existing compatibility fallback.
- Travel uses the authored TravelEdge exertion.
- Current production travel edges are Travel / Light.
- Generated exploration is Explore / Light.
- Continuous school study uses the existing School studySemantics.
- Slice-8 Rest is Rest / None.
- Future wait actions use their explicitly authored exertion.
- Dangerous Methods continue to use their existing resolved exertion while Slice-8 Method danger remains independent.

Compatibility fallback None exists for imported/legacy content, but repository-owned content must continue to author semantics explicitly as required by current validation.

---

# 6. No double-counting Mastery, Skill or route learning

Metabolism is a rate per lived second. Progression affects total need use only when it legitimately changes how many lived seconds the activity takes.

Example:

- route A initially takes 1,500 seconds at Light;
- later route familiarity makes it take 750 seconds;
- the later traversal consumes exactly half the Hydration and Satiety because it lasted half as long.

There is no second route-survival multiplier.

Likewise:

- faster Mastery execution naturally consumes less;
- Skill-based time compression naturally consumes less;
- Methods with lower authored time or exertion naturally consume less;
- no generic Mastery hunger discount exists;
- no Skill directly reduces the baseline 3.0 / 2.0 metabolism.

This is deliberate. Efficiency is already the progression reward.

---

# 7. Representative pressure inside the 48-hour loop

Starting from 100 with no replenishment:

| Exertion | Hydration reaches 0 | Satiety reaches 0 |
| --- | ---: | ---: |
| None | 51h 17m | 66h 40m |
| Light | 33h 20m | 50h 00m |
| Moderate | 26h 40m | 43h 29m |
| Heavy | 20h 50m | 37h 02m |
| Extreme | 15h 52m | 31h 15m |

This supports the intended pressure:

- sedentary/quiet activity alone does not empty either meter within the ordinary 48-hour baseline;
- ordinary Light activity makes water relevant well before the loop ends;
- Satiety is still not empty after 48 hours of purely Light work;
- strenuous long routes accelerate both, but Hydration remains the sharper constraint.

Representative current-content costs:

| Activity | Exertion | Duration | Hydration loss | Satiety loss |
| --- | --- | ---: | ---: | ---: |
| Hollow → Bellhollow base route | Light | 1,500s / 25m | 1.25 | 0.833333... |
| Same route at 2× effective speed | Light | 750s / 12m30s | 0.625 | 0.416666... |
| Four hours of ordinary Light work | Light | 4h | 12 | 8 |
| Slice-8 Rest | None | 1,800s / 30m | 0.975 | 0.75 |
| 30s of Extreme execution | Extreme | 30s | 0.0525 | 0.026666... |
| 30s of Heavy execution | Heavy | 30s | 0.04 | 0.0225 |

Short routes are therefore cheap enough that the early player is not forced into supply micromanagement. Water becomes strategically relevant only as the player succeeds at staying active for many hours.

---

# 8. Semantic need bands

These values are authoritative gameplay states for Agent 30/Agent 40 to project. They do not add hidden performance penalties in Slice 9.

## Hydration

| Value | State | Slice-9 mechanical effect |
| ---: | --- | --- |
| 70–100 | Comfortable | none |
| >40 and <70 | Thirsty | warning/information only |
| >15 and <=40 | Dehydrated | warning/information; routine auto-drink eligible at <=40 |
| >0 and <=15 | Severe | strong warning/information only |
| 0 | Depleted | Hydration zero-state Health pressure |

## Satiety

| Value | State | Slice-9 mechanical effect |
| ---: | --- | --- |
| 70–100 | Fed | none |
| >40 and <70 | Hungry | warning/information only |
| >15 and <=40 | Famished | warning/information; routine auto-eat eligible at <=35 |
| >0 and <=15 | Starving | strong warning/information only |
| 0 | Depleted | Satiety zero-state Health pressure |

Slice 9 does **not** add slower movement, slower actions, weaker combat, worse Skill learning, impaired Mastery, or Health-recovery scaling merely for being in a nonzero low band. The strategic penalty is the approaching zero-state Health pressure and supply requirement.

---

# 9. Exact zero-state Health interaction

Hydration/Satiety never bypass Health and never create their own death engine.

## 9.1 Zero Hydration

At **Hydration == 0**:

- Hydration stays at 0 until restored.
- Health loses **12 Health per lived in-loop hour**.
- Health pressure starts at the exact instant after Hydration reaches zero. There is no retroactive damage for time before the zero crossing.
- Exertion does **not** multiply the 12/hour Health pressure.
- Replenishing Hydration above zero removes this component immediately for subsequent lived time.
- Setting or crossing Hydration to zero does not itself kill the player.

With full Health and no other danger, a Light-only no-water body reaches Hydration zero at 33h20m and would reach Health zero 8h20m later, at approximately 41h40m. Water therefore matters before the ordinary 48-hour deadline without zero being arbitrary instant death.

## 9.2 Zero Satiety

At **Satiety == 0**:

- Satiety stays at 0 until restored.
- Health loses **4 Health per lived in-loop hour**.
- Damage begins only for lived time after the exact zero crossing.
- Exertion does **not** multiply the 4/hour Health pressure.
- Replenishing Satiety above zero removes this component immediately.
- Zero Satiety does not directly kill.

This is intentionally one third of the Hydration zero-state rate.

## 9.3 Both zero

The pressures **add**.

- Hydration zero contributes 12 Health/hour.
- Satiety zero contributes 4 Health/hour.
- Both zero contribute **16 Health/hour**.

If an authored Slice-8 Method danger is also active, the independent rates add:

**TotalHealthDamageRate = MethodDangerRate + HydrationZeroRate + SatietyZeroRate**

Example: a 95 Health/hour dangerous Method while both needs are zero produces 111 Health/hour total pressure.

Need depletion never changes Slice-8 danger authoring and never invents a separate fatal flag.

## 9.4 Fatal ordering

All fatal survival outcomes remain:

**Health <= 0 → normal Slice-8 death/end-loop flow**

Preserve Slice-8 ordering:

- only genuinely lived execution before zero is credited;
- action/task time advances only through the fatal instant;
- completion-only rewards are suppressed if Health reaches zero at the same instant as nominal action completion;
- no dehydration-death or starvation-death flag exists;
- the loop summary/death flow may record causal provenance, but Health is still the fatal state.

---

# 10. Exact event integration and boundary handling

Need drain must be invariant to simulation chunk size.

Agent 40 may integrate analytically or through the existing bounded execution path, but results must behave as though simulation is split at the earliest relevant boundary:

1. routine auto-use threshold crossing;
2. Hydration zero;
3. Satiety zero;
4. Health zero under the currently active damage-rate composition;
5. task completion;
6. existing catastrophe/deadline boundary.

Within a lived interval:

- drain the needs for the exact lived segment;
- apply any currently active zero-state Health pressure for only the portion after the relevant need is zero;
- apply Slice-8 Method danger for the same exact lived segment where applicable;
- process auto-consumption at the threshold boundary before simulating later time;
- continue with the new state.

A one-hour simulation, two half-hour simulations and many smaller chunks must produce the same state within normal floating tolerance.

If a need reaches zero at exactly the instant a safe action completes, there is no zero-state Health damage for a zero-duration instant. Completion may resolve normally. If completion grants a routine supply, the normal post-grant auto-use reconciliation may then replenish the need before further lived time.

If Health reaches zero at the same instant as an action completion, Slice-8 death ordering remains authoritative and completion grants do not rescue the player.

---

# 11. Minimum water-supply vertical slice

Story has approved the existing Hollow Cold Spring as the canonical first remembered water source.

## 11.1 Resource

**Resource/content id:** water_portion  
**Display meaning:** Water portion / ordinary carried water  
**Start amount:** 0  
**Loop-local:** yes  
**Restore:** +40 Hydration per unit  
**Use policy:** routine  
**Routine priority:** 100  
**Physical carry cap:** none in Slice 9; encumbrance/carry-cap simulation is explicitly out of scope.

One unit is an abstract ordinary carried portion. Slice 9 does not model bottle size, container durability or individual sips.

## 11.2 Acquisition action

**Action id:** act_fill_water_at_hollow_spring  
**Region:** amulet_hollow  
**Source:** existing Cold Spring  
**Knowledge gate:** existing persistent Journal topic poi_hollow_spring  
**Category:** Gather  
**Exertion:** Light  
**Base time:** 300 in-loop seconds  
**Resource cost:** none  
**Completion grant:** +2 water_portion  
**Repeatable:** yes  
**Renewable in loop:** yes; the spring is a reliable physical source  
**Direct meter restore:** none beyond normal routine-consumption policy after the new inventory exists.

The 300 seconds themselves consume needs normally. If Hydration is already <=40 when the action completes, the newly acquired routine water immediately goes through the normal auto-use reconciliation; one portion is consumed if needed, and the remainder stays carried.

Cancellation before completion grants no water. Lived-time Hydration/Satiety drain is not refunded.

## 11.3 Persistence

The physical water resets.

The location Knowledge is already persistent through poi_hollow_spring and remains so. No new persistent “water owned” state is created.

Bellhollow's public well is Story-approved as an obvious later/secondary safe refill source, but the **minimum Slice-9 implementation does not need a second water action** to prove the mechanic. Agent 00 may include the public-well interaction only if cross-discipline route acceptance demonstrates a concrete need; Agent 40 must not invent it independently.

---

# 12. Minimum food-supply vertical slice

Current production content has no food resource. Story approves ordinary Bellhollow travel provisions as the minimum believable abstraction.

## 12.1 Resource

**Resource/content id:** food_ration  
**Display meaning:** Travel ration / ordinary food portion  
**Start amount:** 0  
**Loop-local:** yes  
**Restore:** +35 Satiety per unit  
**Use policy:** routine  
**Routine priority:** 100  
**Physical carry cap:** none in Slice 9.

No calories, macros, ingredient quality, spoilage or meal composition exist.

## 12.2 Acquisition action

**Action id:** act_buy_travel_provisions  
**Region:** village_bellhollow  
**Source:** existing Bellhollow market/community provisioning fiction  
**Knowledge gate:** none beyond legitimate access to Bellhollow; ordinary market food is not a hidden revelation  
**Category:** Social  
**Exertion:** None  
**Base time:** 300 in-loop seconds  
**Resource cost:** 4 gold  
**Completion grant:** +2 food_ration  
**Repeatable:** yes  
**Renewable in loop:** yes while the player can pay the current-loop gold cost  
**Direct meter restore:** none beyond normal routine-consumption after acquisition.

This deliberately reuses the existing resource/action economy. It does not add a food-shop subsystem.

Current production already lets the player turn Hollow herbs into Bellhollow gold. Two rations for four gold make provisioning meaningful without requiring a separate hunting/cooking slice.

If the purchase is cancelled after its current upfront method cost has been paid, existing no-refund action semantics remain authoritative; no ration is granted.

## 12.3 Persistence

Physical rations reset with the loop. Bellhollow/location knowledge follows existing persistent route/world knowledge. Slice 9 adds no permanent ration stock.

---

# 13. Ordinary consumption semantics

## 13.1 Time cost

Consuming an already-carried ordinary survival portion takes **0 additional in-loop seconds** in Slice 9.

Rationale:

- acquisition/provisioning already costs in-loop time;
- routine eating/drinking is abstracted into the lived activity;
- adding a separate drink/eat action every threshold crossing would recreate click maintenance.

The zero-time state transition cannot pause or extend the catastrophe clock.

## 13.2 Manual consumption

Manual use remains possible for player agency.

- A player may manually consume one eligible survival-restoring resource when its target need is below 100.
- Exactly one inventory unit is consumed per manual command.
- The need increases by the authored restore amount, clamped at 100.
- Manual use takes 0 in-loop seconds.
- Manual use at target need 100 is rejected and spends nothing.
- Routine and protected survival supplies may both be manually used.
- Manual use never grants Skill, Mastery, Knowledge or persistent progression.

Routine auto-use remains the normal path; manual use is an optional early top-up or use of a protected/special supply.

---

# 14. Routine auto-consumption — exact policy

Routine auto-consumption is implementation-critical and deterministic.

## 14.1 Trigger thresholds

- **Hydration auto-drink threshold: <= 40**
- **Satiety auto-eat threshold: <= 35**

The comparison is inclusive.

## 14.2 Qualifying item

Only resources explicitly authored with:

- a survival-restoration target;
- a positive finite restoration amount;
- **usePolicy = routine**;
- a valid deterministic priority;

qualify.

Merely restoring Hydration/Satiety does not make an item routine.

## 14.3 Trigger moments

Run routine reconciliation:

1. at the exact downward crossing into or below the threshold during lived simulation;
2. immediately after a qualifying routine resource is acquired;
3. immediately after load/repair before additional offline/live time is simulated;
4. immediately before beginning a new time-advancing activity if the need is already <= threshold.

These are state transitions, not wall-clock events.

## 14.4 Quantity and repeat behavior

At one reconciliation event, per need:

1. if need > threshold, stop;
2. gather eligible routine supplies with at least one whole unit available;
3. sort by priority ascending;
4. break equal-priority ties by resource id ascending;
5. consume exactly one unit from the first supply;
6. restore the authored amount, clamped to 100;
7. if need is still <= threshold, repeat;
8. otherwise stop.

Therefore several items **may** be consumed in one event, but only when one item is insufficient to lift the meter above its threshold.

With the Slice-9 shipped items:

- Hydration 40 + one water_portion → 80, so only one is used;
- Satiety 35 + one food_ration → 70, so only one is used.

## 14.5 Player opt-out

There is **no player opt-out for resources authored as routine in Slice 9**.

This is deliberate: routine classification is the authoring promise that the item exists to remove repetitive self-care clicks. If an item's timing is strategically important, it must be authored as protected rather than asking the player to babysit an auto-use toggle.

No Survival settings page or disabled placeholder is added.

## 14.6 During actions and travel

Routine auto-use remains active during:

- actions;
- travel;
- exploration;
- training/study;
- Rest;
- safe offline-simulated work;
- dangerous committed action execution.

For a dangerous Method, the mechanic still resolves at the exact threshold. Presentation must treat the action duration as an abstract interval containing natural micro-pauses; it must not narrate literal mid-sword-swing drinking. Auto-use adds no extra time and does not cancel/restart the Method.

This rule avoids an exploit where cancelling immediately before a threshold would be required to drink.

## 14.7 Exact zero

If routine supply exists, normal threshold reconciliation should have consumed it before the meter can reach zero.

If a meter is already zero and routine supply later becomes available, acquisition/load/start reconciliation consumes according to the same policy before later lived time. Replenishment above zero stops that need's Health pressure immediately.

## 14.8 Insufficient inventory

With no qualifying inventory:

- the need keeps draining through the threshold;
- no phantom supply is created;
- the low/depletion transition may produce feedback once;
- at zero, its Health pressure begins;
- acquiring a valid routine item later triggers normal reconciliation.

---

# 15. Routine versus protected/special supplies

Add one generic authoring distinction to survival-restoring resources:

**usePolicy = routine | protected**

### routine

- eligible for threshold auto-consumption;
- must have deterministic priority;
- still manually consumable.

### protected

- never auto-consumed;
- manually usable only;
- priority is irrelevant/prohibited.

Rare healing items, magical consumables, expensive special food and future quest-relevant consumables must not be silently consumed.

If they do not restore Hydration/Satiety, they do not use this metadata at all. A Health potion remains a Health item, not a “food” just because it is consumable.

The engine must never infer routine status from:

- resource id;
- display name;
- category;
- price;
- icon;
- restoration target alone.

---

# 16. Feedback and logging

Gameplay produces deterministic semantic events; UX decides the final visual treatment.

For each reconciliation batch, produce enough engine result data to identify:

- automatic versus manual use;
- resource id;
- quantity consumed;
- target need;
- before value;
- after value;
- inventory remaining.

Do not log drain ticks.

Recommended Activity batching:

- one Activity entry per affected need per reconciliation event;
- if multiple items were consumed in the same event, coalesce them;
- safe offline reconciliation that auto-uses several supplies must not create dozens of toast/live-region events.

A downward threshold crossing with no supply may produce one “no routine supply available” pressure event for that crossing. Staying below the threshold does not repeat it each tick. Replenishing above the threshold and later crossing again may create a new event.

Entering zero Health pressure creates one causal transition event. Ongoing Health loss is not logged every simulation chunk.

---

# 17. Offline behavior

Needs drain only for legitimate simulated offline game time.

Current Loopbound rules already require a deliberately progressing activity for offline progress. Slice 9 preserves that boundary.

## 17.1 No activity

If away wall-clock time passes with no active activity and in-loop time advances by 0:

- Hydration loss = 0;
- Satiety loss = 0;
- zero-state Health pressure = 0;
- no routine supply is consumed merely because real time passed.

## 17.2 Offline-safe activity

If an offline-safe activity legitimately advances 1,800 in-loop seconds at Light:

- Hydration loses exactly 1.5 before any threshold/restoration boundary handling;
- Satiety loses exactly 1.0;
- routine supplies may auto-consume at the same exact thresholds as live play.

Offline simulation must use the same survival integration semantics, not a separate approximate metabolism rule.

## 17.3 Dangerous tasks

Slice-8 positive Method danger remains governed by Slice-8's offline restriction. Slice 9 does not make those dangerous tasks offline-safe.

A task that is otherwise offline-safe can nevertheless reach need zero during legitimate offline progress. Zero-state Health pressure then applies. If Health reaches zero, offline simulation stops at the exact fatal in-loop time and normal death/summary settlement runs. The remainder is not simulated after death.

This is not unsimulated wall-clock punishment: it is the consequence of in-loop time the player deliberately allowed the game to simulate.

---

# 18. Rest interaction and the zero-state exploit

Slice-8 Rest remains:

- 1,800 in-loop seconds;
- Rest / None;
- +20 Health on completion;
- no resource cost;
- completion-based;
- repeatable while below full Health;
- no passive regeneration.

Slice 9 does **not** change its duration or +20 amount.

For a normal 30-minute Rest:

- Hydration loss = 0.975;
- Satiety loss = 0.75;
- routine auto-consumption remains active;
- zero-state Health pressure, if already active, continues during lived time.

## 18.1 Explicit Gameplay reconciliation

A real contradiction exists if Rest can be started indefinitely at zero needs: +20 every 30 minutes can out-heal 12/hour dehydration and 4/hour starvation, making water/food strategically optional.

Therefore add this binding availability rule:

**Rest and tend yourself may start only while Hydration > 0 AND Satiety > 0.**

This should be authored through a generic need condition, not hard-coded by action id.

If Rest begins above zero and a need reaches zero during that final Rest:

- the Rest may finish normally if Health survives;
- its +20 completion grant remains unchanged;
- afterward, because the meter is zero, another Rest cannot start until that need is replenished.

This closes the repeatable zero-meter Rest loop without changing Slice-8 recovery numbers or creating nutrition-scaled healing.

A player carrying routine supply will auto-consume before/at the threshold normally, so ordinary prepared Rest remains smooth.

---

# 19. Cancellation semantics

Need drain corresponds to lived elapsed time.

When a cancellable activity is abandoned:

- Hydration/Satiety already spent for lived time remain spent;
- zero-state Health damage already taken remains;
- auto-consumed resources remain consumed;
- no metabolic refund exists;
- no resource-restoration rollback exists;
- normal existing action-cost no-refund semantics remain.

Cancelling before a future threshold is legitimate: if the player stops living that activity's time, no later drain occurs.

Cancelling just before a threshold and restarting does not reset the meter, so the same threshold is reached after the remaining lived time. There is no exploit.

Committed Slice-8 dangerous Methods remain un-cancellable according to their existing rules.

---

# 20. Save/reload and atomicity

Save/reload must preserve one coherent snapshot:

- Hydration;
- Satiety;
- Health;
- active task/time remaining;
- current-loop resources;
- any routine supply already consumed.

Auto-consumption must mutate “resource decremented + need restored” as one synchronous gameplay transition before notifying/saving. A reload cannot replay a consumed item because the inventory decrement is already part of the same state.

If an imported/old snapshot legitimately contains need <= threshold and routine supply still present, the one load reconciliation is allowed to consume it according to current policy. After that, the restored need/inventory state is canonical.

Saving/reloading around a threshold must produce the same final state as uninterrupted simulation.

---

# 21. Fixed 48-hour catastrophe deadline

Hydration/Satiety do not:

- extend the deadline;
- shorten the deadline;
- pause the deadline;
- add extra loop time;
- modify doom-clock values.

Ordinary baseline remains **48 in-loop hours**.

Zero-time routine eating/drinking does not freeze the clock; it simply consumes no additional lived seconds.

Existing separately approved world-state deadline changes are outside Slice 9 and remain untouched. Survival progression is not a way to reproduce them.

---

# 22. Anti-exploit analysis

## Intentional dehydration farming

No Hydration loss, Hydration zero, dehydration Health damage or dehydration death grants Skill, Mastery, Aptitude, Knowledge, source discovery or any Survival XP.

A productive activity performed while dehydrated earns only its normal lived execution learning. Dehydration shortens the usable body lifetime; it never multiplies learning. Suffering itself is not a teacher.

## Intentional starvation farming

Same rule. Starvation Health pressure gives no persistent progression and no learning multiplier.

## Zero-meter Health-damage farming

No damage-derived ledger exists. Damage cannot unlock a Method, source, Skill or Mastery. Repeated known suffering produces nothing.

## Skipping provisions as a tactical choice

A player may deliberately skip a water/food detour and accept later Health pressure to save route time. That is legitimate agency, not an exploit, because it trades one finite resource (Health/body lifetime) against the fixed time budget and provides no persistent suffering bonus.

## Cancelling before supply triggers

Drain is retained. Restarting continues from the same need value. If threshold was not yet crossed, no item is owed; if it was crossed, routine reconciliation already occurred atomically.

## Save/reload around auto-consumption

Resource decrement and restoration are atomic. Load reconciliation is deterministic. A consumed item cannot reappear and a threshold cannot duplicate restoration.

## Repeated manual consumption

Each command consumes one unit, target need clamps at 100, and use at 100 is rejected. There is no overheal/overhydration bank and no persistent reward.

## Offline exploits

No active simulated activity means no need drain and no progression. Offline-safe simulated time uses exactly the same needs. Slice-8 dangerous task restrictions remain. Death truncates offline simulation.

## Rest loops

Rest cannot start at Hydration 0 or Satiety 0. One Rest that crosses a need to zero can finish once, but cannot be repeated until replenished. Rest therefore cannot substitute indefinitely for water or food.

## Route-time manipulation

Faster learned routes use less because they genuinely consume less time. This is intended progression. There is no second route-efficiency survival multiplier and no metabolism discount for route Mastery.

## Supply stockpiling

There is no carry cap in Slice 9. Stockpiling is bounded by current-loop acquisition time/cost and all physical stock resets. Because encumbrance is explicitly excluded, adding an arbitrary cap solely to punish stockpiling would be a parallel system. Large stock is not persistent progression.

---

# 23. Smallest reusable authoring architecture

Prefer existing primitives and add only the Survival pieces that do not already exist.

## 23.1 Loop state

Add explicit loop-local numeric fields:

- hydration;
- satiety.

Do not put them in persistent progress.

## 23.2 Balance configuration

Add one Survival-needs balance block containing:

### Hydration

- baseDrainPerHour = 3.0
- autoUseThreshold = 40
- zeroHealthDamagePerHour = 12

### Satiety

- baseDrainPerHour = 2.0
- autoUseThreshold = 35
- zeroHealthDamagePerHour = 4

### Exertion multipliers

The exact table from section 3 for every canonical exertion.

Maximum/start/reset 100 remain model invariants like Slice-8 MAX_HEALTH rather than progression-authored values.

## 23.3 Resource restoration metadata

Extend ResourceDef with one optional generic Survival-restoration descriptor equivalent to:

- target need: hydration | satiety;
- restore amount;
- usePolicy: routine | protected;
- priority for routine resources.

The exact property names are implementation detail; the semantics above are not.

Do not hard-code water_portion or food_ration into engine rules.

## 23.4 Generic need condition

Add a reusable content condition capable of expressing:

**need is above a finite threshold**

It must identify the target need rather than infer from action id. Slice 9 uses it to require Hydration >0 and Satiety >0 for Rest start.

Do not create an action-id exception for act_rest_tend_self.

## 23.5 Time/exertion drain helper

One engine-owned survival integration path should accept:

- lived seconds;
- resolved exertion;
- current needs;
- current routine inventory;
- current Health pressure context.

Actions/travel/study/offline should not each implement their own formula.

## 23.6 Need restoration helper

One generic helper consumes a resource and restores its authored target need with clamp-to-max semantics.

## 23.7 Zero-state Health pressure

Reuse Slice-8 Health as the sole body-failure authority. Need depletion contributes additive Health damage rates into the lived-time simulation; it does not own a parallel death engine.

## 23.8 Existing content primitives retained

Use existing:

- resource grants/costs;
- Action/Method timing;
- Action/Method exertion resolution;
- TravelEdge exertion;
- School study semantics;
- persistent Journal topic poi_hollow_spring;
- loop-local resource reset;
- Slice-8 Health damage/death;
- Activity log.

---

# 24. Persistence and repair contract

## 24.1 Needs

For each of hydration and satiety:

1. field absent in an old save → 100;
2. present finite 0..100 → preserve exact value;
3. present finite <0 → 0;
4. present finite >100 → 100;
5. present NaN/non-finite/wrong type/null → 0.

No malformed current-body value repairs upward to a gameplay advantage.

## 24.2 Same-loop partial values

Do not round simulation state for persistence. UI may format separately. Save/load preserves full numeric simulation precision.

## 24.3 Ended-loop saves

Repair ended body's values but do not advance, auto-drain or auto-consume behind the summary. The ended body remains ended.

Beginning the next loop creates 100/100 and zero physical supply inventory.

## 24.4 Supply resources

For resources carrying Survival-restoration metadata:

- missing same-loop resource key behaves as 0, matching existing resource fallback;
- non-finite/invalid or negative imported quantity must not become free supply;
- routine consumption requires at least one whole unit;
- shipped water/food acquisition grants whole units.

Do not create persistent supply inventory.

---

# 25. Static and runtime/editable validation

Repository validation and runtime/editable validation must enforce the same contract.

## 25.1 Balance validation

Reject:

- missing Hydration/Satiety need config;
- non-finite or <=0 base drain;
- non-finite or <=0 zero-state Health damage;
- thresholds outside 0..100;
- missing canonical exertion multiplier;
- unknown exertion keys;
- non-finite or <=0 exertion multipliers.

Also assert gameplay invariants:

- Hydration base rate > Satiety base rate;
- effective Hydration rate > effective Satiety rate at every canonical exertion;
- Hydration zero Health rate > Satiety zero Health rate.

## 25.2 Supply metadata validation

Reject:

- unknown need id;
- restore <=0 or non-finite;
- restore >100 for the Slice-9 normalized meter;
- unknown usePolicy;
- routine item without a finite non-negative integer priority;
- protected item attempting to participate in routine priority;
- malformed supply metadata.

Existing reference validation must still reject actions/grants/costs that point to unknown resource ids.

## 25.3 Need-condition validation

Reject:

- unknown need id;
- non-finite threshold;
- threshold outside 0..100;
- malformed comparison authoring.

## 25.4 Runtime safety

Editable/imported content must fail closed rather than silently granting free survival:

- invalid Survival balance must be rejected before simulation;
- malformed supply metadata is not auto-use eligible;
- invalid need restoration cannot increase a meter;
- no NaN may enter a need/Health clock.

---

# 26. Deterministic required tests

Agent 40 must add tests at model/engine/content/E2E layers as appropriate. These are acceptance requirements.

## State and reset

1. Fresh loop starts Hydration 100 / Satiety 100.
2. Ordinary next-loop reset restores both to 100.
3. Same-loop save/load preserves values such as 63.25 / 71.5 exactly within serialization precision.
4. Active-task same-loop save/load does not refill needs.
5. Old save missing Hydration repairs to 100.
6. Old save missing Satiety repairs to 100.
7. Present malformed/non-finite Hydration repairs to 0.
8. Present malformed/non-finite Satiety repairs to 0.
9. Negative values clamp to 0.
10. Values above 100 clamp to 100.
11. Ended save does not drain/auto-consume while behind summary; next loop is 100/100.

## Baseline drain and exertion

12. One lived Light hour from full gives Hydration 97 / Satiety 98.
13. Hydration loss is greater than Satiety loss for the same lived interval at every exertion.
14. One lived hour at None loses 1.95 / 1.5.
15. One lived hour at Moderate loses 3.75 / 2.3.
16. One lived hour at Heavy loses 4.8 / 2.7.
17. One lived hour at Extreme loses 6.3 / 3.2.
18. Different simulation chunking produces the same final needs.

## Travel and Mastery

19. Base 1,500-second Light Hollow→Bellhollow travel loses 1.25 Hydration and 0.833333... Satiety when no threshold fires.
20. A 750-second effective version loses 0.625 / 0.416666..., proving shorter learned routes naturally use less.
21. No additional route-Mastery survival multiplier exists.

## Rest

22. A 1,800-second Rest loses exactly 0.975 Hydration / 0.75 Satiety before relevant boundary reconciliation.
23. Rest still restores exactly +20 Health on successful completion.
24. Cancelling Rest before completion restores 0 Health but retains lived need drain.
25. Rest cannot start at Hydration 0.
26. Rest cannot start at Satiety 0.
27. Rest begun above zero may cross to zero and finish once if Health survives; another Rest is then unavailable until replenishment.
28. Rest's zero resource cost remains unchanged.

## Dangerous execution

29. Thirty seconds of Slice-8 Swordplay at resolved Extreme loses 0.0525 Hydration / 0.026666... Satiety in addition to unchanged Slice-8 Method danger.
30. Thirty seconds of Heavy Evocation loses 0.04 / 0.0225 in addition to unchanged Slice-8 Method danger.
31. Need integration does not alter the 95 Health/hour authored sentry danger at nonzero needs.
32. Slice-8 completion/death ordering remains intact.

## Cancellation

33. Cancelling after 600 lived Light seconds retains 0.5 Hydration / 0.333333... Satiety loss.
34. Restarting does not restore needs.
35. Auto-consumed supplies are not refunded by cancellation.

## Offline

36. Offline-safe 1,800-second Light simulation loses exactly 1.5 Hydration / 1 Satiety.
37. No active activity + arbitrary wall-clock absence produces zero need drain.
38. Sim-pausing/non-advancing state produces zero need drain.
39. Routine supply use during legitimate offline simulation matches live simulation.
40. A safe offline activity that reaches Health zero through need depletion stops at the exact fatal in-loop instant.
41. Slice-8 positive-danger task remains blocked from offline progress.

## Mastery / Skill non-double-counting

42. A faster mastered action consumes proportionally less only because effective lived duration is lower.
43. Holding duration and exertion constant while changing Skill/Mastery does not alter per-second metabolism.
44. No persistent metabolism reduction/max increase is created.

## Zero Hydration

45. Setting Hydration to 0 does not instantly change Health.
46. One lived hour at Hydration 0, Satiety >0 and no Method danger loses exactly 12 Health.
47. Hydration remains 0 until restored.
48. Zero-Hydration Health loss is 12/hour at None and also 12/hour at Extreme.
49. If Hydration reaches zero partway through an interval, Health damage applies only to the post-zero portion.
50. Restoring Hydration >0 removes the 12/hour component immediately.

## Zero Satiety

51. Setting Satiety to 0 does not instantly change Health.
52. One lived hour at Satiety 0, Hydration >0 loses exactly 4 Health.
53. Satiety remains 0 until restored.
54. Exertion does not multiply the 4/hour Health pressure.
55. Restoring Satiety >0 removes it immediately.

## Both zero / Health composition

56. Both zero for one lived hour loses exactly 16 Health with no other danger.
57. Both zero during a 95/hour dangerous Method composes to 111 Health/hour.
58. Health <=0 still uses normal Slice-8 death/reset.
59. No direct dehydration/starvation endLoop path or death flag exists.
60. Death at the same instant as Method completion still wins per Slice 8.

## Water vertical slice

61. water_portion starts at 0 and resets to 0 next loop.
62. act_fill_water_at_hollow_spring is unavailable before legitimate poi_hollow_spring Knowledge.
63. Existing persistent spring Knowledge makes the source available in later loops.
64. The action takes 300 seconds at Light and grants exactly two water_portion on completion.
65. Cancellation grants zero water.
66. One water_portion restores exactly +40 Hydration, clamped at 100.
67. Spring action is repeatable/renewable within the loop.

## Food vertical slice

68. food_ration starts at 0 and resets to 0.
69. Bellhollow provisions action costs exactly 4 gold, takes 300 seconds at None, grants exactly two food_ration on completion.
70. Insufficient gold blocks purchase through existing affordability rules.
71. Cancellation after current upfront cost follows existing no-refund semantics and grants no ration.
72. One food_ration restores exactly +35 Satiety, clamped at 100.

## Routine auto-consumption

73. Crossing Hydration from above to exactly 40 with water available consumes one routine water and restores to 80.
74. Crossing Satiety to exactly 35 with ration available consumes one and restores to 70.
75. Trigger comparisons are inclusive.
76. No inventory means no phantom consumption; meter continues downward.
77. Acquiring routine supply while already below threshold immediately reconciles.
78. Starting an activity while already below threshold immediately reconciles before later lived time.
79. If one test fixture's small restore leaves the meter <=threshold, multiple routine items may consume in the same event until it rises above threshold or inventory empties.
80. Lower numeric routine priority wins.
81. Equal priority is deterministic by resource id.
82. Player cannot disable shipped routine auto-use in Slice 9.
83. Manual routine consumption below max consumes one item and takes 0 in-loop seconds.
84. Manual use at max spends nothing.

## Protected resources

85. A protected Hydration-restoring test resource is never auto-consumed.
86. A protected Satiety-restoring test resource is never auto-consumed.
87. Protected resources remain manually usable when otherwise valid.
88. A rare healing/magical resource without Survival metadata is never considered by routine policy.

## Save/reload and atomicity

89. Save after auto-use preserves both restored need and decremented inventory.
90. Reload does not consume a second copy when need is already above threshold.
91. Save just before a legitimate threshold and continue versus save/reload/continue produces the same state.
92. Imported state below threshold with routine supply reconciles once and becomes canonical.
93. Malformed need state cannot produce a free full refill.

## Health regression

94. Fresh Slice-8 Health remains 100.
95. Slice-8 safe lived time with nonzero needs still does not passively drain/regenerate Health.
96. Slice-8 Rest remains 1,800 seconds / +20.
97. Slice-8 sentry danger, fatal truncation, completion suppression and retained lived learning remain intact.
98. Need damage itself grants no Skill/Mastery/Knowledge.
99. Need depletion does not reveal hidden Slice-7 Methods.

## Fixed deadline

100. Hydration/Satiety changes do not mutate doomClock.totalDurationSec.
101. Auto-consumption does not pause or extend doom-clock elapsed time.
102. Ordinary 48-hour deadline behavior remains unchanged.

## UX/E2E integration

103. Agent-30 progressive-disclosure acceptance remains possible without hidden future-meter placeholders.
104. Routine item quantity/restore/policy can be projected from engine/content truth.
105. Auto-use yields one coherent Activity event rather than per-tick spam.
106. Zero-state Health pressure exposes trustworthy causal provenance for UX.
107. 400 CSS px / 1.3× text-scale acceptance remains free of horizontal overflow when all three needs are legitimately visible.

---

# 27. Cross-discipline reconciliation

## Story — compatible

Landed Story ends STORY READY and introduces no Gameplay blocker.

This Gameplay handoff explicitly uses Story's approved anchors:

- existing Hollow Cold Spring as the first persistent water-source Knowledge;
- mundane carried water;
- ordinary Bellhollow travel provisions as the minimum food abstraction;
- no container-management subsystem;
- no cooking/nutrition simulation;
- no magical explanation for ordinary supplies;
- no learning reward from deliberate deprivation.

Gameplay intentionally does **not** require a new Bellhollow water action in the minimum vertical slice. Story's public well remains a valid later/secondary source if Agent 00 finds a concrete route-balance reason to include it.

For dangerous-action auto-use, mechanics resolve continuously at the threshold because that is the only cancellation/offline-safe deterministic rule. Story presentation should interpret long Method duration as including natural micro-pauses rather than narrating literal drinking during a sword strike.

No Story conflict remains.

## UX — compatible

Landed UX ends UX READY.

This file supplies the Gameplay-owned values UX requested:

- maxima: 100/100;
- drain rates: 3.0/hour and 2.0/hour baseline;
- exact exertion table;
- semantic bands;
- auto-use thresholds 40 / 35;
- restoration +40 water / +35 ration;
- no player opt-out for routine items;
- explicit routine/protected policy;
- zero-state Health rates 12/hour / 4/hour;
- additive both-zero behavior;
- exact Rest need cost and zero-start restriction;
- deterministic route/supply semantics.

Agent 30's responsive/accessibility hierarchy remains presentation authority.

## Slice-8 dependency — active final gate

Latest Slice-8 implementation reviewed immediately before this handoff:

**5427ef0fc2e4174b4e1d9577d4b41c2cf18fb00c**

At this HEAD, PR #9 includes model/engine/content/UI work plus Slice-8 Health unit/content/E2E tests. It remains an active PR, not independently accepted truth.

Agent 00 must refresh the finally accepted Slice-8 HEAD before implementation readiness, especially:

- Health-zero exact ordering;
- ended-save/summary behavior;
- Rest availability/content representation;
- method danger/offline restriction;
- Health causal provenance;
- responsive Health HUD.

If accepted Slice-8 behavior changes a seam, reconcile it in the owning discipline. Agent 40 must not silently choose new numbers.

---

# 28. Implementation ownership notes for Agent 40

The smallest coherent Slice-9 implementation should:

1. add loop-local hydration and satiety state;
2. add defensive repair/default rules;
3. add validated survival-needs balance config;
4. consume existing resolved exertion;
5. integrate need drain through actual lived simulation time;
6. compose zero-state Health pressure with Slice-8 Health;
7. extend ResourceDef with generic Survival restoration/use policy;
8. implement deterministic routine/manual use;
9. add generic need-above authoring for the Rest zero-state gate;
10. author the two minimum resources/actions;
11. reuse existing persistent spring Knowledge;
12. preserve loop-local resource reset;
13. route safe offline simulation through the same Survival arithmetic;
14. add static/runtime validation;
15. add deterministic tests and Agent-30-required E2E presentation work;
16. update CONTENT_AUTHORING.md and docs/gameplay/survival.md where implementation turns these planning rules into current authoring truth.

Do not create:

- a Hunger engine separate from need integration;
- a Dehydration death engine;
- a food-shop subsystem;
- a container-management subsystem;
- a Stamina/Fatigue meter;
- a permanent Survival-stat tree;
- a route-specific survival discount;
- a Mastery metabolism discount;
- story-id checks in core engine code.

---

# 29. Gameplay readiness verdict

No implementation-critical Gameplay number or rule remains open at the reviewed repository state.

Hydration/Satiety state, repair, baseline rates, exertion multipliers, exact lived-time formula, semantic bands, travel behavior, zero-state Health damage, both-zero composition, water/food vertical slices, routine/protected supply policy, auto-consumption thresholds/priority/repeat behavior, manual consumption, offline behavior, Rest interaction, cancellation, anti-exploit rules, authoring primitives, validation and deterministic acceptance are all settled.

Final **Slice-9 implementation readiness** remains gated on Agent-00 reconciliation against the independently accepted Slice-8 implementation. That is an integration gate, not a missing Gameplay decision.

GAMEPLAY READY
