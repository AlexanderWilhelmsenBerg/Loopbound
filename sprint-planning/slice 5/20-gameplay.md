# Slice 5 — Applied Skill learning + self-taught plateau gameplay readiness

**Owner:** Agent 20 — Gameplay Mechanics & Balance  
**Scope:** Slice-5 planning only; no source implementation  
**Planning PR:** #41 (`planning/slice-5-readiness`)

## Verdict

Slice 5 can use the existing Skill foundation without creating a second progression rules engine.

The smallest coherent gameplay model is:

- `swordsmanship` competence is a persistent, fractional, broad transferable technique value;
- relevant authored Methods credit competence continuously from **lived execution time**, not from completion-count XP;
- learning diminishes as competence approaches the current persistent learning ceiling;
- a small explicit snap distance produces a literal plateau rather than an asymptotic loophole;
- no excess practice is banked at the ceiling;
- fixed problems additionally scale broad learning by a continuous **challenge relevance** factor based only on retained protagonist capability already known to the simulation;
- exact Mastery and broad group Mastery keep their existing meanings and progression rules;
- Swordsmanship adds a modest independent execution-time speed contribution, multiplicatively combined with existing Mastery under a new combined progression cap;
- Methods explicitly author whether Swordsmanship is relevant for performance and/or learning. No relationship is inferred from IDs, category names, animations or weapon-looking text.

The result intentionally allows both required divergences:

> I am still learning this exact problem, but it is no longer teaching me broader technique.

and:

> I already know this exact problem completely, but meaningful sword practice can still improve broader technique.

**GAMEPLAY READY**, subject to the explicit Slice-4 implementation recheck in the final dependency section.

---

# 1. Exact reviewed repository state

Final gameplay planning was prepared against:

- current `main`: `542df1b2d5560131a210564fbf4a4fb13ee3d09c`;
- PR #41 HEAD immediately before this handoff commit: `e3d03ac73a64641bf8569e82139ed40474c79f94`;
- latest reviewed Slice-4 implementation branch HEAD: `e8f3ea927d5daff50ea6ce14936f44e629cc0822`;
- Slice-4 implementation PR: #42, `feature/slice-4-general-skill-foundation` -> `main`;
- accepted Slice-4 planning under `sprint-planning/slice 4/`;
- landed Slice-5 UX handoff `sprint-planning/slice 5/30-ux.md`;
- `AGENTS.md`, `plan.md`, `CI_CHECKS.md`, `CONTENT_AUTHORING.md`;
- `docs/gameplay/skill.md`, `docs/gameplay/combined_Task.md`, `docs/gameplay/gameplay-tables.md`;
- current exact/broad Mastery code and balance;
- current sentry action/Methods and failure-practice path;
- current offline progression behavior;
- the Slice-4 Skill code present on PR #42 at the reviewed HEAD.

Important Slice-4 implementation facts at that reviewed HEAD:

- Skill competence uses the authoritative persistent key helper `skill:<skillId>:competence`;
- missing/malformed/non-finite/negative competence reads as zero and malformed Skill-owned keys are repaired away;
- `skillAtLeast` is implemented as a read-only condition;
- Skill definitions and references are being added to repository/runtime validation;
- Slice 4 still has no Skill earning, performance, ceiling or player-facing progression behavior;
- PR #42 was still in progress when this handoff was finalized, so its final accepted HEAD must be rechecked by Agent 00 before Slice-5 integration and by Agent 40 before implementation.

Existing Mastery remains authoritative:

- exact task Mastery: `maxSpeed = 4`, `softCapReps = 8`, `hardCapReps = 12`;
- broad Combat Mastery: `maxSpeed = 2`, `softCapReps = 45`, `repGain = 0.12`;
- existing Mastery total speed cap: `6`;
- exact/group Mastery already accrue proportionally during execution rather than only at completion;
- the dangerous sword sentry Method is committed, can grant practice before fatal failure, and is excluded from offline continuation.

No Slice-5 rule below changes those Mastery caps or converts Mastery into Skill.

---

# 2. Production Skill proved by this slice

The one production Skill proved in Slice 5 is:

```text
swordsmanship
```

Do not add a second mundane Skill merely for comparison.

## Competence meaning

Let `S` be current Swordsmanship competence.

`S` means:

> retained broad sword technique that can transfer to a newly encountered relevant sword problem before the protagonist has exact familiarity with that problem.

It is **not**:

- number of sword fights won;
- exact sentry familiarity;
- Combat group familiarity;
- knowledge of a Method;
- possession of a sword;
- magical swordplay Aptitude;
- a hidden XP total awaiting level conversion.

Competence is continuous/fractional and persistent across loops.

For balance interpretation, `0..100` is the intended general competence scale. Slice 5 does not clamp imported historical competence downward merely because it is above the current learning ceiling. Performance calculations use:

```text
S_eff = clamp(S, 0, 100)
```

This preserves safe old/imported state while keeping formulas bounded.

---

# 3. Authoritative Act-1 Swordsmanship practice sources

Relevance is determined from authored semantics, Method profile, story context and actual problem structure. It is never inferred from the `Combat` category, action/Method ID, icon, animation or the mere presence of a sword item.

| Action / Method | Grants Swordsmanship? | When gain occurs | Partial / cancelled | Failure | Offline | Completion required? | Learning profile |
|---|---|---|---|---|---|---|---|
| `act_train_swordplay` / `m_drill` | **Yes** | Continuously for qualifying lived execution time | **Yes.** Completed elapsed time teaches. Voluntary cancellation keeps already-earned competence. | No authored failure path | **Yes**, only for elapsed time the existing safe offline continuation genuinely simulates | **No** | Deliberate adaptive practice; `practiceQuality = 1.00`; challenge relevance `Q = 1` until the current self-taught ceiling stops learning |
| `act_fight_bandit_sentry` / `method_sword` | **Yes** | Continuously while the protagonist is actually engaged in the authored sword practice/fight | Ordinary cancellation is unavailable because the Method is committed | **Yes.** Lived swordplay before the authored fatal failure teaches | **No.** Preserve the existing dangerous-practice offline exclusion | **No** | Fixed-problem practice; `practiceQuality = 0.75`; uses the sentry challenge-relevance profile below |
| `act_fight_bandit_sentry` / `method_evocation` | **No** | — | — | — | — | — | Magical evocation solution, not sword technique |
| `act_fight_bandit_sentry` / `method_slip_past` | **No** | — | — | — | — | — | Stealth/evasion solution, not sword technique |
| wizard confrontation / force-disruption Method | **No** | — | — | — | — | — | Current authored semantics are magical/evocation even though the action can be Combat-category |
| sword retrieval / scavenging / acquiring the sword | **No** | — | — | — | — | — | Possession and discovery are not practice |
| all other shipped Act-1 Methods at the reviewed state | **No** | — | — | — | — | — | No authored Swordsmanship practice relationship |

This table is exhaustive for the reviewed shipped Act-1 content. If content changes before Slice-5 implementation, Agent 20/00 must re-evaluate new Methods explicitly rather than falling back to category inference.

## Why learning is time-based

The engine already treats exact and broad Mastery as lived execution familiarity. Swordsmanship should not bolt on a second “one completion = XP” economy.

Time-based learning also prevents a death-count exploit: repeatedly engineering fast failures does not grant a special failure bonus. Only actual qualifying lived practice time matters.

There is **no completion bonus** for Skill competence in Slice 5.

---

# 4. Competence gain rule

## Inputs

For one qualifying execution segment:

- `S` = current competence;
- `C` = current resolved learning ceiling;
- `R` = base learning rate in competence points per effective in-loop hour;
- `Q` = challenge relevance in `[0, 1]`;
- `I` = authored practice-quality multiplier;
- `H` = qualifying lived in-loop execution hours for this segment.

Balance seeds:

```text
R = 3.5 competence / effective in-loop hour
I_drill = 1.00
I_sentry_sword = 0.75
```

## Authoritative formula

For `S < C`, `Q > 0`, `I > 0`, and `H > 0`:

```text
candidate = C - (C - S) * exp(-(R * Q * I * H) / C)
clamped   = min(C, max(S, candidate))

if C - clamped <= plateauSnap:
    S_new = C
else:
    S_new = clamped

gain = S_new - S
```

Otherwise:

```text
S_new = S
gain = 0
```

with:

```text
plateauSnap = 0.05 competence
```

### Properties

This one rule provides all required behavior:

- early practice is useful;
- competence gain is fractional;
- the same effective practice gives less gain as `S` approaches `C`;
- the explicit `plateauSnap` produces a literal finite plateau;
- once at/above the ceiling, gain is exactly zero;
- no hidden XP or practice-time bank is created;
- different challenge relevance changes only how productive lived time is, not whether exact Mastery can progress.

The engine may evaluate the formula using the existing bounded execution steps (currently no more than 30 in-loop seconds for live action progression). It must re-read current competence/ceiling between credited segments so crossing the plateau is exact.

For the safe adaptive drill, offline continuation may use the same closed-form equation over the actual simulated elapsed qualifying time because `Q = 1` and no dangerous outcome interrupts it. It still clamps/snaps at the current ceiling and stores no overflow.

---

# 5. Current self-taught ceiling

## Balance-authored baseline

The balance configuration must define per-Skill learning tuning keyed by a valid Skill ID. Initial Swordsmanship values:

```text
skillId = swordsmanship
selfTaughtCeiling = 25
baseLearningRatePerHour = 3.5
plateauSnap = 0.05
```

These are balance values, not narrative content.

## Persistent current ceiling

