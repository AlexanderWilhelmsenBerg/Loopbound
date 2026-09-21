# Slice 8 — Agent 00 final cross-discipline integration

## Status

This document is the integrated implementation contract for **Slice 8 — Health**.

It is planning-only. It does not implement Slice 8, modify Slice-7 implementation, or merge anything.

At this integration pass:

- **Story:** READY.
- **Gameplay:** READY.
- **UX:** READY.
- **Slice-7 independent implementation acceptance:** **not yet recorded** for the current candidate HEAD.
- **Overall Slice-8 implementation readiness:** **NOT READY only because the Slice-7 dependency gate is still open.**

All Slice-8 implementation-critical Story, Gameplay, UX, persistence, authoring, validation and test decisions are otherwise settled below. Agent 40 must not retune or invent the missing design while implementing.

---

# 1. Exact reviewed repository state

Repository authority: Forgejo repository **alexander/Loopbound**.

Exact state refreshed immediately before this integration commit:

| Item | Reviewed state |
| --- | --- |
| Current main | **def85e6c9880335b310747d2098bbd22d0c821df** |
| Slice-8 planning PR | Forgejo PR #7 — Plan Slice 8 Health |
| Slice-8 planning branch | **mcp/slice-8-readiness** |
| Slice-8 planning HEAD integrated here, before this commit | **40144e7526e05abd57fcb4955f97f45083f2629d** |
| Slice-7 implementation PR | Forgejo PR #6 — Implement Slice 7 Method integration |
| Latest Slice-7 implementation candidate HEAD | **7dc4a3e037b2e7cb4e5aa3f27d19f4218747d6d5** |
| Slice-7 PR base | **def85e6c9880335b310747d2098bbd22d0c821df** |
| Slice-7 base freshness | 0 commits behind main |
| Slice-7 mergeability | mergeable |
| Slice-7 exact-HEAD Forgejo checks | success |
| Slice-7 exact-HEAD Actions run | PR verification run #152, success |
| Accepted Slice-7 implementation HEAD | **NONE RECORDED YET** |

Forgejo PR #6 currently contains no submitted review and no PR conversation comment recording independent Agent-50 acceptance. Green CI and mergeability are necessary evidence, but under AGENTS.md they are not substitutes for the independent game-acceptance gate.

This integration therefore reconciles Slice 8 against the exact current Slice-7 candidate HEAD, but cannot call that candidate the accepted HEAD.

If Agent 50 later accepts **7dc4a3e037b2e7cb4e5aa3f27d19f4218747d6d5** unchanged, Agent 00 needs only a final dependency refresh and confirmation that the accepted exact HEAD is still this one.

If Slice-7 HEAD moves before acceptance, Agent 00 must refresh the exact accepted revision. Any material change to sentry timing, continuous-practice rate, Skill relevance, Mastery curves, Method discovery/availability, Method UI or persistence must be returned to the owning Slice-8 discipline before implementation readiness is declared.

---

# 2. Start gate and specialist readiness

All required specialist handoffs exist on the shared Slice-8 planning branch:

- sprint-planning/slice 8/10-story.md
- sprint-planning/slice 8/20-gameplay.md
- sprint-planning/slice 8/30-ux.md

Their final discipline verdicts are:

- **STORY READY**
- **GAMEPLAY READY**
- **UX READY**

No specialist discipline is being self-authored by Agent 00.

The three handoffs now agree on the complete Slice-8 vertical slice. Their earlier dependency notes are resolved except for the external Slice-7 independent-acceptance gate.

---

# 3. Integrated player experience

Slice 8 proves one coherent idea:

> **The body resets. What the protagonist learned does not.**

The player should experience the west sentry as the first readable physical-risk lesson:

1. a legitimately known dangerous approach communicates **Health risk** before commitment;
2. the protagonist enters with a current body at full Health;
3. danger removes Health only while the dangerous action is actually being lived;
4. early sword attempts can kill the current body before the action completes;
5. legitimate Skill and Mastery earned during the lived portion of that attempt remain valid;
6. death itself awards nothing;
7. the next body begins whole at full Health;
8. repeated legitimate learning shortens exposure and eventually makes the same physical problem manageable;
9. a separately discovered non-combat Method can avoid Health damage without being leaked by the risk UI;
10. deliberate Rest can recover some current-loop Health at a meaningful time cost, with no free passive regeneration.

Health is current-loop physical condition, not permanent progression, not a wound simulator and not a new Learning track.

---

# 4. Story reconciliation

Story's Health fiction is binding:

- Health is a compressed representation of current bodily condition.
- It may represent being struck, battered, winded or cumulatively hurt without naming anatomical wounds.
- Slice 8 adds no wound slots, fractures, organs, blood-volume simulation, scars, disabilities or persistent injuries.
- The west sentry is an ordinary competent armed human, not a supernatural execution device.
- Harm can communicate that the current approach is physically dangerous, but pain is not clairvoyance.
- Injury, near-death and death reveal no hidden Method, future phase, future attack, prerequisite or omniscient enemy statistic.
- Death means the current body and current attempt have ended.
- Reset restores the body whole without new cosmology.
- NPCs and the ordinary world do not remember prior-loop injury, treatment or death unless existing canon separately says so.
- Health itself needs no fictional discovery, Journal entry, persistent health-known flag or lore explanation.
- Recovery is deliberately mundane: **Rest and tend yourself**.
- Death prose must attribute learning to the lived attempt, not to dying.

