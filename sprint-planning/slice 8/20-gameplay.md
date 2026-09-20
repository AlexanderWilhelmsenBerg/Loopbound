# Slice 8 — Agent 20 Gameplay Mechanics & Balance handoff

## Reviewed repository state

This Gameplay handoff was finalized against current Forgejo state, not remembered repository state.

- Repository: `alexander/Loopbound`
- Reviewed `main`: **def85e6c9880335b310747d2098bbd22d0c821df**
- Shared Slice-8 planning PR: Forgejo PR #7 — **Plan Slice 8 Health**
- Slice-8 planning PR HEAD reviewed immediately before this Gameplay commit: **dd7993fbcbbcac8f9f8f43067776ddcf036fca45**
- Active Slice-7 implementation PR: Forgejo PR #6 — **Implement Slice 7 Method integration**
- Latest Slice-7 implementation HEAD refreshed immediately before finalizing this handoff: **7dc4a3e037b2e7cb4e5aa3f27d19f4218747d6d5**
- Slice-7 implementation remains active and is not yet independently accepted at this handoff. Final Slice-8 integration must refresh and reconcile the independently accepted Slice-7 HEAD before Agent 00 may declare implementation readiness.
- Slice 6 is accepted and merged.
- Slice 7 planning is complete and merged into `main`.

The Gameplay pass reviewed current `AGENTS.md`, `CONTENT_AUTHORING.md`, `CI_CHECKS.md`, `plan.md`, `docs/gameplay/survival.md`, the Slice-8 README/input, landed `10-story.md` and `30-ux.md`, the current model/save/reset path, action timing and result handling, Skill practice, exact/broad Mastery, content conditions/effects/resources, west-sentry Methods, dangerous offline behavior, and relevant unit/E2E coverage.

At the reviewed Slice-7 implementation state:

- Swordplay remains a 13,500-second authored base sentry Method.
- Swordplay is committed, has the explicit Swordsmanship Skill relationship, and uses continuous practice.
- Current framework practice rate for `act_fight_bandit_sentry.method_sword` is exactly **1 / 600 exact reps per in-loop second**.
- Combat broad-Mastery gain ratio is **0.12 broad reps per 1.0 exact task rep** for the continuous sword-practice path.
- Evocation remains 600 seconds before its existing Aptitude time factor, requires Evocation level 1 and 6 mana, and has no Swordsmanship relationship.
- Slip past him remains 660 seconds, uses the shared exact sentry ledger plus broad Stealth, has no Swordsmanship relationship, and is governed by Slice-7 `discoveredIf` plus quiet-footwork availability.
- The current pre-Health sword failure path still uses `method.practice.failure` as a hidden survival timer. **Slice 8 replaces that lethality path with Health. It must not coexist with visible Health.**

---

## 1. Binding Slice-8 gameplay decision

Slice 8 implements the smallest coherent version of:

> **loop-local Health + authored continuous danger + one deliberate mundane recovery action**

Health is current-loop physical state. It is not permanent learning, a Skill, a Mastery family, a resource stockpile, or a hidden second combat system.

The west sentry is the first physical-risk vertical slice.

The binding rules are:

- Health scale: **0..100**.
- Maximum Health: **100**.
- Fresh-loop Health: **100**.
- Reset Health: **100**.
- Death threshold: **Health <= 0**.
- Normal lived time causes **zero** Health loss.
- Outside an approved recovery grant, normal lived time causes **zero** Health restoration.
- Ordinary persistent progression does not increase max Health.
- Dangerous Methods deal Health damage from **actual dangerous execution time**.
- Slice 8 uses **no direct DefenceFactor reduction from Skill, exact Mastery, broad Mastery, equipment, or a new resistance stat**.
- Existing Skill/Mastery/equipment may reduce effective action time; that shorter exposure is the approved defensive benefit.
- Sentry Swordplay and Evocation are dangerous.
- Slip past him deals **zero** Health damage.
- The hidden pre-Health sentry survival timer is removed from sentry lethality.
- Recovery is one ordinary World action: **Rest and tend yourself**, 1,800 in-loop seconds, +20 Health, no resource cost, Hollow only, completion-based, interruptible, repeatable while injured, and never above 100.
- Health zero ends the loop through the existing `endLoop("death", ...)` architecture.
- Lived Skill/Mastery earned before the fatal instant remains legitimate; death itself awards nothing.

These are Gameplay-owned implementation rules. Agent 40 must not choose different values during implementation.

---

## 2. Health state model

### 2.1 Canonical current-loop field

Health belongs in `LoopState` as one numeric current value:

`health: number`

There is no persistent Health field and no persistent max-Health field.

The canonical maximum is **100**. There must be one authoritative maximum used by state creation, repair, clamping, Health conditions, restore grants and UI projection. Whether Agent 40 stores that constant in typed balance data or an engine-owned Survival constant is an implementation detail; the numeric rule is not.

### 2.2 Start and reset

Every newly created loop starts:

`health = 100`

Every ordinary next-loop reset creates a new current body with:

`health = 100`

A prior loop may have ended at 0 or any injured value. That value does not carry into the new loop.

### 2.3 Same-loop persistence

A same-loop save preserves legitimate injury.

Examples:

- save at Health 100 -> load at 100;
- save at Health 63.5 -> load at 63.5;
- save during an active dangerous action at Health 41.25 -> load with that same Health and the same saved task state;
- save after a completed Rest at Health 78 -> load at 78.

Loading the save does **not** restore Health merely because the app restarted.

This is persistence within the current loop, not persistence across loops.

### 2.4 Death threshold

The canonical physical-death predicate is:

`health <= 0`