Slice 6 needs a clean way to raise learning potential through instruction without retroactively releasing banked grind. Therefore Slice 5 establishes a persistent current-ceiling value.

Use the same Skill-owned persistent numeric progression shelf established by Slice 4. Keep the key behind an engine helper and aligned with the implemented namespace. The expected shape is:

```text
skill:<skillId>:ceiling
```

Resolved ceiling:

```text
baseline = authored selfTaughtCeiling
persisted = stored Skill ceiling value, if valid

C = persisted if finite and baseline <= persisted <= 100
    otherwise baseline
```

Rules:

- missing ceiling -> baseline;
- non-number / `NaN` / infinite -> baseline;
- negative or below-baseline value -> baseline;
- above `100` -> baseline as malformed for this scale;
- a valid future raised value survives loop reset and serialization;
- competence is **not** reduced if `S > C`; the character simply gains zero competence until a future ceiling exceeds current competence;
- Slice 5 ships no teacher/content mutation route for raising `C`.

The balance model may vary by Skill. Do not hard-code the number `25` into generic engine logic.

## Why the ceiling is both authored and persistent

The authored baseline defines what an untouched/fresh character can self-teach. Persistent current state gives later instruction somewhere legitimate to raise learning potential without rewriting the Skill definition or deriving progress from historical Mastery.

---

# 6. Diminishing learning and literal plateau

The exponential approach is a **learning-rate curve**, not the plateau by itself. The plateau exists because the engine snaps to `C` whenever the remaining distance is `<= 0.05`.

Therefore there is no “technically still gaining forever” loophole.

Gameplay-facing semantic bands for Agent 30 are derived in engine/model logic, not React:

```text
remainingFraction = max(0, C - S) / C

S >= C                         -> plateaued
remainingFraction <= 0.10      -> near self-taught limit
remainingFraction <= 0.35      -> learning more slowly
otherwise                      -> learning through practice
```

These thresholds are presentation classifications, not additional gain multipliers.

If challenge relevance is zero while `S < C`, the Skill is **not** plateaued; the current problem is simply no longer productive broad practice. UI/result reason must preserve that distinction.

If both `S >= C` and `Q = 0`, primary zero-gain reason is **self-taught limit reached**. The global learning ceiling is the stronger truth; challenge irrelevance is secondary and need not be simultaneously shown.

---

# 7. No-overflow semantics

At the current ceiling:

```text
S >= C -> gain = 0
```

There is no:

- hidden XP;
- excess-learning counter;
- stored practice-hours pool;
- pending overflow;
- delayed competence award;
- retrospective conversion when a teacher later raises the ceiling.

If one credited segment mathematically crosses the snap boundary, set competence exactly to `C` and discard all requested learning beyond it.

Example:

```text
S before = 24.97
C = 25
candidate would be 24.981...
remaining <= 0.05
=> S_new = 25 exactly
=> gain = 0.03
=> all further qualifying practice at C gives 0
```

If Slice 6 later raises `C`, competence remains `25` until **new future practice** occurs. Old grind does not spring loose from a hidden bank.

---

# 8. Challenge relevance

Challenge relevance answers one question only:

> How much broad Swordsmanship can this particular fixed problem still teach this protagonist?

It does not decide whether the action is physically repeatable, whether exact Mastery can progress, whether the player survives, or whether a Method is known.

## Adaptive versus fixed practice

Two challenge-profile types are sufficient for Slice 5:

1. **Adaptive practice** — `m_drill`: `Q = 1` while `S < C`. The deliberate drill is assumed to adapt within the self-teaching space. The ceiling itself ends productive learning.
2. **Fixed problem** — sentry sword Method: calculate `Q` from retained capability versus authored challenge thresholds.

Do not create a generalized encounter-level/combat-level system in this slice.

## Sentry fixed-problem capability score

For `act_fight_bandit_sentry` with `method_sword`:

```text
E = clamp(exactTaskReps / exactHardCapReps, 0, 1)
G = clamp((combatGroupSpeed - 1) / (combatGroupMaxSpeed - 1), 0, 1)

P = S_eff
    + 6 * E
    + 4 * G
```

where current exact and group values come from the **existing Mastery implementation** for this action and Combat group. Do not create parallel sentry familiarity state.

Sentry challenge relevance:

```text
fullRelevanceAtOrBelow = 8
zeroRelevanceAtOrAbove = 24

if P <= 8:
    Q = 1
else if P >= 24:
    Q = 0
else:
    Q = (24 - P) / (24 - 8)
```

This is continuous, monotonic and has a literal zero region.

### Inputs deliberately included

- **Swordsmanship competence:** yes; becoming broadly better makes the same fixed opponent teach less.
- **Exact sentry Mastery:** yes; learning the exact opponent/problem contributes to trivialization.
- **Broad Combat Mastery:** yes, modestly; general execution familiarity contributes without replacing Skill.

