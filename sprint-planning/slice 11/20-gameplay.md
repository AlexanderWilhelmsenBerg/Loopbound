# Agent 20 — Slice 11 Gameplay Mechanics & Balance handoff

**Status:** Gameplay planning only  
**Owner:** Agent 20 — Gameplay Mechanics & Balance  
**Workspace:** `mcp/slice-11-readiness` / Forgejo PR #13  
**Objective:** rescue / strict deadline transition / Act-1 acceptance

## 1. Exact reviewed state

Gameplay refreshed Forgejo and treated it as authoritative.

- `main`: `3ef3f10997da2ea12306f3669ef120cc38e02d63`.
- Slice-9 implementation PR #12 is merged; the current `main` contains the accepted Health/Hydration/Satiety, Skill and Mastery baseline used below.
- Slice-10 planning PR #11 is merged.
- Slice-10 implementation PR #14 exists separately on `mcp/slice-10-implementation`. At Gameplay's final pre-write refresh its exact candidate HEAD was `f1c77dbd1ac2e7e08fefcb4c8964db164143e666`, base `3ef3f10997da2ea12306f3669ef120cc38e02d63`, 15 commits ahead / 0 behind and mergeable, with required Forgejo checks still pending. Gameplay inspected its conditional TravelEdge timing, Back Lanes and Maren-treatment work and found no Slice-11 rescue/deadline implementation in that candidate. It remains **in progress**, not an accepted Slice-11 dependency.
- Slice-11 planning PR #13 exact peer-reviewed HEAD before this file was `9c3ddf79d8d601632023b6a8c1fd33bed9121314`.
- `10-story.md` and `30-ux.md` landed before Gameplay finalization, so this handoff incorporates them. Story selects two qualifying first-success lineages: existing `m_present_proof` cooperative unbinding and existing `m_disrupt_by_force` controlled decoupling. Existing `m_plead` is explicitly non-qualifying.
- Final Slice-11 implementation readiness still requires Agent 00 to refresh and reconcile this contract against the **independently accepted** Slice-10 implementation. Gameplay does not wait for that gate and does not modify Slice 10.

Gameplay reviewed current `AGENTS.md`, `plan.md`, `CONTENT_AUTHORING.md`, `CI_CHECKS.md`, the Act-1 Story contract, Slice-10 integrated Gameplay contract, current bandit/tower/Hollow/Bellhollow content, EventEngine, conditions/effects, loop creation/settlement, save repair, normal and offline time advancement, Skill/Mastery timing, Survival arithmetic and current Act-1 tests.

---

## 2. Gameplay ruling

Slice 11 should add **no Rescue stat, rescue minigame, second clock resource, permanent rescued checkbox or story-ID branch in core engine code**.

The smallest coherent implementation is:

1. a generic validated current-loop finite-state primitive;
2. a strict pre-completion in-loop boundary trigger for physical deadlines;
3. a generic catastrophe-deadline profile tied to the active current-loop state;
4. the two already-authored confrontation Methods becoming qualifying **only when their physical decoupling completes while elapsed time is strictly below 129600s**;
5. Story-owned knowledge/evidence deciding what timing precision may be presented;
6. current systems — Knowledge, Methods, Skill, finite Mastery, Travel Mastery, magic, supplies, Health and route shortcuts — making repeated rescue cheaper.

This preserves the core fantasy: the event physically resets, but the player's understanding and execution do not.

Canonical engine truths:

- uncorrected catastrophe: **172800s / 48h absolute from loop start**;
- terminal coupling: **129600s / 36h absolute from loop start**;
- corrected catastrophe after qualifying prevention: **432000s / 120h absolute from loop start**;
- a qualifying prevention completion must satisfy **completionElapsedSec < 129600**;
- equality loses;
- partial progress never changes either physical deadline.

---

## 3. Current-loop terminal-coupling state machine

### 3.1 Authoritative state

The minimum authoritative current-loop state is exactly:

~~~text
unresolved
  ├── qualifying prevention completed before 129600s ──> prevented
  └── 129600s boundary reached while unresolved ───────> coupled
~~~

No other transition is legal in Slice 11.

Semantics:

| State | Wren/Kestrel | Vane acceleration | Catastrophe state | Rescue availability |
| --- | --- | --- | --- | --- |
| `unresolved` | alive, captive/coupling not terminal | active | uncorrected 48h | qualifying intervention may still succeed |
| `prevented` | alive and physically decoupled this loop | stopped | corrected 120h | already achieved; duplicate transition is a no-op |
| `coupled` | dead this loop | irreversible for this loop | uncorrected 48h | physical rescue cannot resurrect them |

`coupled` is terminal **for the rescue state**, not for the loop. The loop continues until the uncorrected catastrophe or another ordinary loop-ending cause.