Engine mutation clamps current Health to the inclusive range 0..100, so a normal runtime fatal state settles at exactly 0.

There is no separate “dying,” negative-Health, wound or incapacitation gameplay state in Slice 8.

### 2.5 Severity thresholds for UX projection

Agent 30 owns presentation; Gameplay owns the thresholds it requested.

- **Healthy:** Health == 100.
- **Injured:** 25 < Health < 100.
- **Critical:** 0 < Health <= 25.
- **Dead:** Health <= 0; this is a loop-end condition, not a stable playable severity state.

These labels have **no mechanical modifiers** in Slice 8. Being Injured or Critical does not slow actions, reduce Skill, modify damage, or change max Health.

### 2.6 Health display precision contract

Simulation uses full finite numeric precision and does not round per damage chunk.

For player display:

- 0 displays as `0`;
- positive values at least 0.1 display to one decimal **truncated downward**, never rounded upward;
- positive values below 0.1 display as `<0.1`;
- max displays as `100`.

This avoids UI claiming the protagonist has more Health than the death calculation actually uses while also avoiding a living value displaying as 0.

---

## 3. Save/load and repair contract

Health is a new current-loop field, so old-save behavior is explicit.

### Missing Health field

A save whose loop genuinely predates Health and therefore has **no Health property** resolves to:

`health = 100`

This is the healthy current-loop baseline. It grants no permanent advantage and creates no max-Health progression.

### Valid finite Health

A present finite numeric value is preserved after clamping:

`health = clamp(savedHealth, 0, 100)`

### Above maximum

A finite value above 100 repairs to:

`100`

### Negative value

A finite negative value repairs to:

`0`

If the loaded loop is not already ended, Health 0 must be resolved as canonical death **before offline progress or another action can execute**. It must not become 100 merely because the value was invalid.

### Present malformed value

A present but malformed Health value — wrong type, null, non-finite runtime import, or otherwise non-numeric — repairs fail-closed to:

`0`

Again, a non-ended loaded loop then resolves canonical death before offline progress.

This intentionally distinguishes:

- **missing because the save is old** -> healthy baseline 100;
- **present but corrupt** -> 0/death rather than a free resurrection.

### Ended-loop saves

Existing ended-loop semantics remain authoritative. Slice 8 does not create another reset pathway. The normal next-loop creation restores 100.

---

## 4. Health is danger, not time drain

Normal lived time never damages Health.

Health does not change merely because:

- the loop clock advances;
- the player travels;
- the player studies;
- dialogue is open;
- an ordinary safe action executes;
- safe offline progress occurs;
- the player remains idle;
- the doom clock advances.

There is no “aging damage,” passive attrition or exertion-based Health drain in Slice 8.

The only Health-loss source in the slice is explicit authored danger on an executing Action Method.

---

## 5. Binding damage model

The Survival design formula is bound for Slice 8 as:

`DamageTaken = EncounterDanger × ExposureTimeHours × DefenceFactor`

with exact Slice-8 meanings:

- **EncounterDanger** = authored `healthDamagePerHour` on the selected Action Method.
- **ExposureTimeHours** = actual lived dangerous execution seconds / 3600.
- **DefenceFactor** = exactly **1.0** in Slice 8.

Therefore the executable formula is:

`DamageTaken = healthDamagePerHour × actualDangerousExecutionSec / 3600`

and:

`nextHealth = clamp(currentHealth - DamageTaken, 0, 100)`

### 5.1 Danger authoring unit

The danger authoring unit is:

> **Health points lost per in-loop hour of active execution at DefenceFactor 1.0.**

It is not damage per real-world second and not a completion tax.

### 5.2 No direct defence multiplier in Slice 8

Slice 8 chooses **time reduction only**.

There is no separate direct damage reduction from:

- Swordsmanship competence;
- exact Mastery;
- broad Mastery;
- “fully familiar” state;
- current better-sword flag;
- magical Aptitude;
- new armour/Defence stat;
- persistent Health resistance.

Those systems already affect execution time where explicitly authored.

A faster Method or a better execution therefore takes less damage because it spends fewer in-loop seconds exposed.

This avoids double-counting Mastery.

### 5.3 Existing time modifiers still matter

If an existing modifier shortens effective action time, total danger falls proportionally.

Examples:

- Swordsmanship performance speeds Swordplay -> fewer exposed seconds.
- Exact sentry familiarity speeds the current Method -> fewer exposed seconds.
- Broad Combat familiarity speeds sword/evocation where currently applicable -> fewer exposed seconds.
- The current better-sword 0.8 time factor reduces Swordplay exposure by 20%; it does **not** also reduce the danger rate.
- Evocation Aptitude time compression reduces Evocation exposure; it does not also add magical defence.

The active task's effective duration remains resolved at action start under current engine semantics. Progress earned during that task does not retroactively shrink its already-started duration.

### 5.4 Precision

Do not round damage per tick/chunk.

The same dangerous elapsed time must produce the same Health result whether it arrives as:

- one interval;
- two intervals;
- many existing engine chunks.

Use normal floating-point tolerance in deterministic tests.

---

## 6. Continuous-danger execution semantics

The current action engine already bounds long live action simulation to chunks of at most **30 in-loop seconds**. Reuse that architecture.

Danger is integrated through those bounded intervals. Do not add a second combat simulation loop.

### 6.1 Planned interval

For an executing Method, resolve the next intended interval using the current action engine's existing limits, including remaining requested simulation and remaining active-task time.

For Health danger, determine the exact lethal exposure time at the start of the interval:

`secondsToZero = currentHealth × 3600 / healthDamagePerHour`

for a positive danger rate.

The actual lived interval is:

`actualSec = min(plannedSec, secondsToZero)`