### Inputs deliberately excluded

- current equipped/unequipped sword stats;
- current temporary resources;
- intentionally choosing slower execution;
- number of previous deaths;
- current loop number;
- hidden Method availability;
- undiscovered encounter phases/info;
- future teacher state;
- animation/action IDs.

This makes the metric resistant to deliberate self-sabotage.

## Anti-farming guarantees

### Suicide training

There is no death/failure bonus. Skill learning is based on lived qualifying time, so arranging more deaths per hour does not multiply awards.

### Deliberately inefficient execution

Challenge is computed from retained capability, not from the deliberately reduced current outcome. Unequipping capability or choosing a slower execution setup cannot raise `Q`.

### Method switching

Only Methods with an explicit Swordsmanship practice relationship grant Swordsmanship. Switching to `method_evocation` or `method_slip_past` grants zero Swordsmanship.

If a future action has multiple Swordsmanship Methods against the **same fixed underlying problem**, those Methods share the same authored challenge profile unless Gameplay explicitly documents that they present genuinely different sword-learning challenges. Merely toggling Methods cannot reset relevance.

### Broad Mastery manipulation

Combat Mastery can only make the sentry less educational under this rule. It can never create a higher Swordsmanship learning yield.

---

# 9. Concrete sentry acceptance

`act_fight_bandit_sentry` remains physically repeatable under existing rules. Slice 5 changes neither reset behavior nor Method discovery.

Required states:

## A. Low Skill + low exact familiarity

Example:

```text
S = 0
E = 0
G = 0
P = 0
Q = 1
```

The sword Method is useful early Swordsmanship practice. Exact sentry Mastery and broad Combat Mastery may also progress under their unchanged rules.

## B. Growing capability reduces broad learning

As any of `S`, `E`, or `G` rises, `P` rises and `Q` eventually falls below `1`. The same lived sentry time then grants less Swordsmanship than it did earlier.

## C. Broad Swordsmanship stops while exact sentry familiarity still grows

A legal state must exist where:

```text
P >= 24
Q = 0
exactTaskReps < 12
S < C
```

Further sentry swordplay grants:

- Swordsmanship: `0`;
- exact sentry Mastery: still progresses under existing rules until exact cap;
- Combat group Mastery: still progresses under existing rules where applicable.

This proves:

> I am still learning this exact problem, but it is no longer teaching me broader technique.

## D. Swordsmanship plateau while exact familiarity is unfinished

At:

```text
S = 25
exactTaskReps < 12
```

Swordsmanship gain is zero from every self-taught source because the current ceiling is reached, while exact sentry familiarity may continue to its existing cap.

## E. Exact sentry familiarity complete while Swordsmanship can still learn

Exact cap alone contributes only `6` capability points. Therefore exact completion does not automatically force `Q = 0` at low enough Skill/group familiarity.

A state can exist with:

```text
exactTaskReps = 12
S < 25
P < 24
Q > 0
```

Exact Mastery grants no further exact reps, but lived sentry swordplay can still produce broad Swordsmanship competence until challenge relevance or the Skill ceiling stops it.

This proves the reverse divergence.

## F. No knowledge leak

Repeating/failing the sentry sword Method must not automatically grant:

- evocation Method knowledge;
- slip-past Method knowledge;
- hidden attack phases;
- a teacher identity/location;
- challenge-score numbers as lore;
- a raised learning ceiling.

---

# 10. Transferable performance contract

The first Swordsmanship performance effect is **execution time** on Methods explicitly authored as Swordsmanship-relevant.

A relevant Skill must help a new relevant problem even when its exact Mastery is zero.

## Skill speed

```text
S_perf = clamp(S, 0, 100)
rawSkillSpeed = 1 + 0.01 * S_perf
skillSpeed = min(rawSkillSpeed, 1.75)
```

Examples:

```text
S = 0   -> 1.00x
S = 10  -> 1.10x
S = 25  -> 1.25x
S >= 75 -> 1.75x cap
```

The Slice-5 self-taught plateau therefore provides a meaningful but modest `1.25x` transferable speed contribution.

## Stacking with Mastery

Preserve the existing Mastery calculation unchanged:

```text
masterySpeed = min(existingMasteryTotalMaxSpeed,
                   exactMasterySpeed * broadGroupMasterySpeed)
```

Current existing Mastery cap remains:

```text
existingMasteryTotalMaxSpeed = 6
```

For a Method whose selected performance profile includes Swordsmanship time contribution:

```text
combinedProgressionSpeed = min(8.0, masterySpeed * skillSpeed)
```

The Method first selects its normal authored base execution profile. Apply `combinedProgressionSpeed` to that execution-time basis in the same place existing Mastery currently affects action duration; preserve independent existing search/exploration modifiers around that calculation rather than folding them into Skill.

### Why multiplicative