Do not duplicate friend truth into a persistent flag. Content that needs “friend alive/rescued/dead” should ask this loop-state machine (or a semantic helper derived from it), not a second independently writable truth.

Reset creates `unresolved` again.

### 3.2 Generic validated shape

Gameplay requires a generic content/state shape with these semantics; exact TypeScript naming may differ, but Agent 40 must not replace the semantics with story-specific conditionals.

Minimum content model:

~~~ts
interface LoopStateMachineDef {
  id: string;
  initialState: string;
  states: Array<{
    id: string;
    catastropheDeadlineProfileId?: string;
  }>;
  allowedTransitions: Array<{ from: string; to: string }>;
}

interface CatastropheDeadlineProfile {
  id: string;
  absoluteFromLoopStartSec: number;
  // deadline-specific loop-end wording is authored content, not Game.ts text
  expiryHeadline: string;
}
~~~

Slice-11 content conceptually defines:

~~~text
deadline profile "uncorrected" = 172800
deadline profile "corrected"   = 432000

terminal-coupling:
  initial unresolved -> profile uncorrected
  prevented          -> profile corrected
  coupled            -> profile uncorrected

allowed:
  unresolved -> prevented
  unresolved -> coupled
~~~

Only one current-loop state machine may control the catastrophe profile in the Slice-11 content set. Static/runtime validation should reject ambiguous multiple controllers rather than choosing “last writer wins”.

The existing `loop.worldState` scalar shelf may store the current state-machine value to minimize persisted model expansion. The DoomClock may retain `totalDurationSec` for existing callers, but it needs an authoritative profile identity or equivalent validated association so save repair can distinguish a legitimate corrected 432000s clock from corruption. A valid state's profile and `totalDurationSec` must agree.

### 3.3 New generic condition/effect/trigger

Required semantic primitives:

~~~ts
{ type: "loopState", stateMachineId, equals: stateId }

{ type: "transitionLoopState", stateMachineId, to: stateId }

{ type: "inLoopBoundary", sec: number }
~~~

`transitionLoopState`:

- permits only an authored allowed transition;
- moving to a state with a catastrophe profile **assigns that profile's absolute deadline from loop start**;
- never adds time;
- is atomic with the state transition;
- is idempotent when asked to transition to the already-active state;
- rejects `coupled -> prevented`;
- never grants player Knowledge by itself.

The existing `inLoopTimeAtLeast` trigger remains a normal post-step/tick narrative trigger. Do **not** silently change its historical ordering. `inLoopBoundary` is the strict physical-deadline primitive and participates in simulation step partitioning.

This keeps `129600`, Wren/Kestrel, Vane, tower IDs and 120h Story meaning out of core clock branches.

---

## 4. Deterministic boundary ordering

Current `Game.advanceLoop()` advances the clock and can complete a task before ordinary tick events run. Therefore an ordinary `inLoopTimeAtLeast:129600` event is insufficient: same-timestamp rescue completion could incorrectly fire first.

Slice 11 requires boundary-aware advancement.

For every simulation interval, determine the next relevant timestamp among:

- existing Health/Survival boundaries;
- current task completion;
- strict `inLoopBoundary` events;
- active catastrophe deadline;
- any existing engine boundary already used by the Survival/task loop.

Advance lived-time effects only to the earliest timestamp. At that timestamp:

1. preserve the existing Health rule that death at an exact completion tie prevents completion rewards;
2. active catastrophe expiry ends the loop before same-time task completion, preserving the current doom-clock tie behavior;
3. strict `inLoopBoundary` world transitions resolve **before** same-time task completion;
4. if still legal/alive, task completion resolves and may fire action-completion events;
5. normal post-step/tick events resolve afterward.

For the Slice-11 36h event, step 3 means unresolved coupling becomes `coupled` before a rescue task whose remaining time reaches zero at exactly 129600s can receive completion effects.

Large and partitioned ticks must produce the same state. The implementation must not rely on the incidental current 30-second internal stepping interval or on 129600 being divisible by 30.

A restored/offline state already at or beyond a due strict boundary must settle that boundary **before any new action can start or any zero-time completion can incorrectly claim success**.

---

## 5. Qualifying rescue mechanics

Story has now selected the fiction: qualifying prevention is **complete decoupling of Wren/Kestrel from the inner anchor field before terminal lock**.

The existing confrontation action should be extended, not replaced by a disconnected rescue system.

### 5.1 Cooperative evidence route — `m_present_proof`

Keep the existing mechanical lineage:

- location: `wizard_tower_inner`;
- authored base time: **1200s / 20m**;
- existing category/exertion: **Social / None**;
- existing availability core: `evidence_unified_proof` plus the existing evidence sufficiency contract;
- resource cost: **0**;
- existing ordinary Social/exact Mastery may reduce resulting duration;
- no special rescue speed multiplier.