Existing doom-clock boundaries remain authoritative as an outer engine boundary; Slice 8 must not simulate action/damage beyond a loop end that occurs earlier.

### 6.2 Fatal sub-chunk

If Health would cross zero partway through a normal 30-second chunk, truncate the interval at the exact zero-Health time.

Do **not**:

- simulate the rest of the 30-second chunk;
- award practice for the unused portion;
- advance task remaining time for the unused portion;
- advance the loop clock for the unused portion;
- fire completion effects because the untruncated chunk would have crossed the task end.

This is required for chunk-size-independent damage and productive-death integrity.

### 6.3 Known-danger offline behavior

Any active Action Method with a positive Health danger profile is **offline-ineligible in Slice 8**.

On reload/resume:

- the saved Health remains unchanged;
- the dangerous task remains at its saved remaining time;
- no danger is simulated while the app was away;
- no Skill/Mastery practice is granted for that offline gap.

This generalizes the current sentry's existing “dangerous committed combat does not progress offline” rule from the old failure seam to authored Health danger.

Safe actions retain existing offline behavior.

---

## 7. Minimum generic authoring primitives

Health logic must not hard-code `act_fight_bandit_sentry`.

### 7.1 Method-level danger

Add one reusable ActionMethod danger profile concept:

`danger?: { healthDamagePerHour: number; disclosure: "known" | "onFirstLoss"; deathHeadline?: string }`

Binding semantics:

- omitted danger -> zero Health damage;
- `healthDamagePerHour` must be finite and strictly greater than 0;
- `disclosure: "known"` means the Method's physical risk may legitimately be surfaced before commitment once that Method is otherwise legitimately rendered;
- `disclosure: "onFirstLoss"` means the danger must not be previewed before actual harm; it becomes UI-relevant at first Health loss;
- `deathHeadline` is optional authored presentation text and must obey Story ownership.

Slice 8 sentry sword/evocation use `known`. Slip-past has no danger profile.

Danger belongs on ActionMethod rather than ActionDef because one problem can have dangerous and non-dangerous Methods.

Do not add an encounter-specific core switch or a hard-coded sentry ID.

### 7.2 Recovery grant

Add one reusable completion grant:

`{ type: "restoreHealth", amount: number }`

Binding semantics:

- amount finite and strictly greater than 0;
- applies on normal successful completion only;
- clamps at 100;
- does not revive Health 0;
- does not execute on fatal interruption;
- does not create persistent progression.

Slice 8 does **not** need a separate event/dialogue Health-effect variant. Add only what the recovery action needs.

### 7.3 Health condition

Add one generic condition sufficient for recovery availability:

`{ type: "healthBelow", value: number }`

Binding semantics:

- strict comparison: current Health < value;
- value finite and within 0..100;
- Slice-8 Rest authors value 100.

No broad wound-condition language is needed.

### 7.4 Validation

Editable/static content validation must reject:

- non-finite or non-positive danger rate;
- unknown danger disclosure value;
- malformed/blank authored death copy where the repository's text validation applies;
- non-finite/non-positive restore amount;
- invalid `healthBelow` value.

Health authoring must follow existing content validation and runtime fail-closed conventions.

---

## 8. West-sentry Method risk contract

Slice 7's discovery/availability rules remain untouched.

### Swordplay — `method_sword`

Binding danger:

`healthDamagePerHour = 95`

`disclosure = "known"`

Swordplay is direct armed physical exposure. It remains committed under the current Slice-7/Slice-5 rule.

Its old `practice.failure` **does not remain a second lethal timer**. Preserve the continuous practice rate and the existing Skill relationship, but remove/retire the hidden survival/failure kill mechanic from sentry execution when Health lands.

The Story-approved fatal wording should replace the old implication that death itself teaches. Gameplay does not rewrite Story copy.

### Evocation — `method_evocation`

Binding danger:

`healthDamagePerHour = 95`

`disclosure = "known"`

Evocation still confronts the same armed sentry and remains a Combat Method in current content. Slice 8 does **not** invent magical backlash, self-burn or a new spell-failure system.

Its meaningful safety difference comes from time:

- base authored time: 600 seconds;
- minimum current prerequisite: Evocation level 1;
- current level-1 Aptitude time factor: 0.88;
- therefore a first minimally qualified use is approximately 528 exposed seconds before any exact/broad familiarity benefit;
- at 95 Health/hour that costs approximately **13.93 Health** from full Health.

It still pays its existing 6 mana at action start and only receives completion-only rewards if it actually completes.

### Slip past him — `method_slip_past`

Binding danger:

**no Health danger profile; zero Health damage**

A successful bypass avoids combat Health loss.

It remains governed by the accepted Slice-7 separation:

- undiscovered -> absent/non-executable;
- discovered but unavailable -> cannot execute;
- available -> executes through normal Method path.

Attempting to select an undiscovered/unavailable slip-past Method must fail before execution and therefore deals **zero** Health damage.

Do not invent stealth damage merely to make the Methods symmetric.

### Method comparison

The intended distinction is:

| Method | Current base | Slice-8 Health danger | Other current cost/requirement | Physical-risk meaning |
| --- | ---: | ---: | --- | --- |
| Swordplay | 13,500s | 95 Health/hour | current-loop sword | long direct exposure; early attempts fatal |
| Evocation | 600s before Aptitude | 95 Health/hour | Evocation 1 + 6 mana | same encounter danger rate, dramatically shorter exposure |
| Slip past him | 660s | 0 | exact discovery + quiet footwork | successful non-combat bypass avoids Health loss |

Risk differs by explicit authoring and existing execution time, not by hidden Method classes.

---

## 9. Sentry tuning and balance seeds