- exact Mastery remains powerful exact-problem familiarity;
- broad group Mastery remains useful modest execution familiarity;
- Skill transfers independently to an unfamiliar relevant problem;
- a 25-point self-taught Skill does not dominate existing exact Mastery;
- the `8x` combined cap prevents indefinite multiplicative stacking while leaving current Mastery caps unchanged.

Skill **never raises** exact or group Mastery caps.

## Zero-exact transfer acceptance

Use a test fixture or already-shipped genuinely relevant different sword problem if one exists at implementation time. Production does not need a second mundane Skill or invented encounter merely for this test.

Holding Method, broad Mastery and all other modifiers constant:

```text
exact Mastery for new problem = 0
Swordsmanship 0  -> baseline relevant execution time
Swordsmanship 10 -> strictly shorter relevant execution time
```

No exact Mastery may be fabricated by the transfer test.

---

# 11. Broad Combat Mastery coexistence

Broad Combat Mastery remains:

> modest broad execution familiarity.

Swordsmanship is formal transferable sword technique.

They coexist after Slice 5 as separate retained layers.

Slice 5 does **not**:

- rename Combat Mastery to Swordsmanship;
- migrate Combat reps into competence;
- stop existing Combat Mastery gain;
- award Swordsmanship because an action merely belongs to `Combat`;
- use Skill plateau to stop Combat Mastery;
- use Combat Mastery completion as a Skill ceiling.

A qualifying sword action may therefore independently advance, in the same lived interval:

1. exact task Mastery;
2. broad Combat Mastery;
3. Swordsmanship competence.

Each has its own rule and may independently be at zero gain.

---

# 12. Method contract

`ActionMethod` remains the particular solution profile.

Slice 5 extends existing Method/content primitives rather than creating a parallel Skill-action table.

The conceptual authored relationship should support:

```text
skillRelationship:
  skillId: swordsmanship
  performance: time | none
  practice?:
    quality: positive finite number
    challengeProfileId: authored profile id
```

The exact TypeScript field shape/name is implementation-owned, but semantics are fixed.

## Semantics

- absent Skill relationship -> Method is not Swordsmanship-relevant;
- `performance: time` -> current Swordsmanship contributes to execution time;
- `performance: none` -> no performance contribution from that Skill;
- absent `practice` -> Method may benefit from existing Skill but does not teach it;
- present `practice` -> lived qualifying execution may teach according to the referenced challenge profile;
- Method choice can therefore change which Skill is relevant, learning relevance and performance profile;
- Method itself does **not** gain XP or act as a third generic progression multiplier.

For the shipped sentry:

- `method_sword`: Swordsmanship performance + Swordsmanship practice, fixed sentry challenge profile;
- `method_evocation`: no Swordsmanship relationship;
- `method_slip_past`: no Swordsmanship relationship.

For `m_drill`:

- Swordsmanship practice with adaptive challenge profile;
- it need not become a meaningful “faster task” showcase; its purpose is deliberate learning practice.

No new Method-discovery system is authorized.

---

# 13. Swordsmanship becoming legitimately known

Gameplay coordinates with Agent 30's landed UX contract: Swordsmanship must not become player-facing merely because a definition exists.

Because competence is credited continuously, a one-second start/cancel should also not be enough to transform the player-facing progression navigation.

## Mechanical recognition event

Swordsmanship becomes eligible for player-facing presentation on:

> the first **resolved qualifying Swordsmanship practice episode** whose cumulative credited competence gain during that episode is greater than zero.

A resolved qualifying episode is:

- successful completion of `m_drill`; or
- a truthful authored terminal outcome of qualifying practice, including the sentry sword Method's fatal failure after positive lived practice.

A voluntary cancellation is **not** a recognition event, although competence already earned from the elapsed qualifying time remains persistent and valid.

This reconciles continuous learning with Agent 30's requirement that the UI reveal occurs on a completed/resolved positive practice outcome rather than mere content existence or action start.

## Persistent known marker

The repository's top-level `state.flags` is reset by loop reset and therefore is **not valid** for this permanent recognition fact.

Use the Slice-4 persistent Skill namespace on `persistent.progress`, behind an engine helper. Expected conceptual key:

```text
skill:<skillId>:known = 1
```

Semantics:

- missing / malformed / value other than the accepted known representation -> false;
- set once on the recognition event above;
- survives loop reset and serialization;
- never grants competence, Method knowledge, challenge data or ceiling increase;
- historical Mastery, Combat reps, old sentry victories or content existence do not set it;
- do not retroactively award competence to old saves;
- an imported/synthetic old save with positive competence but no known marker remains undisclosed until a new resolved qualifying positive-practice episode occurs.

If Agent 10 establishes a stricter narrative recognition requirement before Agent-00 integration, Agent 00 must reconcile it explicitly. Agent 40 must not invent dialogue or a teacher requirement.

---

# 14. Persistent state and old saves