Story will migrate what the retained evidence means. Gameplay does **not** increase the numeric evidence-count requirement merely because Story adds candidate-screening and Vane-authorization evidence. New evidence must not accidentally turn “collect more IDs with an `evidence_` prefix” into the dominant strategy.

This Method remains **non-committed** in Slice 11, matching current semantics. Stop remains available. Stopping:

- consumes the lived time already spent;
- follows existing no-refund behavior for any ordinary costs;
- grants no prevention;
- changes no deadline;
- may retain only ordinary lived Mastery/Skill learning already allowed by the action framework.

On completion while terminal state is `unresolved` and elapsed is `<129600`, the action-completion event transitions `unresolved -> prevented`. That single transition establishes the corrected absolute 432000s catastrophe profile.

The persistent proof is remembered between loops, but Story correctly requires Vane to be shown/demonstrated the case again physically in each loop if the cooperative route depends on his choice.

### 5.2 Force route — `m_disrupt_by_force`

Keep the existing mechanical lineage:

- location: `wizard_tower_inner`;
- authored base time: **1200s / 20m**;
- existing override: **Combat / Heavy**;
- requirements: **Evocation 3 + Mana Fusion 2**;
- cost: **60 mana**;
- existing ordinary Mastery/Skill/magic timing rules apply; no rescue-only stat;
- no new Health damage is added merely to make it look harsher. The current 60-mana cost and Heavy exertion already differentiate it; any future explicit danger requires a separate balance decision.

It should be discoverable only after the player has legitimately understood enough of the inner-anchor mechanism to conceive controlled decoupling. Use Story's retained anchor/bridge evidence as the discovery condition; do not expose it on first chamber entry solely because the engine knows the Method exists.

For the smallest Slice-11 change, keep current non-committed Stop semantics. Story's own ruling that partial disruption can be rebalanced/re-driven makes cancellation coherent. As above, stopping grants no partial prevention or deadline movement.

On qualifying completion before 36h it reaches the **same** `prevented` state and corrected absolute deadline as the cooperative route. The route is mechanically different; the world-state result is not.

### 5.3 Pleading — `m_plead`

`m_plead` remains **non-qualifying**.

- base: **600s / 10m**;
- Social / None;
- it may reveal Vane's explicit moral choice and legitimate Story Knowledge;
- it does not transition terminal state;
- it does not change the catastrophe deadline;
- it does not arbitrarily end the loop.

A player may learn from it and then act later if time remains.

### 5.4 Startability, completion and late failure

A qualifying Method's physical success condition includes:

~~~text
terminal coupling state == unresolved
AND completion elapsed < 129600
~~~

Starting while `unresolved` is allowed even if the protagonist has not learned the exact deadline; unknown information is allowed to hurt.

At the 36h boundary, if either qualifying Method is still active:

- resolve `unresolved -> coupled`;
- interrupt/clear the rescue task at the boundary;
- do not apply completion grants, corrected profile, friend-rescued state or completion Mastery;
- retain ordinary lived learning already earned before interruption;
- do not refund spent resources/time;
- emit one Story-owned observable failure result;
- continue the loop.

Once `coupled`, the rescue Method cannot start or later complete as a qualifying prevention. Other evidence/confrontation content may remain available if Story wants it, but it cannot resurrect Wren/Kestrel.

---

## 6. Rescue route and exact time budgets

These budgets deliberately use **authored base time before Mastery** unless stated otherwise. That makes acceptance conservative: accumulated Mastery can improve the route, but the first successful production proof does not depend on Agent 40 guessing a required rep count.

Persistent evidence/Knowledge can be collected over earlier loops. A successful rescue loop should not force the player to reread every paper; the physical gate, travel and decoupling still recur.

### 6.1 Conservative cooperative route from the Hollow

Assume the player has already legitimately learned:

- tower route from the command tent;
- Slip Past Him Method;
- Glyphs 2 for the tower gate;
- the unified evidence needed for cooperative unbinding.

Physical current-loop route:

| Step | Base time | Notes |
| --- | ---: | --- |
| Slip Past Him | 660s | Moderate, no authored Health damage |
| Hollow -> Forest Path | 900s | Light |
| Forest Path -> Tower Approach | 2400s | Light |
| Crack tower gate | 1800s | Light |
| Tower Approach -> Ritual Chamber | 300s | Light |
| Present proof / complete cooperative decoupling | 1200s | None |
| **Total** | **7260s** | **2h 01m** |

Strict latest-start cases at zero Mastery:

- already in Ritual Chamber before the 1200s intervention: **start < 128400s = 35h40m**;
- at Tower Approach before the 1800s gate: **start < 126300s = 35h05m**;
- at Forest Path before tower travel: **start < 123900s = 34h25m**;
- in the Hollow before Slip Past Him: **start < 122340s = 33h59m**.