### 9.1 Chosen base danger

West-sentry danger is exactly:

> **95 Health per in-loop hour of dangerous execution.**

At full 100 Health, a continuously exposed protagonist reaches zero after:

`100 / 95 hours = 1.0526315789 hours = 3,789.473684 seconds ≈ 63m 9.5s`

That is the full-Health exposure budget for sword/evocation at DefenceFactor 1.

### 9.2 Static probe states

The following probes use the reviewed Slice-7 timing curves, current 13,500-second sword base, exact Mastery curve, Combat broad curve, Swordsmanship time performance and no better sword.

Broad-rep values are conservative sentry-only seed values used to make the probe deterministic.

| Probe | Swordsmanship | Exact sentry reps | Broad Combat reps | Effective sword time | Projected Health loss if uninterrupted | Outcome from 100 |
| --- | ---: | ---: | ---: | ---: | ---: | --- |
| Fresh novice | 0 | 0 | 0 | 225.00m | 356.25 | fatal at ~63.16m |
| Some Skill/familiarity | 10 | 4 | 0.48 | ~92.83m | ~146.97 | fatal |
| Strong but not final | 20 | 8 | 0.96 | ~63.40m | ~100.38 | narrowly fatal |
| Final exact + self-taught ceiling | 25 | 12 | 1.44 | ~52.39m | ~82.96 | survives with ~17.04 |
| Final exact + instructed Skill sample | 30 | 12 | 1.44 | ~50.38m | ~79.77 | survives with ~20.23 |

Interpretation:

- a fresh novice **cannot** survive a complete sword attempt;
- a merely improved attempt can still be fatal;
- a near-threshold attempt can fail by seconds rather than by an opaque wall;
- final exact familiarity plus existing self-taught Swordsmanship is enough to make the complete fight survivable under this static probe;
- further legitimate Skill, broader Combat familiarity or the existing better-sword time factor gives increasing safety by shortening exposure.

### 9.3 Current progression-sequence seed

Using the reviewed Slice-7 implementation's current continuous sword practice rate of 1/600 exact reps per second, Combat broad ratio 0.12, current fixed-sentry Skill relevance and a fresh otherwise-untrained protagonist, the intended deterministic balance seed is approximately:

| Attempt | Start-state result | Lived exposure | End state |
| --- | --- | ---: | --- |
| 1 | 225m sword task | ~63.16m | dies at 0; ~6.316 exact, ~0.758 broad, ~2.62 Swordsmanship |
| 2 | ~81.76m sword task | ~63.16m | dies at 0; exact reaches 12, ~1.516 broad, ~4.82 Swordsmanship |
| 3 | ~62.38m sword task | ~62.38m | completes narrowly; ~1.23 Health remains, ~2.264 broad, ~6.43 Swordsmanship |

This is a **balance acceptance seed**, not a new progression subsystem.

If the independently accepted Slice-7 implementation changes the sentry time, practice rate, Mastery curves, Skill relevance or time multipliers materially, Agent 00 must return this tuning to Gameplay for explicit reconciliation. Agent 40 must not silently choose a new danger rate.

### 9.4 Why the first fatal attempt is acceptable

The first Swordplay attempt remains intentionally fatal, preserving the game's existing productive-failure lesson.

It must not be opaque:

- Health is visible before a legitimately known dangerous commitment per the landed UX contract;
- Swordplay shows qualitative **Health risk** before execution;
- Health falls continuously while the fight executes;
- the action identifies that damage is occurring;
- the fatal summary states that the attempt ended before completion.

The wall is therefore a readable physical constraint, not a hidden timer.

### 9.5 Numeric danger forecast is not player-known

Slice 8 does **not** surface the internal 95/hour rate or an omniscient “expected damage” number in the Method chooser.

The player-facing pre-commit contract is qualitative:

> **Health risk**

The protagonist knows an armed sentry is dangerous; they do not initially know a deterministic enemy DPS stat.

Exact current Health and deterministic recovery are shown. Danger tuning remains authored engine truth.

---

## 10. Mid-action death ordering

This ordering is implementation-critical.

All operations for a simulation interval use the same **actual lived seconds**, truncated at Health zero if necessary.

### Step 1 — define the execution interval

Resolve the intended bounded action interval from current action/doom/task constraints.

If the Method has danger, truncate the interval to the exact time-to-zero if that is earlier.

The resulting `actualSec` is the only lived execution time for this interval.

### Step 2 — credit Skill practice from lived execution

Credit qualifying Skill practice for `actualSec` only.

For Swordplay, use the existing explicit Swordsmanship relationship and current challenge-relevance logic.

Skill relevance uses the state that legitimately exists at that interval; Slice 8 does not add a damage/death relevance bonus.

### Step 3 — credit exact and broad Mastery from lived execution

Credit current exact/broad practice for `actualSec` using the existing action's current semantics.

For the sentry sword continuous-practice path:

- exact practice uses the current authored continuous rate;
- exact practice remains capped by the existing hard cap;
- broad practice remains governed by the existing current continuous-practice ratio;
- legacy compatibility ledger behavior remains unchanged unless Slice-7 acceptance changes it.

Do not award an extra completion rep if completion does not occur.

### Step 4 — advance the same interval and apply Health damage

Advance:

- in-loop clock;
- doom clock;
- active-task remaining execution;

by `actualSec` only.

Apply:

`damage = healthDamagePerHour × actualSec / 3600`

and clamp Health to 0..100.

Completion must not be committed yet.

### Step 5 — zero-Health detection

Immediately after damage:

if `health <= 0`, the fatal path wins.

If the action's remaining time also reached zero at the exact same instant, **Health death wins the tie**. Completion-only grants/events do not fire.