Slice 5 persistent state consists of three independent facts for Swordsmanship:

```text
skill:swordsmanship:competence   # established by Slice 4
skill:swordsmanship:ceiling      # new Slice-5 current learning ceiling
skill:swordsmanship:known        # new Slice-5 presentation eligibility marker
```

Keep all exact key strings behind helpers; the semantic namespace shown above is authoritative direction because Slice 4 has now established `skill:<id>:competence`.

## Defaults / repair

### Competence

Use final accepted Slice-4 behavior. At reviewed PR #42 HEAD, missing/malformed/non-finite/negative competence resolves to zero and malformed Skill-owned competence keys are repaired away.

### Ceiling

Missing or malformed resolves to the authored self-taught baseline. Do not eagerly serialize the baseline if sparse state is cleaner; resolved behavior must be identical.

### Known marker

Missing/malformed resolves false.

## Reset

Loop reset preserves competence, resolved/current ceiling state and the known marker.

It resets no Skill progression value introduced here.

## Serialization

Round-trip must preserve fractional competence and any valid persisted raised ceiling exactly enough that the same formulas/state resolve after load. The known marker must survive save/load.

## No historical conversion

Never derive any of these from:

- exact Mastery;
- broad Combat Mastery;
- magical Aptitude;
- loop number;
- story flags/history;
- sword ownership;
- previous sentry completions.

No retroactive competence award is authorized.

---

# 15. Authoring and validation contract

Slice 5 needs authored metadata because Skill relationships cannot safely be inferred.

Prefer extending `ActionMethod` plus balance/challenge-profile content.

## Required authoring primitives

At minimum the data model must be able to express:

1. Method -> relevant Skill ID;
2. whether that Skill contributes to Method execution time;
3. whether execution is a practice source;
4. practice quality multiplier;
5. challenge profile ID/type;
6. per-Skill baseline learning balance;
7. fixed challenge-profile thresholds/weights where used.

No second engine/rules evaluator is needed. The execution engine reads the authored relationship and calls the Skill-learning helper alongside current Mastery progression.

## Repository validation

`npm run validate:content` must reject at least:

- unknown Skill IDs in Method relationships;
- duplicate/invalid Skill IDs under the existing Skill validation contract;
- malformed performance contribution enum/value;
- practice relationship with missing/unknown challenge profile;
- non-finite or `<= 0` practice quality;
- invalid per-Skill learning balance (`selfTaughtCeiling <= 0`, non-finite rate, invalid snap);
- baseline ceiling above the supported `100` competence scale;
- fixed profile with non-finite thresholds;
- `zeroRelevanceAtOrAbove <= fullRelevanceAtOrBelow`;
- negative/non-finite exact/group weights.

## Runtime/editable validation

`validateEditableContent` / runtime override validation must enforce the equivalent semantic constraints, including cross-reference existence, so editable/imported content cannot bypass repository validation.

## Runtime defensive behavior

Even after validation, engine calculation must fail closed:

- unknown Skill relationship -> no Skill effect/gain;
- malformed quality/relevance -> zero gain;
- malformed persisted competence -> Slice-4 safe read;
- malformed ceiling -> baseline;
- relevance clamped to `[0,1]`;
- performance Skill value clamped to `0..100`.

Do not infer a fallback relationship from category or ID if authored metadata is missing.

## Documentation synchronization

Implementation must update:

- `CONTENT_AUTHORING.md` for the new Method/Skill relationship and challenge profiles;
- `docs/gameplay/skill.md` so its prototype/asymptotic material no longer contradicts the accepted Slice-5 finite plateau model;
- any gameplay table that presents canonical Skill/Mastery/Method relationships.

---

# 16. Balance seeds

These values are **provisional playtest seeds** but are implementation-authoritative for Slice 5. Agent 40 must not choose alternatives during implementation.

| Parameter | Seed | Status / intent |
|---|---:|---|
| Swordsmanship self-taught ceiling | `25` | Provisional playtest seed |
| Competence design scale | `0..100` | Contract for normalization/validation |
| Base learning rate `R` | `3.5` competence / effective in-loop hour | Provisional playtest seed |
| Plateau snap | `0.05` competence | Contract; creates literal plateau |
| Drill practice quality | `1.00` | Seed |
| Sentry sword practice quality | `0.75` | Seed |
| Sentry full-relevance threshold | `P <= 8` | Seed |
| Sentry zero-relevance threshold | `P >= 24` | Seed |
| Exact-Mastery capability weight | `6` | Seed |
| Combat-group capability weight | `4` | Seed |
| Skill performance gain | `+0.01x speed` per competence | Seed |
| Skill speed cap | `1.75x` | Contract seed |
| Skill speed at self-taught plateau | `1.25x` | Derived |
| Combined Mastery × Skill speed cap | `8.0x` | Seed |
| Existing exact Mastery cap | unchanged (`4x` task max under existing curve) | Preserve |
| Existing broad Combat max | unchanged (`2x`) | Preserve |
| Existing Mastery total cap | unchanged (`6x`) | Preserve |