Equality is not rounded into success. Example: beginning the 1200s intervention at exactly 128400s would complete at 129600s and **lose**.

A completion at 129599.999s succeeds; one at exactly 129600s fails.

### 6.2 Conservative force route, self-funded from current mana mechanics

A self-contained force proof can use the current Overchannel action rather than adding a rescue currency.

Two Overchannels:

- 2 x 900s = **1800s**;
- +80 mana total;
- enough for 60-mana controlled decoupling and, if desired, a 6-mana Evocation sentry Method.

Using Slip Past Him:

- two Overchannels: 1800s;
- Slip Past Him: 660s;
- Hollow -> Forest: 900s;
- Forest -> Tower: 2400s;
- gate: 1800s;
- inner travel: 300s;
- force decoupling: 1200s;
- **total: 9060s = 2h31m**;
- latest zero-Mastery start: **<120540s = 33h29m**.

Using Evocation on the sentry instead:

- two Overchannels: 1800s;
- Evocation sentry: 600s / 6 mana / about 15.83 Health danger at the current 95 Health/hour;
- remaining tower route + force as above;
- **total: 9000s = 2h30m**;
- latest zero-Mastery start: **<120600s = 33h30m**;
- mana budget after two Overchannels is 80 - 6 - 60 = **14 mana**.

This proves that the force route is feasible through existing magic investment without inventing a rescue resource.

### 6.3 Sword/Skill/Mastery route

The sword route remains a legitimate accumulated-execution route, but it must obey current Health math.

At 95 Health/hour from full 100 Health, the 13,500s west-sentry Swordplay attempt must resolve in **strictly less than 3789.474s** to survive because death wins an exact completion tie.

With no equipment timing modifier, that requires total action progression speed **>3.5625x**.

At the current combined Skill+Mastery cap of 8x, a fully compressed ordinary-sword sentry duration is 1687.5s. A route with the known 60s Hollow sword retrieval, that 1687.5s sentry, tower travel/gate and a 1200s cooperative intervention is **8347.5s = 2h19m07.5s** before any Travel/gate/confrontation Mastery reductions.

Do not count the camp's better sword as a pre-sentry optimization on the current topology: it sits **behind** the west sentry. Claiming it makes the opening sentry easier in the same loop would be fake route arithmetic.

### 6.4 Supplies and Slice-10 route composition

The conservative 7260s cooperative route drains, using accepted current Survival constants:

- Slip Past Him 660s Moderate: **0.6875 Hydration / 0.4217 Satiety**;
- 3600s total Light travel: **3.00 / 2.00**;
- 1800s Light gate: **1.50 / 1.00**;
- 1200s None cooperative intervention: **0.65 / 0.50**;
- total: about **5.84 Hydration / 3.92 Satiety**.

From full meters, the rescue is comfortably feasible without food/water chores and without retuning Survival.

That is intentional. Survival should matter on the **long expedition after rescue**, not tax every successful rescue loop with mandatory breakfast.

If Slice-10 Back Lanes/Maren lands as independently accepted, it composes naturally:

- Back Lanes can make a Bellhollow provisioning detour cheaper;
- Maren can recover pre-tower wounds;
- neither changes the 36h boundary;
- neither is a hidden rescue requirement.

Using the planned/implemented Back Lanes 900s Hollow->Bellhollow and 600s Bellhollow->Forest bases, plus a 300s provisions purchase, the cooperative route via Bellhollow is:

**8160s = 2h16m**, latest zero-Mastery start **<121440s = 33h44m**.

Its raw need drain is only about **6.50 Hydration / 4.38 Satiety**. The 15-minute detour plus 4 gold is dominated for the short rescue itself, but can be rational because two food rations support the unprecedented post-rescue days.

Cold Spring water is likewise unnecessary for the 2-hour rescue itself; taking 300s to fill water is preparation for what comes next.

### 6.5 Dominant and dominated strategies

Intended:

- accumulated route Knowledge and Travel Mastery reduce repeated launch cost;
- Slip Past Him is the fastest low-risk opening once legitimately discovered;
- Evocation is a viable short physical route at a mana/Health cost;
- sufficiently learned Swordplay converts a former wall into an execution route;
- cooperative proof trades prior evidence investment for no 60-mana finale cost;
- force trades magical capability/mana for independence from Vane's cooperation;
- supplies become valuable when the player intends to exploit the corrected world's extra days.

Not intended:

- waiting near 36h for a bonus;
- starting an intervention before 36h to “reserve” success;
- carrying a known sword on a Slip-only rescue merely to tick an equipment box;
- mandatory Bellhollow provisioning on every rescue;
- using the camp better sword as if it were reachable before the opening sentry;
- grinding a new Rescue stat;
- normal Skill/Mastery/Survival progression moving the catastrophe deadline.

