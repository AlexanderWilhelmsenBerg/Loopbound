# Loopbound Gameplay Mechanics Plan Addendum

Status: **Agent 20 gameplay-design addendum for PR #33**

Owner: **Agent 20 — Gameplay Mechanics & Balance**

This document supplements `plan.md` with the gameplay-design decisions resolved during the Agent 20 design-owner review of PR #33. It exists so Agent 00 can reconcile the cross-discipline plan without losing the detailed Gameplay contract.

Repository state, current code, `AGENTS.md`, merged implementation and accepted specialist reviews outrank this document if they later conflict.

This is a **design document only**. It does not authorize implementation outside the sequencing and ownership established by Agent 00 and `AGENTS.md`.

## 1. Canonical progression relationship

Loopbound should distinguish the following concepts mechanically:

- **Discovery** — knowing that something exists or can be reached.
- **Knowledge** — facts, observations, clues, theories and learned information about something.
- **Skill** — broad transferable competence in a domain.
- **Mastery** — familiarity and execution efficiency with a particular task, process or encounter.
- **Method** — a particular way of solving a problem.

These concepts may interact, but they must not collapse into duplicate progression bars.

### Existing broad Mastery groups

Existing broad Mastery groups such as Combat remain **execution familiarity**, not future general Skills.

They represent modest transfer of repeated physical/process familiarity across related actions. Their role is primarily execution efficiency. They do not gain teachers, curricula or learning ceilings merely because Skills are introduced.

General Skills carry the more meaningful transferable competence layer: techniques, capability gates, demonstrations, teacher progression and performance against unfamiliar problems.

Broad Mastery groups must not become a second player-facing Skill tree.

### No automatic Mastery-to-Skill feeding

Exact task/route/encounter Mastery and broad Mastery do not automatically convert into or feed general Skill progress.

One action may independently grant:

- exact task/route/encounter Mastery;
- a small amount of broad group Mastery;
- relevant general Skill practice;

but each reward is governed by its own mechanics.

## 2. Exact Mastery has a finite useful endpoint

Exact task, local route/travel-familiarity and encounter Mastery use a **literal finite effective-practice cap**.

Once that cap is reached:

- further physical repetitions may still occur;
- telemetry or historical repetition counts may continue if useful;
- effective exact Mastery does not increase;
- no further exact-Mastery execution benefit is earned;
- the UI may legitimately communicate a completed state such as **Fully understood** or **Mastered**.

The denominator should not be exposed early if doing so would reveal unseen encounter structure.

### West sentry contract

The west sentry must eventually have nothing meaningful left to teach about the exact sentry encounter.

At full sentry familiarity:

- the player has exhausted sentry-specific learning;
- fighting him can still exercise a general Skill if the encounter remains sufficiently challenging;
- broad Combat Mastery can still progress under its own diminishing/capped rules;
- exact sentry Mastery grants nothing further.

This prevents the sentry from remaining an infinite exact-training dummy.

## 3. Skill does not raise the exact-Mastery ceiling

General Skill does **not** increase how much opponent-specific knowledge exists.

The amount there is to learn about a particular opponent or exact task is finite and authored independently of broad Skill.

Better Skill instead determines how effectively the protagonist can exploit what they have learned.

Example:

- a novice may know that the sentry overcommits after a certain attack;
- a trained swordsman with the same sentry knowledge can position earlier, choose a better counter and execute the opening more efficiently.

Therefore the canonical relationship is:

> **Exact Mastery = how well I know this particular problem.**  
> **Skill = how capable I am of exploiting what I know.**  
> **Method = which solution I choose.**

Any wording in `plan.md` suggesting that broad Skill raises an exact opponent-Mastery ceiling should be removed during Agent 00 reconciliation.

## 4. Self-taught Skill plateaus

General Skills use persistent competence plus a persistent current learning ceiling.

A representative learning model is:

```text
dS/dH = R × Q × I × (1 - S/C)
```

where:

- `S` = current Skill competence;
- `C` = current learning ceiling;
- `R` = base Skill learning rate;
- `Q` = challenge relevance;
- `I` = instruction/practice quality;
- `H` = effective practice time.

The exact formula and constants remain subject to playtesting, but the semantic contract is canonical.

### Skill onset

A basic Skill may begin through meaningful unguided practice once the protagonist can conceive of the activity.

Formal instruction is not required for the first self-taught progress.

For Swordsmanship, meaningful sword use against resistance can establish the Skill and its initial low self-taught ceiling. Formal Footwork/safe-handling instruction becomes important for progressing beyond crude self-teaching.

### Approaching the plateau

As competence approaches the current ceiling:

- general Skill growth slows;
- the UI should communicate diminishing new learning qualitatively;
- exact Mastery may continue if the exact task/route/encounter is not yet fully understood.

### At the plateau