The first balancing pass after implementation should focus on **time-to-first-visible-learning**, time to meaningful slowdown, and how many practical sentry repetitions remain educational—not on making every value round.

---

# 17. Required tests

Agent 40 must implement deterministic engine/content tests for the following, and Agent 50 should treat them as acceptance rather than suggestions.

## Practice-source and first-learning tests

1. `m_drill` is an authored Swordsmanship source and produces positive competence from positive elapsed qualifying time below ceiling.
2. `method_sword` is an authored Swordsmanship source and produces positive competence from positive lived time when `Q > 0`.
3. `method_evocation` grants zero Swordsmanship.
4. `method_slip_past` grants zero Swordsmanship.
5. wizard magical force/disruption grants zero Swordsmanship despite Combat categorization.
6. sword acquisition/scavenging grants zero Swordsmanship.
7. adding a Combat-category fixture without explicit Skill metadata grants zero Swordsmanship, proving no ID/category inference.
8. first resolved qualifying positive practice sets the persistent Swordsmanship-known marker.
9. mere content existence, Method availability, sword possession or historical Mastery does not set known.

## Fractional / diminishing / plateau tests

10. a short valid segment produces a positive fractional gain rather than completion-only integer XP.
11. equal effective practice time at higher `S` but same `C/Q/I` produces a smaller gain than at lower `S`.
12. competence reaches exactly `C` when the result enters the `0.05` snap distance.
13. after exact `C`, further qualifying practice yields exactly zero.
14. `S > C` is preserved and yields zero learning.
15. a segment crossing the snap boundary stores exactly `C`, not the unclamped candidate.
16. raising `C` in a test fixture causes **no immediate competence increase**; only new practice gains competence.
17. no overflow/pending XP field or delayed post-raise award appears.

## Partial / failure / offline tests

18. partial elapsed drill time grants proportional/formula-based learning before completion.
19. cancelling a drill keeps already-earned competence.
20. cancelling before a resolved outcome does **not** set known even when a tiny positive competence amount was earned.
21. later completing/resolving positive practice sets known exactly once.
22. fatal sentry sword practice keeps competence earned from lived pre-failure time and may count as the resolved recognition event.
23. sentry sword practice does not advance offline, preserving existing dangerous-practice exclusion.
24. safe drill offline continuation can grant learning only for actual simulated elapsed time and stops exactly at plateau.
25. completing an action gives no extra Skill completion bonus beyond lived time.

## Challenge-relevance / anti-farm tests

26. sentry at `S=0`, zero exact and baseline group normalization has `Q=1`.
27. increasing Swordsmanship while holding other inputs constant never increases `Q`.
28. increasing exact sentry Mastery never increases `Q`.
29. increasing Combat group Mastery never increases `Q`.
30. a middle-score fixture produces fractional `0 < Q < 1` and correspondingly reduced Skill gain.
31. `P >= 24` produces exactly `Q=0` and zero sentry Swordsmanship gain.
32. exact sentry familiarity can remain below cap while `Q=0`; exact Mastery still advances.
33. changing equipment/unequipping capability does not increase `Q`.
34. changing to a deliberately slower execution setup does not increase `Q`.
35. repeated death count does not directly modify gain or `Q`.
36. switching to non-Swordsmanship Methods does not reset/bypass relevance; they simply award no Swordsmanship.

## Independent Mastery tests

37. Skill plateau does not stop exact sentry Mastery.
38. challenge-irrelevant sentry practice does not stop exact sentry Mastery.
39. exact sentry Mastery at its hard cap can coexist with positive Swordsmanship gain when `S < C` and `Q > 0`.
40. exact Mastery caps/curves are unchanged by Skill competence.
41. existing Combat group Mastery still accrues under its prior rule on relevant actions.
42. Combat Mastery is never converted into competence and plateau does not stop it.

## Transferable performance tests

43. on a relevant different/new problem with exact Mastery `0`, `S=10` gives strictly shorter execution time than `S=0`, with all else equal.
44. an unrelated Method receives no Swordsmanship speed benefit.
45. `S=25` yields `1.25x` Skill speed before combined cap.
46. Skill speed never exceeds `1.75x` even for imported `S > 75`.
47. current Mastery speed calculation/cap remains unchanged internally.
48. Mastery × Skill stacking is multiplicative and then capped at `8.0x`.
49. Skill does not raise exact Mastery hard cap or broad group max.

## Persistence / save tests