---

## 7. Boundary matrix

| Case | Required result |
| --- | --- |
| qualifying completion at any elapsed `<129600` | `unresolved -> prevented`; Wren/Kestrel alive; active catastrophe deadline becomes **absolute 432000** |
| completion at 129599.999 | success |
| completion at exactly 129600 | coupling resolves first; rescue fails; no corrected deadline |
| completion after 129600 | already `coupled`; no resurrection; no corrected deadline |
| start before 36h, finish after | boundary interrupts/fails action at 36h; partial work buys **0s** |
| cancel before completion | no state/deadline change; ordinary lived learning only |
| one large tick crosses 36h | simulation splits at 129600; coupling resolves before later task completion |
| many partitioned ticks cross 36h | identical state/logically equivalent result to large tick |
| unresolved at 172800 | uncorrected catastrophe ends loop at 48h before same-time completion |
| prevented at 172800 | **no catastrophe**; old forecast may be narratively falsified once, but engine continues |
| prevented at 432000 | corrected catastrophe ends loop at 120h |
| duplicate prevention effect/event | state already `prevented`; no-op; deadline stays 432000, never 691200 or another stacked value |
| coupled then later qualifying action/event fires | transition rejected/fails closed; deadline remains 172800 |
| normal XP/Skill/Mastery/route/supply changes | no catastrophe deadline change |

The 48->120 transition means **set the active absolute deadline to 432000**, not `currentDeadline += 259200` and not `elapsed + 302400`.

---

## 8. Engine truth versus protagonist Knowledge

### 8.1 Two authoritative questions

The domain needs two separate semantic APIs:

1. **engine truth** — what physical boundary/profile is active?
2. **player-safe projection** — what deadline fact and precision may this protagonist currently see?

React must consume the second for player-facing timing. It must not read `doomClock.totalDurationSec`, the terminal boundary definition or raw state-machine target and decide disclosure itself.

Conceptual APIs:

~~~ts
getActiveCatastropheTruth(state, content)
  -> { profileId, elapsedSec, absoluteDeadlineSec }

getPlayerDeadlineProjection(state, content, deadlineKey)
  -> {
       status: "unknown" | "approximate" | "exact" | "historical",
       targetLoopSec?: number,
       comparisonAllowed: boolean,
       historicalTargetLoopSec?: number
     }
~~~

The exact names are Agent-40-owned. The separation is not.

### 8.2 Knowledge metadata

Do not introduce another progression meter. Reuse retained Story/Journal/flag Knowledge and generic Condition arrays.

A minimal authored knowledge definition can identify:

- which physical deadline/profile it describes;
- conditions that grant approximate knowledge;
- conditions that grant exact knowledge;
- any authored approximate wording/estimate;
- whether an old prediction is now historical.

Static/runtime validation must validate those conditions and references.

Story has now supplied the 36h knowledge ladder:

- vague urgency from transport/order;
- approximate coupling window from tower preparation/anchor sequence;
- exact 36h only after cadence/layout + lethal terminal-lock understanding + visible world-time calibration.

The engine knows 129600 from the first loop. The UI does not.

### 8.3 48h -> historical

When prevention succeeds, any learned 48h forecast immediately ceases to be an **active** catastrophe prediction because the current catastrophe profile is now corrected.

Retain the old Knowledge as historical evidence. It may support the authored “the old ending did not happen” beat when the remembered window passes.

Do not delete the player's memory; mark its applicability as superseded for the current world state.

### 8.4 No free 120h knowledge

Transitioning to `prevented` may set engine truth to 432000, but it grants **zero** 120h precision.

On the first corrected loop, the player can reach 48h and learn only that the old prediction failed. At the later catastrophe they may learn an approximate “days, not forever” fact.

Story's exact 120h path requires later corrected-state observation plus tower instrumentation/calibration. Only that retained Knowledge may allow exact Day-6 / 120h presentation.

After exact 120h Knowledge is legitimately retained, a future loop still starts in the uncorrected 48h physical state. The 120h fact is inactive/historical-until-applicable until the player physically rescues Wren/Kestrel again and re-enters the corrected profile.

The same principle applies to retained exact 36h Knowledge: it survives reset and can be displayed immediately on later loops because the terminal-coupling threat recurs with the same world-time calibration.

### 8.5 Precision leak audit

The player-safe resolver must govern more than TopBar text. Exact hidden deadline values must not leak through:

- progress-bar denominators;
- colour thresholds;
- route “safe/late” labels;
- action disabled states;
- tooltip/title/ARIA text;
- story-log timestamps;
- Loop Summary exact duration;
- Journal loop-history exact duration;
- hidden percentage-to-doom UI.