### Step 6 — terminate the action

On the fatal branch:

- stop the active action immediately;
- no remaining time is simulated;
- resolve the current Skill-practice episode so already-earned recognition/gain can enter the loop summary;
- append the fatal/interrupted action result before ending the loop;
- do not emit a normal Completed action result.

### Step 7 — completion effects only for survivors

Only if Health remains above 0 and the active task has actually completed may the normal completion path run.

That includes existing completion-only:

- grants;
- setLoopFlag effects such as sentry completion;
- actionPerformed story events;
- Aptitude XP;
- ordinary completion Mastery where applicable;
- achievements/dialogue.

A fatal sword/evocation interval must not accidentally set `sentry_down`, `path_open`, fire first-victory content, grant completion-only Aptitude XP, or otherwise look solved.

### Step 8 — existing loop end/reset architecture

Fatal Health calls the existing:

`endLoop("death", headline)`

The fatal action log/interruption evidence is recorded **before** the loop-end summary is built so the summary can truthfully show the failed attempt and already-earned learning.

Existing `settleLoop` then banks legitimate current-loop Mastery according to current rules.

The body is not immediately transformed into a new playable loop behind the summary. The ordinary Begin Next Loop / next-loop creation path restores Health to 100.

---

## 11. Productive fatal attempts

A fatal attempt may retain progress only because the protagonist lived the qualifying execution before death.

### Legitimately retained

Depending on the executing Method and existing systems:

- Swordsmanship practice earned during actual sword execution;
- exact sentry Mastery earned during actual execution;
- broad Combat Mastery earned during actual execution;
- already-triggered persistent Knowledge/discoveries that genuinely occurred before the fatal instant;
- other existing persistent progression legitimately awarded before death.

### Never awarded by death itself

Do not add:

- Health XP;
- death XP;
- death Mastery;
- a zero-Health bonus;
- extra Skill relevance for almost dying;
- extra exact/broad reps for the fatal tick;
- Method discovery from injury/death;
- quiet-footwork capability from death;
- hidden sentry Knowledge;
- completion-only rewards from a failed action.

The binding fiction/mechanics rule is:

> **Lived execution teaches; zero Health only ends the attempt.**

---

## 12. Anti-exploit analysis

### Suicide training

Repeated fatal sentry attempts can remain a legitimate route to practice **because the lived sword exchanges are practice**.

They do not receive a death bonus.

At 95 Health/hour from full Health, an unhealed full-body attempt has a finite maximum exposure of ~63.16 minutes. Starting injured shortens that exposure and therefore yields **less**, not more, lived practice.

Existing fixed-challenge Skill relevance, exact hard cap and broad diminishing-return semantics remain the anti-farming controls.

### Intentionally taking unnecessary damage

Damage itself grants no progression.

Taking damage before a dangerous practice action only reduces the number of lived seconds available before death. It is mechanically non-beneficial for learning.

There is no “damage taken” XP source.

### Intentionally choosing a slow Method

Slice 8 adds no reward multiplier for danger or slowness.

For ordinary non-continuous Mastery, current proportional practice semantics remain tied to actual action execution and do not multiply merely because the player restarts.

For Swordplay, continuous practice per lived second is an existing authored mechanic. Health caps dangerous exposure and exact familiarity still hard-caps. The player may choose to spend loop time practicing the fight, which is intended, but death does not improve the rate.

Evocation and Slip past him do not inherit Swordsmanship practice just because they solve the same sentry action.

### Restarting dangerous actions

Already-taken damage remains.

- Swordplay remains committed and cannot be cancelled under current rules.
- A cancellable dangerous Method retains Health damage already suffered.
- paid start costs remain paid under existing no-refund semantics;
- cancellation suppresses completion rewards;
- cancellation does not restore Health;
- no extra practice is granted for the restart itself.

### Save/reload around Health loss

A save is one coherent state snapshot:

- Health;
- active-task remaining time;
- Skill persistent progress;
- current-loop exact/broad practice;
- world state.

Reload preserves the snapshot. It does not selectively restore Health while retaining later practice.

Dangerous offline execution is disabled, so closing the app cannot turn danger into free practice or free completion.

A loaded Health-0 non-ended state resolves death before offline progress.

### Method switching

Method switching remains governed by current action/cancel/commit rules.

Health damage is attached to actual execution of the selected Method, not selection UI.

The accepted Slice-7 shared exact sentry ledger remains unchanged. Switching Methods does not erase exact sentry familiarity and does not reveal hidden Methods.

No new “Method resistance” or Method Health progression is introduced.

---

## 13. Recovery contract

Repository inspection found no shipped Rest/Treat action, bandage resource or Health potion. Generic herbs exist, but Slice 8 must not silently redefine herbs as medical consumables or pull Herbalism forward.

Therefore Slice 8 uses **Rest only**.

### Recovery action

Story meaning / player-facing verb:

> **Rest and tend yourself**

Recommended content identity may follow repository naming conventions; mechanics are binding regardless of ID.

### Exact mechanics

- **Location:** `amulet_hollow` only.
- **Availability:** current loop not ended, no other active task, and **0 < Health < 100**.
- **At full Health:** not executable; the action may be omitted from available actions. It must not consume time for zero effect.
- **At Health 0:** death resolution prevents use.
- **Duration:** exactly **1,800 in-loop seconds (30 minutes)**.
- **Health restored:** exactly **+20** on successful completion.
- **Resource cost:** **none**.
- **Hydration/Satiety cost:** none; those systems do not exist yet.
- **Interruptibility:** **yes**, through ordinary cancellation.
- **Partial recovery:** **none**. Cancelling at 1,799 seconds restores 0 Health.
- **Repeatability:** yes while Health remains below 100.
- **Overheal:** impossible; result clamps to 100.
- **Skill relationship:** none.
- **exact Mastery gain:** 0.
- **broad Mastery gain:** 0.
- **Aptitude/Knowledge reward:** none.
- **time compression:** none; it remains a fixed 1,800-second action in Slice 8.
- **persistence:** loop-local physical outcome only.