Preferred sentry-death meaning:

> **The Hollow sentry kills you. You remember every exchange that came before the end.**

The current generic early-loop line **Every death is practice. You remember everything.** is too broad for the settled causal boundary. Slice-8 implementation must revise its meaning to the Story-approved principle:

> **Every meaningful attempt can teach. You remember what you lived.**

Equivalent Story-owned wording is acceptable. **Your body forgets. Your hands don't.** remains compatible.

No unresolved Story decision remains.

---

# 5. Canonical Health model

## 5.1 Scale and state

Health is loop-local numeric state.

Binding values:

| Rule | Value |
| --- | ---: |
| Minimum | 0 |
| Maximum | **100** |
| Fresh-loop Health | **100** |
| Next-loop/reset Health | **100** |
| Death threshold | **Health <= 0** |
| Permanent max-Health progression | **none** |

The canonical current-loop gameplay value is one numeric Health value. Runtime mutation clamps it to the inclusive range 0..100.

Health is not stored in persistent progression and there is no persistent max-Health field.

## 5.2 Severity projection

Severity is presentation only and applies no gameplay modifier:

- **Healthy:** Health == 100.
- **Injured:** 25 < Health < 100.
- **Critical:** 0 < Health <= 25.
- **Dead:** Health <= 0, immediately resolved as loop death rather than a playable state.

Being Injured or Critical does not slow actions, reduce Skill, change damage, alter max Health or create a hidden injury status.

## 5.3 Numeric precision

Simulation retains full finite numeric precision.

Player display is:

- 0 -> **0**
- positive Health >= 0.1 -> one decimal, **truncated downward**, not rounded upward
- 0 < Health < 0.1 -> **<0.1**
- maximum -> **100**

The UI must never round a living fractional value upward in a way that overstates survivability.

---

# 6. Same-loop serialization, old saves and repair

Health is current-loop state and therefore survives saving/loading the **same loop**, including a wounded body and an active task.

Required examples:

- 100 -> save/load -> 100
- 63.5 -> save/load -> 63.5
- wounded active dangerous task -> save/load preserves both Health and the same saved task progress
- completed Rest -> save/load preserves the restored Health

Loading does not heal.

Repair semantics are intentionally asymmetric so an old save is not confused with a corrupt new save:

| Saved state | Repair result |
| --- | --- |
| Health property genuinely missing | **100** |
| Present finite value in range | preserve |
| Present finite value >100 | clamp to **100** |
| Present finite negative value | clamp to **0** |
| Present malformed value: null, wrong type, non-finite or otherwise non-numeric | **0** |

A repaired non-ended loop at Health 0 must resolve canonical death **before offline progress or another action can execute**. Corrupt Health must not become a free resurrection.

An ended-loop save remains ended. Beginning the next loop uses normal loop creation and starts the new body at 100.

No conversion may infer a permanent Health advantage from Knowledge, Skill, Mastery, loop history or any old persisted progression.

## 6.1 Health-disclosure latch

UX requires Health, once disclosed, to remain visible for the remainder of that loop even after recovery to full.

Therefore disclosure state is also **loop-local presentation state**:

- initial value in a fresh loop: not disclosed;
- becomes disclosed when a legitimately rendered known-danger choice requires pre-commit disclosure, or on the first actual Health loss for on-first-loss danger;
- once true, remains true for the rest of that loop;
- same-loop save/load must preserve the disclosure state, including after healing back to 100;
- next loop resets it;
- it is never persistent progression, Story Knowledge, a Journal topic or a global unlock.

Agent 40 may choose the smallest representation within the existing current-loop model, but may not change these semantics.

---

# 7. Health is authored danger, not elapsed-time drain

Ordinary time causes **zero** Health loss.

Health does not change merely because:

- the loop clock advances;
- the player waits in UI;
- the player travels;
- the player studies;
- a normal safe action runs;
- dialogue is open;
- safe offline progress occurs;
- the doom clock advances;
- the action has a high exertion label.

Slice 8 does not use exertion as Health drain.

Outside an explicit approved recovery grant, ordinary elapsed time also causes **zero** Health restoration.

---

# 8. Binding damage formula

The Slice-8 specialization of the broader Survival formula is:

**DamageTaken = EncounterDanger × ExposureTimeHours × DefenceFactor**

with exact meanings:

- **EncounterDanger** = selected Action Method's authored healthDamagePerHour;
- **ExposureTimeHours** = actual lived dangerous execution seconds / 3600;
- **DefenceFactor** = exactly **1.0** in Slice 8.

Therefore:

**DamageTaken = healthDamagePerHour × actualDangerousExecutionSec / 3600**

and Health becomes the clamped current value after subtracting that damage.

Do not round damage per tick/chunk.