Once a Skill reaches its current ceiling:

- related practice grants zero additional general Skill progress;
- physical outcomes still occur;
- exact Mastery and broad Mastery may still progress if eligible;
- Methods can still be practiced and used.

### No hidden XP banking

Practice performed while capped does **not** bank latent Skill XP for later.

When a teacher raises the ceiling, future practice becomes productive again. Old capped repetitions are not retroactively converted into competence.

This is required to prevent optimal play from becoming “grind while capped, buy one lesson, receive all hidden XP at once.”

## 5. Teacher and instruction contract

Teachers should normally change **what the protagonist can learn next**, rather than simply selling completed progress.

A normal lesson may:

- raise a learning ceiling;
- unlock the next curriculum stage;
- unlock techniques or Methods;
- improve practice quality during guided training;
- identify/correct a bad habit;
- establish persistent Knowledge required for later demonstrations.

### Direct progress

Teachers should not normally grant completed Skill levels directly.

If a lesson contains genuine practice, that practice may produce ordinary Skill progress through the same learning model at an appropriate instruction-quality multiplier.

This is not a flat XP purchase; it is productive practice with expert feedback.

### Persistence

The following may persist between loops:

- understood lessons;
- raised learning ceilings;
- curriculum milestones;
- unlocked techniques/Methods;
- general Skill competence;
- knowledge-based demonstrations already satisfied where semantically appropriate.

Ordinary physical teacher/world state still resets normally.

### Representative Swordsmanship sequence

1. The protagonist repeatedly uses a sword and begins Swordsmanship under a low self-taught ceiling.
2. Exact sentry familiarity improves quickly; broad Swordsmanship improves slowly.
3. Swordsmanship approaches its self-taught plateau and gains visibly slow.
4. The protagonist reaches the plateau; further unguided sentry practice gives no more Swordsmanship.
5. A credible instructor identifies structural mistakes and raises the learning ceiling, potentially unlocking a technique/Method.
6. The protagonist returns to practice; Swordsmanship grows again.
7. The sentry eventually becomes too easy to remain a useful source of broad combat learning, even though fighting him is still possible.

## 6. Two-speed learning requirement

Repeated sentry fights must create two visibly different learning speeds:

- **exact sentry Mastery rises quickly**;
- **general Swordsmanship rises slowly**.

The player should be able to reach the state:

> “I know this sentry very well, but I am still a novice swordsman.”

That state is a core acceptance criterion for the learning system.

### Representative provisional tuning

The following values are **playtest seeds, not production constants**:

- Swordsmanship self-taught ceiling: approximately **25 / 100**;
- first meaningful local instruction ceiling: approximately **55 / 100**;
- Swordsmanship base learning rate: approximately **3.5 competence/hour** before relevance, quality and plateau modifiers;
- unguided dangerous-practice quality: approximately **0.75×**;
- sentry challenge centre: approximately **30 Skill**;
- challenge width: approximately **6 Skill**;
- sentry exact useful familiarity cap: approximately **12 units**;
- desired visible exact-vs-general learning-speed difference: roughly **4–8× faster** for exact familiarity;
- broad Combat Mastery reward from sentry repetition should remain small relative to exact sentry Mastery.

These numbers must be tuned after actual playtesting of pacing, survival pressure and loop economics.

### Challenge relevance

Broad Skill learning must fall as the protagonist outgrows an encounter.

A first sentry cannot remain the optimal path to expert Swordsmanship merely because it is safe and repeatable.

Skill-learning value should approach zero when the encounter is trivial relative to current competence.

### Anti-death-farming requirement

Dying itself never grants special learning.

Progress must reflect meaningful exposure/practice, not death count.

A deliberately fast failed attempt should not outperform surviving longer and reaching new parts of the encounter.

## 7. Action semantics

Action category, exertion and persistence/progress semantics are **orthogonal metadata**.

One dimension must not be inferred automatically from another.

### Canonical action-category vocabulary

Recommended future-facing categories:

- Explore
- Search
- Gather
- Hunt
- Combat
- Craft
- Study
- Train
- Social
- Stealth
- Travel
- Rest
- Consume
- Treat
- Utility

`Train` exists so deliberate physical practice does not need to masquerade as Study or real Combat.

`Treat` exists for healing/first-aid actions that are mechanically meaningful under Survival.

`Utility` remains a legitimate fallback, but should not become a dumping ground for actions whose semantics have not been designed.

### Exertion vocabulary

Use:

- None
- Light
- Moderate
- Heavy
- Extreme

Exertion describes metabolic/physical demand, not danger or narrative importance.

### Persistence/progress semantics

These are combinable rather than mutually exclusive:

- **loop-local physical outcome** — physical state resets with the loop;
- **persistent progress** — partial accumulated understanding survives;
- **persistent completion** — an achieved knowledge/capability milestone remains complete;
- **repeatable physical execution with persistent Mastery** — the physical action must be performed again, while execution familiarity survives.