Examples:

- 90 -> Rest -> 100;
- 78 -> Rest -> 98;
- 18 -> Rest -> 38;
- repeated Rest can eventually reach 100;
- 100 cannot begin the action.

### Offline Rest

Rest is a safe deliberate timed action and may follow the engine's ordinary safe offline-progress rules.

This does **not** mean passive regeneration:

- Health changes only when the explicit Rest completion grant resolves;
- idle offline time without Rest changes Health by 0;
- cancelling/incomplete Rest changes Health by 0.

### Why no treatment resource

Adding bandages, medicinal-herb crafting, potion healing or Maren treatment would broaden the slice into content/economy/medical systems that current repository truth does not require.

A 30-minute time cost is already meaningful in Loopbound because time is the primary resource.

---

## 14. No passive regeneration

Outside an explicit approved `restoreHealth` grant:

`HealthDeltaFromTime = 0`

This includes:

- idle time;
- menu time;
- travel;
- study;
- safe actions;
- offline elapsed time;
- dialogue;
- being in the Hollow;
- being in Bellhollow;
- reaching a new severity band.

Health does not “tick up.”

The only full-body restoration is the loop reset to 100.

---

## 15. Death at zero Health

### Canonical cause

Use the existing loop-end cause:

`death`

Do not add `health_death`, `combat_death` or a second death engine.

### Fatal action result ordering

For a Health-fatal action:

1. current Health reaches 0;
2. action is marked/interpreted as interrupted, not completed;
3. fatal action activity/result evidence is recorded;
4. already-earned Skill episode result is resolved;
5. normal completion grants/events are suppressed;
6. `endLoop("death", Story-approved headline)` runs;
7. existing loop settlement banks legitimate current-loop Mastery;
8. loop-end presentation displays death/interruption before retained learning;
9. ordinary Begin Next Loop creates the next body at Health 100.

Agent 30's fatal presentation contract remains authoritative for UI layout/focus.

### Sentry fatal copy

Gameplay requires the old “death taught you” implication to be retired with the hidden timer.

Exact prose belongs to Story. Agent 10's preferred meaning is:

> **The Hollow sentry kills you. You remember every exchange that came before the end.**

Equivalent Story-approved wording may be authored.

---

## 16. Slice-7 compatibility

Health does not alter:

- `discoveredIf`;
- Method discovery;
- undiscovered filtering;
- locked-hint safety;
- requirements/availability;
- quiet-footwork capability;
- west-watch Knowledge;
- shared exact sentry familiarity;
- broad Combat/Stealth family assignments;
- Method choice state;
- “Why this time?” progression explanation;
- Method XP nonexistence.

Specifically:

- damage does not discover `method_slip_past`;
- Critical Health does not reveal `method_slip_past`;
- death does not reveal `method_slip_past`;
- full exact sentry familiarity does not reveal hidden Methods;
- unavailable Slip past him cannot be executed and cannot deal damage merely from selection.

The Slice-7 Method chooser remains the decision surface. Slice 8 adds a known-risk layer around it.

---

## 17. UX mechanics supplied by Gameplay

The landed UX handoff requested several Gameplay-owned truths. They are now settled as follows.

### Scale and maximum

0..100, max 100.

### Severity thresholds

- Healthy = 100;
- Injured = 25 < Health < 100;
- Critical = 0 < Health <= 25;
- 0 = death.

No severity has a gameplay modifier.

### Known danger preview

For sentry sword and evocation:

> qualitative **Health risk** only

No exact 95/hour or projected-loss number is player-facing in Slice 8.

Slip-past receives no “Safe” badge by symmetry.

### Damage cadence

Continuous, integrated over actual execution time through current <=30-second action chunks, with exact sub-chunk fatal truncation.

### Recovery

Hollow-only Rest/self-care, 30m, +20, no resources, below-full only, completion-based, cancellable, repeatable, no overheal.

### Full-health recovery behavior

Mechanically unavailable at full Health. It may be omitted at full Health; it cannot consume time for zero effect.

### Display precision

Full simulation precision; downward one-decimal player projection with `<0.1` for living sub-tenth values.

### Old hidden failure seam

Removed/replaced by Health for sentry lethality.

These decisions resolve the Gameplay questions listed in the landed UX handoff. Agent 30/Agent 00 should recheck the UX readiness verdict against this landed file rather than inferring different values.

---

## 18. Required deterministic tests

Agent 40 must add/update tests at the appropriate model/engine/content/E2E layers. The following are required behavior, not suggestions.

### Health state and persistence

1. Fresh loop creates Health 100.
2. Starting a new loop after ordinary death/reset creates Health 100.
3. Same-loop serialize/deserialize preserves a wounded value such as 63.5.
4. Same-loop active-task save/load preserves current Health rather than restoring it.
5. Old save with **missing** Health repairs to 100.
6. Present malformed Health repairs to 0 and a non-ended loaded loop resolves death before offline/action execution.
7. Negative Health repairs/clamps to 0 and cannot become a free full-health resurrection.
8. Above-max Health repairs/clamps to 100.
9. No persistent save field can increase max Health or carry current-loop injury into the next loop.

### No passive drain / no passive regeneration