The same dangerous lived time must produce the same result regardless of how engine intervals are divided.

## 8.1 Skill/Mastery interaction and double-count prevention

Slice 8 adds **no direct damage-reduction multiplier** from:

- Swordsmanship;
- exact sentry Mastery;
- broad Combat Mastery;
- better-sword ownership;
- magical Aptitude;
- equipment defence;
- a new resistance/armour statistic;
- permanent Health progression.

Existing progression remains useful because it can shorten the effective action duration under its already-authored rules. Shorter execution means less dangerous exposure and therefore less total Health loss.

Examples:

- better Swordsmanship -> faster Swordplay where the existing Skill relationship authorizes it -> less exposure;
- exact sentry familiarity -> faster execution -> less exposure;
- broad Combat familiarity -> faster applicable Methods -> less exposure;
- better-sword 0.8 time factor -> 20% less Swordplay exposure, not a second 20% damage multiplier;
- Evocation Aptitude compression -> less Evocation exposure, not magical damage resistance.

The broader survival document allows future DefenceFactor systems. Slice 8 deliberately binds DefenceFactor to 1.0. Agent 40 must not pull those future systems forward.

---

# 9. Continuous dangerous execution

The current Slice-7 candidate already simulates long actions in bounded intervals of at most 30 in-loop seconds. Health extends that path; it does not add a parallel combat simulator.

For a positive danger rate:

**secondsToZero = currentHealth × 3600 / healthDamagePerHour**

For each intended execution interval:

**actualSec = min(plannedSec, secondsToZero)**

The doom-clock boundary remains authoritative if it occurs earlier.

If Health reaches zero inside what would otherwise be a 30-second interval, simulation truncates at the exact lethal instant.

The engine must not:

- simulate unused seconds after zero;
- award Skill or Mastery for unused seconds;
- decrement task remaining time for unused seconds;
- advance loop/doom clocks for unused seconds;
- fire completion merely because the untruncated chunk would have crossed task completion.

Positive-danger active Methods are offline-ineligible in Slice 8:

- saved Health remains unchanged while away;
- saved dangerous-task remaining time remains unchanged while away;
- no danger is simulated for the away interval;
- no Skill/Mastery practice is awarded for that away interval.

Safe actions, including the approved Rest action, retain existing safe offline rules.

---

# 10. Authoring architecture

Health rules must be generic and data-driven.

Core Health logic must not hard-code:

- act_fight_bandit_sentry;
- any sentry Method ID;
- Serah;
- a specific Story event;
- Bellhollow narrative identities.

## 10.1 Method-level danger

Danger belongs to the **Action Method**, because one problem can have physically dangerous and non-dangerous approaches.

The minimum reusable authoring profile is semantically:

**danger: { healthDamagePerHour, disclosure, optional deathHeadline }**

where:

- omitted danger means zero Health damage;
- healthDamagePerHour is finite and strictly >0 when present;
- disclosure is exactly **known** or **onFirstLoss**;
- known allows truthful pre-commit risk disclosure once the Method itself is legitimately rendered;
- onFirstLoss forbids pre-commit risk disclosure and reveals Health only when harm actually occurs;
- optional deathHeadline is presentation copy subject to Story ownership.

Do not infer danger from Combat category, Extreme exertion, Method label, animation or ID.

## 10.2 Generic recovery grant

Add one generic successful-completion Health grant with semantics equivalent to:

**restoreHealth(amount)**

Rules:

- amount finite and >0;
- resolves only on normal successful completion;
- clamps at 100;
- does not revive a dead body;
- does not resolve on fatal interruption;
- creates no persistent progression.

Slice 8 does not require a duplicate event/dialogue Health-effect system.

## 10.3 Generic Health condition

Add one generic condition sufficient for recovery availability with semantics equivalent to:

**healthBelow(value)**

Rules:

- strict current Health < value;
- value finite and within 0..100;
- Rest uses 100.

Do not introduce a broad wound-condition DSL for Slice 8.

## 10.4 Existing action semantics remain descriptive

Category, exertion and persistence metadata remain descriptive. Exertion does not automatically drain Health.

Rest should use the existing action/content system with the appropriate Rest/loop-local physical semantics rather than a bespoke HUD heal button.

---

# 11. West-sentry vertical slice

The west sentry is the first physical-risk proof.

## 11.1 Swordplay

Method: **method_sword — Swordplay**

Binding danger:

- **95 Health/hour**
- disclosure: **known**

Resolved current Slice-7 candidate behavior used for tuning:

- effective authored/runtime base time before progression: **13,500 seconds / 225 minutes**
- committed action
- qualifying Swordsmanship relationship
- continuous sentry practice
- current resolved exact-practice rate: **1/600 rep per in-loop second**

The old hidden practice.failure survival timer must be removed/retired as a lethal predicate when Health lands.

Continuous practice remains. The hidden kill timer does not.

## 11.2 Evocation

Method: **method_evocation — Evocation**

Binding danger:

- **95 Health/hour**
- disclosure: **known**

Current base time: **600 seconds**.