50. old save missing competence resolves to zero under final Slice-4 behavior.
51. old save missing ceiling resolves to `25` for Swordsmanship.
52. malformed/non-finite/below-baseline/above-scale ceiling resolves to baseline.
53. a valid persisted future raised ceiling resolves unchanged.
54. competence above current ceiling is preserved, not truncated.
55. loop reset preserves competence, current ceiling and known marker.
56. save/load round-trip preserves fractional competence, valid ceiling and known marker.
57. historical exact/group Mastery does not create competence, ceiling increase or known marker.
58. malformed known marker resolves false.

## Validation / knowledge-leak tests

59. unknown Method Skill ID fails repository validation.
60. unknown challenge profile fails validation.
61. malformed practice quality / thresholds / weights fail validation.
62. runtime/editable validation rejects the same invalid references.
63. Method Skill relationships are never inferred from action IDs/categories.
64. Swordsmanship recognition does not grant hidden sentry Methods, attacks, teacher knowledge or teacher location.
65. plateau does not reveal a teacher identity, curriculum or future ceiling value.
66. source-exhaustiveness test/fixture confirms the reviewed Act-1 practice table: only `m_drill` and sentry `method_sword` are production Swordsmanship learning sources unless content is intentionally updated and this contract is revised.

## Required repository validation

Run the applicable full suite after implementation:

```text
npm run typecheck
npm run lint
npm run validate:content
npm test
npm run test:e2e
npm run build
```

Passing tests are necessary but Agent 50 must also inspect the actual player experience: early gain should be noticeable, slowdown understandable, plateau real, sentry no longer optimal forever, and transfer to an unfamiliar relevant problem materially visible.

---

# 18. Explicit scope exclusions

This handoff does not design or authorize:

- teacher-raised ceilings as a playable route;
- named teachers;
- curricula/lessons;
- instruction dialogue/content;
- a second mundane Skill;
- Health/Hydration/Satiety;
- Survival systems;
- wider Bellhollow content;
- new magical systems;
- Routine Compression;
- new Method-discovery systems;
- a hit/damage/weapon-stat combat simulator;
- Skill-point purchasing;
- retroactive Mastery-to-Skill conversion.

Slice 6 owns the first actual instruction source that raises learning potential.

---

# 19. Cross-discipline coordination and unresolved dependencies

## Agent 30 — incorporated

The landed Slice-5 UX handoff has been reviewed and is compatible with this gameplay contract.

Gameplay supplies the authoritative states Agent 30 needs:

- positive credited Skill gain;
- persistent legitimate-known marker;
- learning-state classification;
- current self-taught plateau;
- zero-gain reason distinction (`plateau` versus `challenge irrelevant`);
- independent exact/group Mastery gains;
- resulting Skill performance contribution.

Agent 30's `Learning` disclosure remains presentation-owned. React/UI must consume engine/model truth and not recompute learning/challenge formulas.

## Agent 10 — pending integration if/when landed

No narrative teacher, curriculum or dialogue has been invented here.

Gameplay's minimum fiction-neutral recognition event is a resolved positive real-practice episode. If Agent 10 lands a stricter legitimate-recognition boundary, Agent 00 must reconcile it before implementation rather than asking Agent 40 to improvise.

## Slice 4 implementation — **RECHECK REQUIRED**

This is the only implementation dependency that is presently unresolved.

At final gameplay refresh, Slice-4 implementation PR #42 had advanced to:

```text
e8f3ea927d5daff50ea6ce14936f44e629cc0822
```

and was still in progress.

Agent 00 must refresh its final accepted/head state before writing `00-integration.md`. Agent 40 must refresh it again before Slice-5 implementation.

Specifically recheck:

1. final Skill definition/index shape;
2. exact competence helper/key and repair behavior;
3. final `skillAtLeast` runtime/content validation;
4. whether PR #42 introduces any helper suitable for persistent Skill-owned ceiling/known state;
5. save/serialization behavior and tests;
6. whether the final production `swordsmanship` definition lands exactly as accepted.

If naming differs, adapt Slice-5 implementation to the final Slice-4 API without changing the gameplay semantics in this document.

No other gameplay decision is left for Agent 40 to invent.

---

# 20. Final gameplay acceptance statement

Slice 5 is mechanically successful when the player can discover through play that:

- real sword practice grows a persistent broad technique;
- early meaningful practice teaches noticeably;
- learning slows as self-teaching is exhausted;
- the self-taught limit is a real stop, not asymptotic fake progress;
- grinding after the limit banks nothing;
- a once-useful sentry gradually becomes poor and then useless for broad technique as retained capability trivializes it;
- that sentry can still teach its exact problem after broad learning has stopped;
- exact sentry familiarity can also finish while broader Swordsmanship remains learnable;
- higher Swordsmanship improves a genuinely new relevant sword problem even at zero exact Mastery;
- broad Combat Mastery still matters but is not secretly Swordsmanship;
- Method remains the solution profile that declares which Skill relationship applies;
- no hidden attack, Method, teacher or instruction content is leaked by progression math.

**GAMEPLAY READY**