An action may carry several of these semantics simultaneously.

## 8. Survival contract

Survival introduces three distinct resources:

- **Health**;
- **Hydration**;
- **Satiety**.

All three are loop-local physical state.

### Visibility and introduction

Survival information should become visible when it becomes relevant to player decisions rather than appearing as permanent dead HUD chrome from the first peaceful moments.

- Health becomes relevant when meaningful bodily danger is introduced.
- Hydration becomes relevant when expeditions/routes are long enough for water planning to matter.
- Satiety becomes relevant once the player routinely survives/operates long enough for food planning to matter.

Do not introduce these purely by loop-number gates.

### Time-based drain

Hydration and Satiety drain according to **actual lived action time**.

Exertion multiplies that drain.

Mastery does not directly reduce hunger or thirst. Instead, mastered actions become faster, so less lived time passes and survival cost naturally falls.

This preserves the central Loopbound principle that mastery reclaims time.

### Provisional drain seeds

The following remain tuning values:

- Hydration base drain: approximately **3 points/hour**;
- Satiety base drain: approximately **2 points/hour**;
- exertion multipliers should rise from resting/light activity toward Heavy/Extreme activity.

These values must be tuned in play.

### Zero Hydration / Satiety

Neither meter should cause instant death on reaching zero.

At zero:

- Hydration begins stronger ongoing Health loss;
- Satiety begins slower ongoing Health loss;
- strenuous activity may have appropriate penalties before or at zero;
- recovery must remain possible if the player still has access to supplies/time.

### Health and recovery

Health represents injury and physical danger, not a generic second countdown.

There should be no free passive full recovery that trivializes wounds.

Rest may restore a limited amount of Health where appropriate, but costs lived time and continues survival drain at resting exertion.

Treatment, supplies, Herbalism, First Aid, potions and later magic are preferred recovery tools.

### No persistent body-stat treadmill

Ordinary progression should not permanently increase maximum Health, maximum Hydration or maximum Satiety, nor permanently erase normal metabolic drain through grind.

Persistent survival progression comes from:

- knowledge;
- supply discovery;
- Skills;
- Methods;
- treatment capability;
- route planning;
- equipment planning;
- Mastery and therefore reduced action time.

### Fixed loop

The baseline loop remains exactly **48 in-loop hours / 172,800 seconds**.

Survival, Skill, Mastery and ordinary progression must not extend that clock.

Only approved discrete story/world interventions may alter the catastrophe deadline by physically changing its cause.

## 9. Final implementation clarifications

### 9.1 Exact 36-hour terminal-coupling boundary

The accepted Gameplay boundary is based on **completion of the qualifying prevention transition**, not action start time.

- The transition succeeds only when it completes at elapsed loop time **`< 36h`**.
- Starting before 36h and completing at or after 36h does not prevent terminal coupling.
- At exactly 36h, if prevention has not already completed, terminal coupling resolves; a completion timestamped on that same boundary is too late. This removes `<` versus `<=` and same-tick ordering ambiguity.
- Intermediate preparation/progress does not create a partial extension. It matters only if an authored intermediate step is explicitly the qualifying prevention transition.
- Once prevention has completed in time, coupling cannot subsequently fire in that loop.

Keep engine truth, player knowledge and physical state separate: the engine enforces the boundary regardless of whether the protagonist knows its precision; the UI reveals precision only when earned; and reset recreates the uncorrected physical state.

### 9.2 Minimum Skill → execution/performance contract

Skill must have a real transferable performance meaning; it is not only a learning bar or content key.

- **Method** selects the authored solution profile: prerequisites, base time/cost, risk and possible outcomes.
- **Skill** is the primary transferable competence layer and improves meaningful performance on unfamiliar as well as familiar problems. Depending on the action family, that may be capability/eligibility, success reliability, quality, risk control and/or an appropriate share of execution efficiency.
- **Exact Mastery** is bounded familiarity with the exact task/route/encounter and improves familiar execution only within its finite authored endpoint. Skill never raises that endpoint.
- **Broad group Mastery** keeps its shipped role as modest execution-familiarity transfer. It must not acquire teacher ceilings/curricula or another full transferable performance curve that duplicates Skill.
- These systems may all apply to one action without feeding each other's progression. A high-Skill character with zero exact Mastery must still outperform a novice on a new relevant problem; a low-Skill character may fully understand one exact problem yet still lack broad technique.

No rule requires Skill, exact Mastery and broad Mastery to multiply the same duration value. Preserve distinct semantics first; exact formulas and balance constants remain tuning.

### 9.3 Corrected catastrophe deadline semantics