Current minimum prerequisite remains Evocation level 1 plus the existing 6 mana cost.

At the current level-1 Aptitude factor of 0.88, a minimally qualified no-familiarity execution is about 528 exposed seconds and about **13.93 Health** from full Health.

Evocation does not acquire a new magical-backlash or self-burn system in this slice. Its safety advantage comes from shorter exposure.

## 11.3 Slip past him

Method: **method_slip_past — Slip past him**

Binding Health danger: **0**.

It has no danger profile.

Do not show a compensating **Safe** badge.

Accepted/current Slice-7 boundaries remain:

- undiscovered -> absent and non-executable;
- discovery comes from exact retained western-watch Knowledge;
- broader patrol Knowledge is not an alternate discovery source;
- discovered but missing quiet footwork -> visible unavailable under Slice-7 rules;
- available -> normal Method execution;
- direct execution of undiscovered/unavailable state fails closed.

Health loss, injury, critical Health and death do not reveal this Method or its prerequisite.

## 11.4 No double lethality

The visible Health system **replaces** the old hidden sentry survival-duration death mechanic.

They must not coexist.

There is one physical fatal predicate for these Slice-8 sentry Methods: **Health <= 0**.

---

# 12. Sentry tuning and required balance behavior

West-sentry danger is exactly **95 Health per in-loop hour**.

At full Health, uninterrupted exposure reaches zero at:

**3,789.473684 seconds ≈ 63 minutes 9.5 seconds**

Static acceptance probes against the currently reviewed Slice-7 timing/progression configuration:

| Probe | Swordsmanship | Exact sentry reps | Broad Combat reps | Effective Sword time | Projected Health loss | Expected result |
| --- | ---: | ---: | ---: | ---: | ---: | --- |
| Fresh novice | 0 | 0 | 0 | 225.00m | 356.25 | fatal at ~63.16m |
| Some learning | 10 | 4 | 0.48 | ~92.83m | ~146.97 | fatal |
| Near threshold | 20 | 8 | 0.96 | ~63.40m | ~100.38 | narrowly fatal |
| Full exact + self-taught ceiling | 25 | 12 | 1.44 | ~52.39m | ~82.96 | survives with ~17.04 |
| Full exact + instructed sample | 30 | 12 | 1.44 | ~50.38m | ~79.77 | survives with ~20.23 |

Current progression-sequence seed from a fresh otherwise-untrained protagonist:

| Attempt | Start-state task | Lived exposure | Expected retained result |
| --- | --- | --- | --- |
| 1 | 225m | ~63.16m, fatal | ~6.316 exact, ~0.758 broad, ~2.62 Swordsmanship |
| 2 | ~81.76m | ~63.16m, fatal | exact reaches 12, ~1.516 broad, ~4.82 Swordsmanship |
| 3 | ~62.38m | ~62.38m, completes | ~1.23 Health remains, ~2.264 broad, ~6.43 Swordsmanship |

These are acceptance seeds, not a new subsystem.

Agent 40 must not alter 95/hour to make a moved Slice-7 implementation fit. If the independently accepted Slice-7 revision materially changes the timing/practice inputs, Gameplay owns the re-tuning decision.

Player-facing UI does **not** expose 95/hour, expected damage, enemy DPS or the static-probe arithmetic.

---

# 13. Exact mid-action death ordering

This ordering is implementation-critical.

All learning, clocks, damage and task progression in a fatal interval use the same **actualSec**, already truncated to the exact Health-zero instant.

1. **Resolve the intended interval and lethal boundary.** Determine planned execution from remaining requested simulation, current task, doom boundary and remaining task time; truncate to the exact time-to-zero when earlier.
2. **This actualSec is lived execution.** Nothing after it happened.
3. **Credit qualifying Skill practice for actualSec only.** Use existing Skill relationship and challenge relevance. Damage/death adds no relevance multiplier.
4. **Credit exact and broad Mastery for actualSec only.** Preserve existing exact hard cap and broad-rate semantics. No completion rep is awarded for a task that does not complete.
5. **Advance the same actualSec.** Advance loop clock, doom clock and active-task remaining execution by actualSec only, then apply the continuous Health damage for exactly actualSec.
6. **Check Health immediately.** If Health <=0, the fatal branch wins. If task completion and Health zero occur at the same instant, **death wins the tie**.
7. **Terminate the action.** Stop the active task; simulate no more time; resolve the already-earned Skill-practice episode; record an interrupted/fatal action result; do not emit normal Completed feedback.
8. **Suppress all completion-only effects.** No normal grants, completion event, completion Aptitude XP, completion-only Mastery, achievement, solved-state flag or dialogue fires.
9. **End the loop through the existing death path.** Record fatal interruption evidence before calling the existing death/end-loop machinery so the summary can show the interrupted action and retained learning truthfully.
10. **Settle legitimate persistent progression.** Existing loop settlement banks only the Skill/Mastery/Knowledge that had legitimately accrued before death.
11. **Begin Next Loop restores the body.** Normal next-loop creation returns Health to 100.

The implementation may organize function calls differently, but no observable or persistence ordering may violate this contract.