If exact 36h Knowledge and resulting Method duration are both legitimately known, the UI may evaluate:

~~~text
elapsed + resultingDuration < 129600
~~~

and show the binary feasibility wording UX specified. It must use `<`, never `<=`.

---

## 9. Save/load, reset, repair and offline progression

### 9.1 Save/load

A same-loop save must preserve:

- terminal-coupling state;
- active catastrophe profile;
- elapsed time;
- physical friend/rescue state derived from the state machine;
- active rescue task and its remaining time under normal task persistence.

Required valid round-trips:

- `unresolved + uncorrected 172800`;
- `prevented + corrected 432000`;
- `coupled + uncorrected 172800`.

Loading `prevented` must not collapse back to 48h. Loading `coupled` must not revive Wren/Kestrel.

### 9.2 Loop reset

Every new loop starts:

- Wren/Kestrel kidnapped again;
- terminal coupling `unresolved`;
- catastrophe profile `uncorrected`;
- deadline **172800s**;
- carried supplies reset under existing resource semantics;
- wounds/Health/Hydration/Satiety reset under current loop semantics;
- current-loop gate/sentry/rescue state reset.

Persistent learning remains:

- Journal/Story Knowledge;
- tower route;
- learned Methods;
- Skill competence/ceiling;
- exact and broad Mastery;
- magic aptitude;
- learned Back Lanes if Slice 10 is accepted;
- legitimately learned 36h / 48h / later 120h timing Knowledge.

No persistent “rescued” flag may suppress the recurring physical rescue.

### 9.3 Old saves

A legacy save has no Slice-11 state-machine/profile identity.

Repair rule:

- missing Slice-11 current-loop state -> initialize `unresolved`;
- missing profile -> initialize uncorrected **172800**;
- do not infer `prevented` from persistent evidence, loop number, `ritual_seen`, prior victory, existing Journal topics or any other retained progress;
- after repair, if loaded elapsed time is already >=129600 and state is unresolved, settle the due strict boundary before gameplay resumes, producing `coupled`.

Thus no old save receives a free rescue or corrected deadline.

### 9.4 Malformed saves

A present-but-invalid machine state/profile is corruption, not permission to award the favourable state.

Fail conservatively:

- unknown state ID/value, unknown profile, non-finite/negative deadline, or a state/profile pair inconsistent with validated content -> reset that current-loop state/profile pair to its authored initial `unresolved + uncorrected 172800`;
- then settle any already-due strict boundary from elapsed time;
- never repair corruption into `prevented` or 432000 merely because persistent Knowledge exists.

This may deny a corrupted save an earned rescue; it must never manufacture one.

### 9.5 Offline progression

Offline simulation must use the **same boundary scheduler**, not a separate approximate deadline path.

If current safe-offline behavior leaves a completed task at zero remaining for live completion:

- completion timestamp <129600 may resolve successfully on the next live zero-time settlement;
- completion timestamp ==129600 must first settle terminal coupling and fail;
- a large offline interval crossing 36h must stop/split at the boundary;
- corrected 432000 catastrophe must be respected after a saved rescue;
- no offline path may add +72h or skip the coupling state.

---

## 10. Productive failure and anti-exploit

Late/failed rescue may retain legitimate learning already earned through existing systems:

- evidence legitimately discovered before failure;
- lived Skill practice where the selected action actually has Skill semantics;
- finite exact/broad Mastery accrued through ordinary lived execution;
- route Mastery;
- magic aptitude from legitimate actions.

It grants **no** special “failed rescue XP”, coupling bonus, pity resource, deadline fraction or permanent friend progress.

### Suicide/late-failure farming analysis

There is no new profitable failure loop if Slice 11 follows this contract:

- coupling itself gives no progression reward;
- the deadline never extends from partial progress;
- qualifying action partial learning uses the same ordinary finite Mastery rules as any other action;
- exact Mastery has the existing hard cap;
- Swordsmanship challenge relevance/plateau prevents unbounded lethal sentry farming;
- force requires 60 mana and lived Heavy time;
- a successful rescue is strictly more valuable than deliberately allowing coupling because it grants access to the corrected world's extra days.

Do not add a rescue-specific repeat bonus.

The existing current action framework may grant ordinary fractional Mastery during a partially lived attempt. That is legitimate execution learning, not a deadline reward. If acceptance testing shows intentional 35h waiting is somehow a faster progression farm than completing the Method normally, tune the affected ordinary action semantics — do not add a special coupling bonus/penalty.

---

## 11. Static/runtime validation contract

Every new primitive must be validated both by repository/static validation and editable/runtime validation.

### State machines

Validate:

- non-blank unique machine IDs;
- non-empty unique state IDs;
- initial state exists;
- transition `from`/`to` states exist;
- duplicate contradictory transitions rejected;
- referenced deadline profiles exist;
- at most one Slice-11 controller can determine catastrophe profile;
- condition state references exist;
- transition-effect machine/state references exist;
- illegal transitions fail closed at runtime.

### Deadline profiles

Validate:

- unique non-blank profile IDs;
- finite positive `absoluteFromLoopStartSec`;
- Slice-11 uncorrected profile exactly **172800**;
- corrected profile exactly **432000**;
- baseline/initial profile agrees with the authored current `balance.doomClockTotalSec` compatibility value while that legacy field remains;
- authored expiry headline/non-code narration is non-blank;
- no additive “extension amount” field is introduced for this transition.

### Strict boundary triggers

Validate:

- finite non-negative/positive boundary seconds appropriate to existing trigger conventions;
- event IDs unique under existing rules;
- all conditions/effects valid;
- deterministic same-boundary ordering. For multiple strict events at one timestamp, use existing event priority plus a stable secondary order (for example event ID) rather than pack/object iteration accident.

### Knowledge definitions

Validate:

- referenced deadline/profile/boundary exists;
- approximate/exact Knowledge conditions use existing validated Condition semantics;
- no exact target is exposed without the exact-Knowledge condition;
- editable content receives the same reference/number checks.

No Story-specific ID may be hard-coded in `Game.ts`, `LoopboundGame.ts`, the generic clock helper or React.

---

## 12. Required deterministic tests

Agent 40 must implement tests for at least the following.

### Strict 36h state transition

1. completion at 129599.x succeeds;
2. completion at exactly 129600 fails;
3. completion after 129600 fails;
4. start-before / finish-after fails;
5. partial progress changes no deadline;
6. coupling makes rescue irreversible that loop;
7. coupling does not immediately end the loop;
8. duplicate prevention firing is idempotent/non-stacking;
9. coupled -> prevented is rejected;
10. qualifying evidence and force routes both reach the same corrected physical state;
11. pleading never changes deadline/state.

### Clock replacement

12. loop starts with 172800 absolute catastrophe deadline;
13. timely prevention assigns exactly 432000 absolute;
14. transition is not +259200 from the current deadline/elapsed time;
15. uncorrected loop ends at exactly 172800;
16. corrected loop survives the old 172800 moment;
17. corrected loop ends at exactly 432000;
18. ordinary Skill/Mastery/XP/resource/route progression cannot change deadline.

### Determinism / scheduler

19. one large step crossing 36h == equivalent partitioned steps;
20. task completion exactly tied with 36h loses;
21. current Health-death exact-completion rule remains intact;
22. catastrophe exact-completion tie remains catastrophe-first;
23. offline large-step crossing gives same terminal state as live partitioned simulation;
24. restored save at/after a due boundary settles before a new action can claim success.

### Save/repair/reset

25. save/load unresolved;
26. save/load prevented + corrected deadline;
27. save/load coupled;
28. next loop resets to unresolved + 172800;
29. physical Wren/Kestrel rescue resets;
30. persistent evidence/Knowledge/Skill/Mastery/routes remain;
31. legacy save receives no rescue/corrected deadline;
32. legacy save already past 36h becomes coupled before play;
33. malformed state/profile cannot repair into prevented/corrected;
34. no persistent rescued flag suppresses future rescue.

### Knowledge truthfulness

35. raw engine 48h value does not imply player-facing 48h precision;
36. raw 36h boundary does not imply rescue countdown;
37. successful prevention invalidates active 48h forecast for current state;
38. old 48h Knowledge remains historical where Story permits;
39. successful prevention grants no 120h precision;
40. corrected 120h engine state can coexist with “unknown new deadline” presentation;
41. later exact-120 Knowledge can be retained and becomes active only when corrected state recurs;
42. exact-36 Knowledge persists across reset;
43. Summary/log/history do not leak exact deadline precision early;
44. action feasibility uses strict `<` only when exact local deadline + resulting duration are legitimately known.

### Rescue/Survival route

45. zero-Mastery 7260s cooperative route is startable with accepted capabilities;
46. its current Survival projection matches approximately 5.84 Hydration / 3.92 Satiety;
47. zero-Mastery self-funded force route is feasible with two Overchannels and current requirements;
48. no automatic supply consumption or Survival rule changes are added specifically for rescue;
49. Slice-10 Back Lanes/Maren, if accepted, compose without altering deadlines.

### Content / Act-1 regression