10. Advancing ordinary safe lived time changes Health by 0.
11. Safe travel/study/action time changes Health by 0.
12. Idle/offline elapsed time without an explicit Rest action changes Health by 0.
13. Injured Health does not regenerate merely because time passes.

### Continuous damage

14. A 30-second interval at 95/hour deals exactly 95 × 30 / 3600 = **0.7916666667 Health** within floating tolerance.
15. Sixty dangerous seconds produce the same total damage whether simulated as one 60-second request, two 30-second chunks, or smaller bounded chunks.
16. Health damage follows actual lived action execution, not real-world wall time.
17. Faster effective execution produces proportionally lower total Health loss for the same authored danger rate.
18. Existing better-sword time compression reduces total Swordplay damage only through time, with no second defence multiplier.
19. No Skill/exact/broad Mastery direct Health multiplier exists.

### Sentry Method risk

20. Fresh full-Health Swordplay is fatal before completion under 95/hour.
21. Fresh Swordplay from 100 dies at approximately **3,789.473684 executed seconds** when no earlier loop-end boundary intervenes.
22. Swordplay does not also die from the legacy `practice.failure` timer; Health is the sole sentry bodily-fatal path.
23. Minimally qualified Evocation at level 1 uses its current 0.88 time factor and loses approximately **13.93 Health** on a no-familiarity successful completion from full Health.
24. Evocation can still become fatal if current Health is low enough; fatal Evocation suppresses completion-only grants.
25. Available Slip past him completes with **0 Health loss**.
26. Undiscovered Slip past him direct execution fails closed with 0 time and 0 Health loss.
27. Discovered-but-unavailable Slip past him direct execution fails closed with 0 Health loss.
28. Method danger does not alter Slice-7 discovery/availability state.

### Faster execution / balance seeds

29. Static probe: Skill 20 + exact 8 + broad 0.96 remains narrowly fatal under the reviewed curves.
30. Static probe: Skill 25 + exact 12 + broad 1.44 survives, taking about 82.96 Health.
31. Under the reviewed Slice-7 practice/timing configuration, a sentry-only fresh progression simulation reproduces the intended approximate sequence: first attempt fatal, second attempt fatal, third attempt narrowly completable.
32. Exact Mastery remains capped at the existing hard cap; Health adds no way around it.
33. Broad Mastery remains governed by existing diminishing semantics; Health adds no damage-derived rep bonus.

### Mid-action death ordering

34. If zero Health occurs inside a normal engine chunk, the interval truncates exactly at zero.
35. Loop clock and active-task remaining time advance only for the actually lived fatal interval.
36. No practice is awarded for unused seconds after zero.
37. Active action stops immediately at zero.
38. If Health reaches zero at the exact same instant the task would complete, death wins and completion effects are suppressed.
39. Fatal sentry action does not set `sentry_down` or `path_open`.
40. Fatal action does not fire normal `actionPerformed` completion events/achievement/dialogue.
41. Fatal Evocation does not receive completion-only Aptitude XP.
42. Fatal action emits interruption/death result, not normal Completed result.

### Productive failure

43. Partial Swordsmanship gain earned before fatal zero is retained.
44. First legitimate fatal Skill episode may still recognize Swordsmanship under existing Skill rules.
45. Partial exact sentry Mastery earned before death is retained/banked.
46. Partial broad Combat Mastery earned before death is retained/banked.
47. Already-fired legitimate persistent Knowledge before a later death remains.
48. Death itself adds no extra Skill competence.
49. Death itself adds no extra exact/broad Mastery.
50. There is no Health/death XP/bonus ledger.

### Anti-exploit

51. Starting the same dangerous sword practice at lower Health yields no more lived practice than starting full; unnecessary injury is never a learning multiplier.
52. Cancelling a cancellable dangerous action retains accrued damage and gives no completion reward/refund.
53. Restarting an action does not restore Health or award restart bonuses.
54. Save/reload preserves the coherent Health + task + progression snapshot.
55. Positive-danger active Methods do not advance through offline progress.
56. Method switching does not reset Health and does not expose hidden Methods.

### Recovery

57. Rest and tend yourself exists only in `amulet_hollow` for the Slice-8 recovery proof.
58. Rest is unavailable at Health 100.
59. Rest is available at a playable injured Health >0.
60. Rest takes exactly 1,800 in-loop seconds.
61. Rest completion restores exactly +20 Health.
62. Rest at 90 clamps to 100, never 110.
63. Rest at 78 resolves to 98.
64. Cancelling Rest before completion restores 0 Health.
65. Repeated Rest is allowed while below max.
66. Rest has no resource cost.
67. Rest grants no Skill, exact Mastery, broad Mastery, Aptitude, Knowledge or persistent max Health.
68. Safe deliberate offline Rest may advance under existing safe-action offline rules, but Health changes only when its completion grant resolves.

### UX / Slice-7 regression

69. Health's known-risk projection does not reveal undiscovered `method_slip_past`.
70. Health loss/death does not reveal quiet footwork or west-watch Knowledge.
71. Existing available/unavailable/selected Method behavior remains intact.
72. Health does not create a Method XP/catalogue.
73. Health severity is derived from authoritative Health thresholds and has no hidden mechanical debuff.
74. Fatal summary identifies interruption before retained learning without claiming death granted it.
75. Health is full on the next loop and no prior wound state remains.
76. Learning remains Skill + Mastery/Familiarity; there is no Health progression section.
77. 400px / 1.3× E2E continues to expose the Slice-8 Health/risk/recovery information without horizontal overflow, according to Agent 30's UX contract.

### Slice-9 exclusion proof

78. No Hydration state exists.
79. No Satiety state exists.
80. No hunger/thirst/dehydration/starvation rule runs.
81. No food/water auto-consumption or recovery dependency exists.
82. Normal exertion does not drain Health.