A fatal sentry Swordplay or Evocation attempt specifically must not:

- set sentry_down;
- set path_open;
- fire first-victory content;
- grant completion-only Evocation Aptitude XP;
- run actionPerformed success events;
- show Completed;
- grant any reward for the unused portion of the fatal interval.

---

# 14. Productive death and retained learning

A fatal attempt may preserve learning only because the protagonist actually lived the qualifying part of the attempt.

Legitimate pre-death retention may include:

- qualifying Swordsmanship practice from lived sword execution;
- exact sentry Mastery earned during lived execution;
- broad Combat Mastery earned during lived execution;
- persistent Knowledge/discovery that genuinely fired before the later fatal instant;
- other already-approved persistent progression legitimately earned before death.

Death itself must never add:

- Health XP;
- death XP;
- death Mastery;
- a zero-Health bonus;
- a near-death Skill multiplier;
- extra exact/broad reps for the fatal tick;
- Method discovery;
- quiet-footwork capability;
- hidden sentry Knowledge;
- completion-only rewards from the interrupted action.

The binding causal rule is:

> **Lived execution teaches; zero Health only ends the attempt.**

The current summary aggregates several loop-wide gains. UI must not claim **this fatal fight taught all of these** unless the engine has trustworthy attempt-local provenance.

Without such provenance, use neutral wording such as:

> **Experience earned before death remains below.**

No new death-reward ledger is required.

---

# 15. Recovery contract

Slice 8 has exactly one recovery source:

> **Rest and tend yourself**

It is an ordinary authored World action, not a HUD heal button.

Binding mechanics:

| Rule | Value |
| --- | --- |
| Location | **amulet_hollow only** |
| Availability | active loop, no other active task, **0 < Health < 100** |
| Full Health | unavailable / may be omitted; never spends time for zero effect |
| Dead | unavailable because death resolves first |
| Duration | **1,800 in-loop seconds / 30 minutes** |
| Restore | **+20 Health** on successful completion |
| Resource cost | **none** |
| Hydration/Satiety cost | **none; those systems do not exist yet** |
| Interruptible | **yes**, ordinary cancellation |
| Partial recovery | **none** |
| Repeatable | yes while below 100 |
| Overheal | clamp to 100 |
| Skill relationship | none |
| Exact Mastery gain | 0 |
| Broad Mastery gain | 0 |
| Aptitude/Knowledge reward | none |
| Time compression | none in Slice 8 |
| Persistence | loop-local physical outcome only |

Examples:

- 90 -> 100
- 78 -> 98
- 18 -> 38
- cancel at 1,799 seconds -> no Health restored

Rest can use normal **safe deliberate action** offline progression. Health changes only when the explicit Rest completion grant resolves.

There is no:

- passive regeneration;
- bandage resource;
- Health potion;
- herb-to-healing reinterpretation;
- Maren treatment requirement;
- healer faction;
- Life-magic healing tree;
- Herbalism progression.

Those would broaden the slice.

---

# 16. UI disclosure and HUD contract

## 16.1 Progressive disclosure

Health is not permanently visible from the opening frame of every fresh loop.

Binding reveal rule:

1. while Health is full and no currently rendered legitimately known choice exposes the protagonist to known Health danger, the Health HUD may remain absent;
2. a currently rendered **known-danger** Method reveals Health **before commitment**;
3. an **onFirstLoss** danger does not preview itself; first actual Health loss reveals Health immediately;
4. after Health has appeared in a loop, it remains visible for the rest of that loop, including after recovery to full;
5. the next loop starts full and disclosure resets.

The reveal trigger must inspect only content the player is already legitimately allowed to see. It must not scan undiscovered Methods or secret future hazards.

## 16.2 HUD scope and placement

Slice 8 adds **Health only**.

Health belongs in the existing global CharacterPanel/status strip:

- text column beside the protagonist sprite;
- below region title;
- above active-action progress/idle hint;
- visible across primary screens once disclosed.

Do not put Health among inventory/resource chips.

Do not create a separate permanent Survival dashboard.

Do not render placeholders for future Hydration or Satiety.

## 16.3 Visible Health information

Once disclosed, show all of:

- supplemental body/heart identity glyph;
- the word **Health**;
- current/max;
- severity word;
- horizontal bar.

Example:

**Health 24.9 / 100 · Critical**

The bar is supplemental, not the only state signal.

Accessible progress semantics must expose current, min 0, max 100 and truthful value text/severity.

## 16.4 Known danger preview

For sentry Swordplay and Evocation, show only:

> **⚠ Health risk**

Do not show:

- 95/hour;
- projected damage;
- exact enemy DPS;
- future phases;
- hidden Method risk;
- hidden prerequisite information.

Slip past him shows neither risk nor a **Safe** badge.

## 16.5 Active damage feedback

While damage is actually occurring:

- Health number/bar decreases;
- severity updates at thresholds;
- active Method identity remains visible;
- the active action gains stable causal text such as **⚠ Taking damage**.

Do not stream per-tick floating damage, rapid toasts or flashing.

For assistive technology:

- announce first Health loss politely;
- announce transition into Injured;
- announce transition into Critical;
- announce successful deliberate recovery;
- do not live-announce every damage tick;
- let the death/summary surface announce the final fatal state.

## 16.6 Fatal presentation

Fatal hierarchy:

1. death/interrupted-action heading;
2. action identity and selected Method where relevant;
3. explicit statement that the attempt ended before completion and Health reached 0;
4. Story-owned death flavor;
5. legitimate retained learning/progression;
6. Begin Next Loop.

Do not render normal success checkmarks, Completed, completion rewards or solved-state language for the fatal action.

The fatal state should receive focus/announcement before retained-progression content.

---

# 17. Slice-7 Method compatibility

Slice 8 preserves the accepted Slice-7 design contract represented by current candidate HEAD 7dc4a3e037b2e7cb4e5aa3f27d19f4218747d6d5:

- Method existence, discovery and availability are separate truths;
- hidden alternatives remain absent;
- undiscovered Methods do not appear in normal UI, locked UI or accessibility output;
- direct engine execution still checks discovery/availability and fails closed;
- discovered unavailable Methods remain unavailable;
- lock wording may not reveal unknown prerequisite identity/source;
- the west-watch exact Knowledge discovers Slip past him;
- quiet footwork is a separate persistent capability requirement;
- broader patrol Knowledge is not a substitute for exact discovery;
- no Method-known persistence array/flag is introduced;
- no Method XP/progression catalogue is introduced;
- exact sentry familiarity remains independent of Method discovery;
- Slip past him has no Swordsmanship relationship;
- the quiet-footwork lesson has no Swordsmanship relationship or Mastery reward;
- resulting Method time/cost remains primary decision information;
- risk UI supplies known consequence, not a recommendation;
- UI must not label a Method Best, Recommended, Safest overall or Optimal.

Health does not rebalance or accelerate Slice-7 discovery.

No future Health mechanic is used to solve Slice-7 Method availability.

---

# 18. Learning boundary

Health does not belong in Learning as progression.

Do not add:

- Health level;
- Health XP;
- Constitution;
- wound progression;
- Health Mastery;
- injury count;
- permanent Health maximum;
- Health-specific persistent upgrade track.

Existing Learning continues to present durable Skill and Mastery/Familiarity.

A dangerous attempt's legitimate existing Skill/Mastery feedback may persist; Health UI does not claim ownership of that progress.

---

# 19. Responsive and accessibility contract

Acceptance target: approximately **400 CSS px width at 1.3× in-game text scale**.

Required:

- no horizontal document overflow;
- Health block fits the status-strip text column beside the current 72×84 sprite;
- current/max and severity may wrap without losing information;
- bar is fluid and does not force page width;
- active action/Method identity wraps independently;
- danger copy wraps;
- Method time/cost remains visible;
- unavailable reason remains readable;
- Rest time/+20/no-cost/projected result remains readable;
- primary execution/recovery controls preserve the existing 44 CSS px target rule;
- no tiny icon-only critical controls;
- no font shrink to escape layout pressure.

Health state must not rely on:

- color alone;
- bar length alone;
- animation;
- flashing;
- a heart icon alone.

Minimum redundant state is:

**text label + exact number + severity word + bar**

Critical additionally receives warning/structural emphasis.

Keyboard and touch must expose the same essential information. Hover may supplement but never carry exclusive risk meaning.

Reduce-motion and colorblind-safe modes must preserve meaning.

Undiscovered Methods remain absent from the accessibility tree.

---

# 20. Validation contract

Do not create a parallel validator.

New authoring must extend both existing validation surfaces:

1. repository/static validation in **content-schema/validate.mjs**;
2. runtime/editable Content Studio/import validation in **validateEditableContent()**.

They must consistently reject at least:

- non-finite danger rate;
- zero/negative danger rate when danger exists;
- unknown danger disclosure value;
- malformed or blank authored death copy where repository text validation applies;
- non-finite restore amount;
- zero/negative restore amount;
- malformed healthBelow condition;
- non-finite healthBelow value;
- healthBelow value outside 0..100;
- malformed references under the existing generic condition/reference rules.

Runtime behavior must fail closed rather than infer danger, recovery or prerequisite truth from labels/categories/IDs.

Existing Method-discovery validation remains intact.

Implementation must update author-facing documentation for the new danger/recovery/Health-condition primitives when source implementation lands.

---

# 21. Required automated and acceptance coverage

Agent 40 must add tests at the appropriate model/engine/content/E2E layers. Agent 50 must verify player-facing behavior in addition to green CI.

## 21.1 Health and save repair

Require proof that:

- fresh loop starts Health 100;
- next loop after death starts 100;
- same-loop wounded save/load preserves 63.5 or equivalent;
- active-task save/load preserves wound + task coherently;
- missing old-save Health defaults to 100;
- malformed present Health repairs to 0 and resolves death before action/offline progression;
- negative repairs to 0 with no free resurrection;
- >100 repairs to 100;
- no persistent field carries wounds/max advantage across reset;
- disclosure latch survives same-loop save/load after reveal and resets next loop.