50. camp arrival alone still does not reveal the tower;
51. command-tent Knowledge still earns the tower route;
52. evidence IDs retained for save compatibility still resolve;
53. both sentry bypass/fight families remain functional;
54. finite exact Mastery and Swordsmanship plateau/teacher behavior remain intact;
55. Health/Hydration/Satiety and auto-supply regressions remain green;
56. the first successful rescue does not end the loop;
57. old expected catastrophe moment can pass in corrected state;
58. later corrected catastrophe still resets;
59. protected Act-2 cosmology remains unrevealed by mechanics/content metadata.

Run the repository's current CI contract, including content validation, typecheck, lint/format, unit tests, browser/e2e and production audit/build checks required by `CI_CHECKS.md`.

---

## 13. Full Act-1 acceptance coverage

Slice 11 must close Act 1 **without flattening the earlier learning game**. Agent 50 should be able to walk the complete `plan.md` acceptance list and see these mechanics remain true:

- death/reset preserves intended learning, not physical world state;
- the Hollow turns from uncertainty into an efficient launch route over several loops;
- exploration persists;
- missing capability creates a real problem before its solution is known;
- broad Skill improves through practice, slows, reaches a self-taught ceiling and needs believable instruction;
- teaching raises learning potential rather than gifting completed Skill;
- exact repeated-action Mastery can outrun broad Skill;
- west-sentry exact Mastery is finite rather than an infinite farm;
- magic, Skill, equipment, observation and Methods provide real alternate solutions;
- Health, faster Hydration and slower Satiety matter on longer routes;
- carried water/food auto-use without repetitive manual consumption;
- injuries recover through time/resources, not passive free regeneration;
- dangerous failures can teach without making suicide optimal;
- the sentry remains beatable/bypassable by substantially different approaches;
- catastrophe is first experienced without omniscient hidden countdown information;
- later forecast precision never exceeds protagonist Knowledge;
- the corrected state explicitly makes an old 48h forecast historical without leaking 120h;
- Discovery, Skill, Mastery and Method remain distinguishable in normal play without four new dashboards;
- player-facing Mastery/Skill terminology remains consistent with the accepted Learning contract;
- plateau feedback and post-instruction renewed learning remain truthful;
- broad Skill and exact Mastery may diverge visibly;
- sentry observations never leak unwitnessed patterns/denominators;
- Methods remain contextually discovered; unavailable known Methods show only legitimate prerequisites;
- resulting action time/cost remains available to optimizers without permanent multiplier clutter;
- affected UI remains usable at ~400 CSS px / 1.3x text and important states are not colour-only;
- Bellhollow remains a community rather than a trainer menu;
- Vane's sincere Relief Anchor theory and prior kindness remain compatible with his knowing lethal choice;
- Wren/Kestrel is saved as the Act-1 victory and Vane's acceleration is prevented;
- the old catastrophe moment passes without ending the corrected loop;
- catastrophe later still happens, proving rescue bought time rather than solved the root cause;
- next loops require physical rescue again before the same local boundary;
- repeated rescue becomes cheaper through retained Knowledge, Skill, finite Mastery, Methods, route shortcuts and later Routine Compression rather than permanent completion;
- the Act leaves the larger causal question open;
- farther content is reachable because early work compresses **and** a story intervention earns more physical time;
- Act 2 can still treat every formal magic school as a long discovery/travel/admission project;
- ordinary magical mastery remains a years/decades problem whose lethal acceleration is uniquely enabled by looping.

Slice 11 does not implement Routine Compression itself. It merely preserves the repeated physical action so that future compression has something real to optimize. Manual replay remains available.

---

## 14. Agent-00 integration dependencies

Story and UX are now present; Gameplay has reconciled their current handoffs.

Agent 00 still needs to settle/recheck:

1. **Exact accepted Slice-10 HEAD.** PR #14 was still in progress with checks pending during this pass. Reconcile final Back Lanes/Maren/content API shapes after independent acceptance.
2. **Evidence migration IDs/text.** Story owns the new candidate-screening and Vane-authorization evidence and the rewritten meaning of existing evidence IDs. Gameplay requires that new IDs not accidentally change a prefix-count gate into evidence grinding.
3. **Force Method discovery condition.** Bind it to Story's legitimate anchor/bridge understanding; do not reveal controlled decoupling merely from engine availability.
4. **Deadline-Knowledge condition IDs.** Story has defined the evidence ladders and UX the permitted presentations. Agent 00 should bind the actual retained Journal/flag facts to the generic player-safe deadline projection.
5. **Authored catastrophe headlines.** The current core contains deadline-specific 48h wording. Slice 11 must move profile-specific narration into authored content while preserving a generic loop-end fallback.
6. **Current Act-1 climax tests.** Existing campaign-complete/immediate-objective ending expectations must be replaced by rescue -> continued loop -> old-window survival -> later catastrophe -> reset acceptance.

None of these is a Gameplay-owned blocker. The state, timing, route, Survival and anti-exploit contract is settled enough for integration.

**GAMEPLAY READY**