---

## 19. Balance seeds for implementation/acceptance

These are the numbers Agent 40 and Agent 50 should use when checking the slice.

| Seed | Value |
| --- | ---: |
| Health max/start/reset | 100 |
| Death threshold | <= 0 |
| Critical threshold | <= 25 and >0 |
| Passive Health drain | 0 |
| Passive Health regen | 0 |
| Sentry Swordplay danger | 95 Health/hour |
| Sentry Evocation danger | 95 Health/hour |
| Slip-past danger | 0 |
| DefenceFactor | 1.0 |
| Existing live danger chunk bound | <= 30 in-loop sec |
| Damage per 30s at sentry danger | 0.7916666667 |
| Full-health sentry exposure-to-zero | 3,789.473684 sec |
| Rest duration | 1,800 sec |
| Rest restore | +20 |
| Rest resource cost | 0 |
| Rest max result | 100 |

No implementation-owned “reasonable default” may replace these values.

---

## 20. Explicit Slice-9 exclusions

Slice 8 does not implement, depend on or pre-author:

- Hydration;
- Satiety;
- thirst;
- hunger;
- dehydration;
- starvation;
- exertion-based Survival drain;
- food needed to heal;
- water needed to heal;
- food/water auto-consumption;
- routine meal/drink planning;
- future empty Survival meter slots.

Health must work correctly and matter before any of those systems exist.

---

## 21. Broader exclusions

Slice 8 also does not add:

- passive Health regeneration;
- Health XP;
- permanent Health levels;
- permanent max-Health progression;
- Constitution/Defence progression;
- passive resistance stat;
- armour system;
- wound slots;
- scars;
- disabilities;
- persistent injuries;
- injury debuffs;
- body upgrades;
- bandage resource;
- potion economy;
- Herbalism progression;
- healer faction;
- hospital system;
- Life-magic healing tree;
- new sentry Methods;
- new sentry phases;
- Method discovery changes;
- catastrophe timing changes.

---

## 22. Cross-discipline reconciliation

### Story — compatible

Landed `10-story.md` ends **STORY READY** and is compatible with this Gameplay contract.

Gameplay explicitly honors Story's requirements:

- Health is compressed current-loop bodily condition, not wound simulation.
- The sentry is ordinary grounded physical danger.
- Death is not the teacher; lived attempt time is.
- The body resets whole.
- Rest/self-care is deliberate, modest, mundane and time-costly.
- No treatment economy or Herbalism expansion is pulled forward.
- Injury/death reveals no hidden Method.
- The old generic “Every death is practice” meaning must be tightened by Story-owned copy.

No Story conflict requires escalation.

### UX — mechanics questions resolved, readiness recheck required

Landed `30-ux.md` was authored before this Gameplay file and therefore ends **UX NOT READY** because Gameplay-owned values were missing.

This file now supplies those missing mechanics:

- max/scale/precision;
- severity thresholds;
- danger model/cadence;
- qualitative-only pre-commit risk;
- zero-Health ordering;
- Rest time/amount/cost/location/availability;
- completion-based recovery;
- direct Skill/Mastery defence decision;
- authoring primitives;
- old-save repair;
- explicit replacement of the hidden sentry timer.

Gameplay does **not** edit or override the UX file. Agent 30/Agent 00 must recheck its readiness verdict against these settled values.

One intentional choice from UX's allowed alternatives is now binding: **Rest is mechanically unavailable/omitted at full Health**, rather than remaining as a visible disabled action after Health disclosure.

No other UX contradiction is identified.

### Slice-7 dependency — still active

The latest Slice-7 implementation HEAD reviewed immediately before this commit is:

**7dc4a3e037b2e7cb4e5aa3f27d19f4218747d6d5**

It remains active/unaccepted at this handoff.

Final Slice-8 implementation readiness is therefore still gated on:

1. independent Slice-7 acceptance;
2. refresh of the exact accepted Slice-7 HEAD;
3. re-running the sentry tuning seeds if Slice-7 timing/practice/progression changed;
4. resolving any resulting mismatch in Gameplay planning rather than leaving Agent 40 to retune.

This is an integration gate, not a missing Gameplay rule.

---

## 23. Implementation ownership notes

Agent 40 should implement the smallest architecture that satisfies this contract:

- current Health in loop state;
- one canonical 100 max;
- save repair/default rules above;
- Method-level authored danger;
- continuous damage in existing bounded action execution;
- exact fatal sub-chunk truncation;
- existing death/endLoop reuse;
- restoreHealth completion grant;
- healthBelow condition;
- one Hollow Rest/self-care content action;
- content validation;
- deterministic tests;
- narrow UX integration supplied by Agent 30.

Do not create a parallel combat loop, wound engine, Health progression tree or special sentry-only core rule.

Meaningful architecture/authoring additions should update the appropriate author-facing documentation when implementation lands, according to current AGENTS/CONTENT_AUTHORING rules.

---

## 24. Gameplay readiness verdict

The Gameplay discipline has no unresolved implementation-critical number or rule at the reviewed repository state.

The Health state model, damage formula, defence decision, sentry danger, Method risk, continuous execution semantics, fatal ordering, productive-failure boundary, anti-exploit behavior, recovery action, save repair, authoring primitives, balance seeds, tests and Slice-9 exclusions are all settled.

Final **Slice-8 implementation readiness** remains gated on Agent-00 reconciliation after:

- Agent 30 rechecks its currently-not-ready UX handoff against this landed Gameplay contract; and
- Slice 7 reaches independent acceptance and is refreshed one final time.

Those gates do not leave Gameplay choices for Agent 40.

GAMEPLAY READY