## 21.2 No passive drain or regeneration

Require proof that:

- ordinary safe lived time drains 0 Health;
- travel/study/safe action time drains 0 Health;
- idle/offline time without explicit Rest changes Health by 0;
- injured Health does not passively regenerate;
- exertion alone does not drain Health.

## 21.3 Continuous danger

Require proof that:

- 30 seconds at 95/hour deals **0.7916666667 Health** within tolerance;
- equivalent elapsed danger produces equivalent damage across chunking;
- danger follows lived execution, not wall time;
- faster effective execution lowers total damage only through exposure;
- better-sword time compression is not double-counted as defence;
- Skill/Mastery have no separate direct Health multiplier.

## 21.4 West-sentry Methods and tuning

Require proof that:

- fresh full-Health Swordplay dies before completion;
- no earlier boundary -> zero occurs around 3,789.473684 executed seconds;
- legacy practice.failure no longer kills in addition to Health;
- minimally qualified level-1 Evocation loses about 13.93 Health on successful no-familiarity completion;
- low-Health fatal Evocation suppresses completion grants;
- available Slip past him loses 0 Health;
- undiscovered Slip direct execution fails closed with 0 time/Health loss;
- discovered-but-unavailable Slip direct execution fails closed with 0 Health loss;
- danger never changes Method discovery/availability;
- Skill20/exact8/broad0.96 probe remains narrowly fatal;
- Skill25/exact12/broad1.44 probe survives at roughly the planned loss;
- current progression seed reproduces approximately fatal/fatal/narrow-complete over the first three sword attempts;
- existing exact Mastery hard cap and broad diminishing semantics remain intact.

## 21.5 Mid-action death

Require proof that:

- fatal interval truncates exactly at Health zero;
- clock/task remaining advance only actual lived time;
- no practice is awarded after zero;
- active action stops immediately;
- Health-zero/completion tie resolves as death;
- fatal sentry does not set sentry_down/path_open;
- fatal action does not emit normal actionPerformed completion effects;
- fatal Evocation receives no completion Aptitude XP;
- result is interrupted/death, not Completed.

## 21.6 Productive failure

Require proof that:

- partial Swordsmanship earned before death persists under existing rules;
- first legitimate fatal practice episode may still recognize Swordsmanship if existing recognition rules are met;
- partial exact sentry Mastery banks;
- partial broad Combat Mastery banks;
- already-fired legitimate Knowledge persists;
- death adds no extra Skill;
- death adds no extra exact/broad Mastery;
- no death/Health bonus ledger exists.

## 21.7 Anti-exploit

Require proof that:

- starting dangerous practice at lower Health never grants more lived practice;
- cancellable dangerous actions retain damage already taken and gain no completion reward/refund;
- restarting does not heal or add restart bonuses;
- save/reload preserves a coherent Health/task/progression snapshot;
- positive-danger active Methods do not advance offline;
- switching Methods does not reset Health or reveal hidden alternatives.

## 21.8 Recovery

Require proof that:

- Rest exists only in amulet_hollow;
- unavailable at 100;
- available at playable Health between 0 and 100;
- takes exactly 1,800 seconds;
- restores exactly +20;
- 90 ->100, not 110;
- 78 ->98;
- cancellation before completion restores 0;
- repeatable while injured;
- costs no resource;
- grants no Skill/Mastery/Aptitude/Knowledge/persistent Health;
- deliberate safe offline Rest heals only when its normal completion resolves.

## 21.9 UX and Slice-7 regressions

Require E2E/accessibility proof that:

- known sentry danger reveals Health before commitment;
- unforeseen/on-first-loss danger does not leak early;
- once disclosed, Health remains for the loop even after full recovery;
- risk UI does not reveal undiscovered Slip past him;
- Health loss/death does not reveal west-watch Knowledge or quiet footwork;
- Available/Unavailable/Selected Method behavior stays intact;
- current/max + severity + bar are visible and non-color-only;
- first loss and severity transitions are intelligible without tick-announcement spam;
- fatal summary identifies the interrupted action/Method and completion failure before retained learning;
- loop-wide gains are not falsely attributed to the fatal action;
- next loop is physically whole;
- Learning has no Health progression;
- 400 CSS px / 1.3× text scale has no horizontal overflow;
- keyboard-only flow can read risk, execute Methods, Rest and continue through death/reset;
- touch has equivalent information and usable targets;
- reduce-motion/colorblind-safe presentation retains meaning;
- no Hydration/Satiety placeholder appears.

---

# 22. CI and implementation validation

The authoritative CI contract is Forgejo Actions under CI_CHECKS.md.

For the eventual Slice-8 implementation PR, exact-HEAD acceptance requires the applicable repository checks, including:

- npm run validate:content
- npm run test:content
- npm test
- npm run typecheck
- npm run lint
- npm run format:check
- npm run build:web
- npm run test:e2e
- npm audit --omit=dev --audit-level=high

Forgejo's exact implementation-PR HEAD must have the required successful statuses. A pass for an earlier commit does not carry forward after the branch moves.