The successful Act 1 prevention changes the current-loop catastrophe deadline from the uncorrected **48h** state to an absolute **120h from loop start** corrected state. It is deadline replacement, not `+72h`; repeated application cannot stack. Save/restore must preserve the current-loop state, while loop reset restores the uncorrected 48h physical state. The implementation should expose this through generic validated content/state semantics rather than story-ID conditionals in the engine.

## 10. Existing-save semantic policy

When general Skills are introduced, existing save data should preserve what it already means rather than being reinterpreted into convenient new levels.

### Task Mastery

Retain as exact task/route/encounter Mastery, including the shipped local travel-familiarity layer where applicable.

Do not convert into general Skill competence.

### Broad group Mastery

Retain as broad execution familiarity.

Do not convert into Skill competence.

### Magical Aptitude

Retain as the existing magical Aptitude system.

Do not convert into mundane general Skills.

### Exploration

Retain as Discovery/Knowledge.

Existing exploration may make a Skill, teacher, route or curriculum immediately discoverable where logically appropriate, but does not grant Skill competence merely because the player explored the area before Skills existed.

### Existing flags and progress

Existing factual accomplishments may satisfy future discovery, Method or demonstration requirements when they genuinely prove the same fact.

Example: an existing historical sentry victory may count as proof that the protagonist has defeated that sentry if a later curriculum asks that factual question.

It should not imply an arbitrary starting Swordsmanship level.

### Canonical migration principle

> **Existing players retain every accomplishment they actually earned, but receive no inferred general-Skill levels from unrelated historical counters.**

## 11. Implementation acceptance criteria

Before implementation is accepted, tests and playtesting should demonstrate at least the following:

- the protagonist can become highly familiar with the sentry while remaining a low-Skill swordsman;
- exact sentry Mastery reaches a hard useful endpoint;
- Skill does not increase that endpoint;
- capped Skill practice does not bank hidden XP;
- instruction reopens future learning rather than retroactively converting past capped repetitions;
- the sentry becomes a poor Skill-training source as Swordsmanship outgrows him;
- broad Combat Mastery does not overshadow or duplicate Swordsmanship;
- Survival drain follows actual lived action time;
- reducing action time through Mastery reduces survival consumption naturally;
- Survival state resets correctly with the loop;
- the 48-hour loop remains fixed under ordinary progression;
- old saves preserve factual accomplishments without receiving invented Skill levels.

Passing unit tests alone is not enough. Agent 20 acceptance must also taste the actual pacing across several loops.

## 12. Tuning status

The following are **canonical design rules** and should not be casually altered during implementation:

- Skill and Mastery are distinct systems;
- broad Mastery remains execution familiarity;
- exact Mastery has a finite effective cap;
- Skill does not raise the exact-Mastery cap;
- capped Skill practice does not bank XP;
- teachers primarily change future learning potential;
- death itself is not a learning reward;
- trivial encounters lose broad Skill-learning value;
- action category, exertion and persistence semantics are orthogonal;
- Health/Hydration/Satiety are loop-local;
- Mastery reduces survival cost indirectly through reclaimed time;
- ordinary progression does not extend the 48-hour loop;
- existing Mastery/Aptitude are not converted into general Skill levels.

The following are **provisional tuning** and are expected to change after playtesting:

- exact sentry familiarity cap value;
- Swordsmanship base learning rate;
- self-taught and teacher-raised ceiling values;
- challenge-relevance curve constants;
- exact-vs-general learning-speed ratio;
- broad Combat Mastery gain rate;
- Hydration and Satiety base drain;
- exertion multipliers;
- starvation/dehydration damage rates;
- rest/healing numbers;
- exact sentry attempt count and time-to-graduation targets.

The design should be implemented so these values can be tuned without changing the semantic contract.

## 13. Remaining cross-discipline ownership

### Agent 10 — Story & Worldbuilding

Story owns:

- who teaches which early curriculum;
- why those teachers are credible;
- the actual sentry tells/patterns and what can be learned about him;
- narrative wording for lessons, corrections and techniques;
- what the protagonist knows after instruction.

Gameplay should not invent those facts in engine code.

### Agent 30 — UX / UI / Visual Design

UX owns presentation of:

- approaching a Skill plateau;
- plateau reached;
- instruction discovered;
- learning potential reopened;
- qualitative sentry familiarity before its denominator can safely be known;
- the completed **Fully understood** state;
- broad Mastery without making it look like a duplicate Skill system.

### Agent 00 — Planner / Game Director

Agent 00 owns:

- reconciling this addendum into the canonical cross-discipline `plan.md`;
- implementation sequencing;
- deciding whether Knowledge is elevated explicitly in the top-level project vocabulary or remains represented through existing journal/progress systems without another dashboard.

This addendum should remain as the detailed Gameplay decision record even after `plan.md` is reconciled, unless Agent 00 deliberately supersedes it with an equally explicit canonical document.