Passing CI is necessary, not sufficient. Agent 50 still owns independent game acceptance for mechanics, persistence, narrative consistency, UX and regression risk.

---

# 23. Explicit Slice-9 exclusions

Slice 8 must not pull forward:

- Hydration;
- Satiety;
- hunger;
- thirst;
- lived-time Hydration/Satiety drain;
- exertion-based Hydration/Satiety drain;
- auto-consumption;
- starvation;
- dehydration;
- food/water routine UI;
- three-meter Survival HUD;
- empty future meter placeholders.

Slice 8 also does not add passive Health drain merely because time/exertion exists.

Health is the only Survival meter in the shipped Slice-8 UI.

---

# 24. Broader exclusions

Also out of scope:

- permanent wounds/scars/disabilities;
- permanent max-Health progression;
- detailed anatomical wounds;
- armour/Defence progression;
- new combat simulator;
- enemy-stat/DPS UI;
- bandages;
- first-aid kits;
- Health potions;
- Herbalism progression;
- Life-magic healing;
- healer factions/clinics;
- broad treatment economy;
- new sentry phases;
- new sentry Methods;
- Method recommendations/rankings;
- Method XP/catalogue;
- changing catastrophe timing;
- changing Slice-7 discovery to compensate for Health.

---

# 25. Reconciliation against the current Slice-7 candidate

The exact current Slice-7 candidate HEAD **7dc4a3e037b2e7cb4e5aa3f27d19f4218747d6d5** supplies the implementation seams Slice 8 expects:

- generic ActionMethod discovery through discoveredIf;
- exact west-watch discovery for Slip past him;
- separate quiet-footwork availability requirement;
- direct execution fails closed when a Method is not legitimately available;
- current Method chooser/presentation keeps hidden alternatives hidden;
- active Method identity is available during execution;
- current long-action loop already bounds action work to <=30 in-loop-second chunks;
- continuous Skill/Mastery practice is credited during lived sentry execution;
- loop settlement banks current-loop Mastery into persistent Mastery;
- current save repair path and createLoopState path provide the required places for a new loop-local field;
- existing endLoop("death") / settleLoop / Begin Next Loop architecture can be reused;
- the current hidden sentry practice.failure branch is a clear seam to retire rather than preserve beside Health;
- resolved sentry sword timing/practice inputs match the Gameplay tuning used above;
- existing status-strip and Method chooser provide the UX insertion points without a new dashboard;
- static and runtime/editable validators already form the paired validation architecture to extend.

No Slice-8 contradiction with this candidate was found.

This is still **candidate reconciliation**, not final dependency satisfaction, because independent Slice-7 acceptance has not yet been recorded.

---

# 26. Unresolved findings and dependency gate

There is exactly one implementation-readiness blocker.

## BLOCKER S8-DEP-01 — Slice-7 implementation has not completed independent acceptance

**Owner:** Agent 50 — Code Reviewer / Game Acceptance.

**Current exact candidate:**  
**7dc4a3e037b2e7cb4e5aa3f27d19f4218747d6d5**

**Current evidence:**

- PR #6 open;
- candidate is mergeable;
- candidate is current with main;
- exact-HEAD Forgejo Actions checks are green;
- no submitted Forgejo review or PR comment records Agent-50 acceptance.

**Smallest required repair:**

1. Agent 50 completes independent final Slice-7 acceptance against the exact current PR #6 HEAD.
2. Agent 50 records the exact accepted HEAD and verdict.
3. Agent 00 refreshes PR #6 and the accepted exact HEAD.
4. If the accepted HEAD is still **7dc4a3e037b2e7cb4e5aa3f27d19f4218747d6d5**, confirm this integration unchanged and close the dependency gate.
5. If the accepted HEAD differs materially in sentry timing/practice/progression, Method discovery/availability, persistence or Method UI, return only the affected decision to the owning Slice-8 specialist before declaring readiness.

No Agent-40 implementation work is needed to repair this blocker.

No Story, Gameplay or UX specialist repair is currently required.

---

# 27. Final readiness verdict

The Slice-8 implementation contract itself is complete:

- Story ready;
- Gameplay ready;
- UX ready;
- Health model settled;
- damage and sentry tuning settled;
- Method-specific danger settled;
- exact death ordering settled;
- productive-death retention settled;
- recovery settled;
- generic authoring primitives settled;
- persistence and old-save repair settled;
- disclosure/HUD/accessibility settled;
- validation settled;
- test/acceptance coverage settled;
- Slice-9 exclusions explicit;
- no implementation-critical design choice is intentionally delegated to Agent 40.

However, the required upstream dependency has not yet crossed independent acceptance.

# SLICE 8 IMPLEMENTATION NOT READY

**Exact blocker:** Slice-7 PR #6 has no recorded independent Agent-50 acceptance for candidate HEAD **7dc4a3e037b2e7cb4e5aa3f27d19f4218747d6d5**.

**Owner:** Agent 50.

**Smallest repair:** independently accept the exact Slice-7 implementation HEAD, then have Agent 00 refresh/reconcile that accepted exact HEAD against this contract.