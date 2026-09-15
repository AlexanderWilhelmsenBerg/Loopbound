# Slice 5 — Cross-discipline integration and implementation readiness

**Owner:** Agent 00 — Planner / Game Director  
**Scope:** Slice-5 planning only; no source implementation  
**Planning PR:** #41 (`planning/slice-5-readiness`)

## Verdict

**SLICE 5 IMPLEMENTATION NOT READY**

The Story, Gameplay and UX contracts are now mutually compatible and can be implemented without Agent 40 inventing product rules. The remaining blocker is the Slice-4 dependency gate: PR #42 is still open, has not been independently accepted on GitHub, and has not been merged. This document therefore records the complete provisional Slice-5 integration against the latest exact Slice-4 implementation HEAD, but final implementation readiness remains withheld until the actual accepted Slice-4 implementation is rechecked.

Smallest repair:

- **Responsible owner:** Agent 50 — Code Reviewer / Acceptance, followed by the normal merge owner.
- **Required repair:** independently accept or reject the exact final Slice-4 implementation HEAD under the Slice-4 contract; if accepted, merge it, then have Agent 00 recheck the accepted/merged implementation contract against this integration.
- **Re-review required:** yes. Agent 00 must refresh `main`, PR #42/final merge state, and the actual accepted Slice-4 implementation before changing this verdict to ready.

There are no unresolved Story, Gameplay or UX blockers.

---

# 1. Exact reviewed state

This integration was prepared after a fresh repository/PR review against:

- reviewed `main`: `542df1b2d5560131a210564fbf4a4fb13ee3d09c`;
- reviewed PR #41 HEAD before this integration commit: `4e2d0bfb0ba1427d977493ff98f74e5474e31131`;
- reviewed Slice-4 implementation PR #42 HEAD: `4191c70e78341fc20676901f87eff8812b8070de`;
- PR #41: open, clean, branch `planning/slice-5-readiness`;
- PR #42: open, clean, branch `feature/slice-4-general-skill-foundation`;
- PR #42 independent GitHub reviews at final refresh: none;
- Slice 4 accepted/merged: **no**.

Repository state outranks this document if any of those facts change before implementation.

All current Slice-5 specialist handoffs exist and are reconciled:

- `10-story.md` — **STORY READY**;
- `20-gameplay.md` — **GAMEPLAY READY**, subject to the Slice-4 implementation recheck;
- `30-ux.md` — **UX READY**.

The following implementation-facing repository facts were also checked at PR #42 HEAD:

- `SkillDef` exists in the shared content model and `ContentIndex`;
- production content defines exactly one mundane Skill: `swordsmanship`;
- Skill competence uses the persistent sparse helper namespace `skill:<skillId>:competence`;
- malformed/non-finite/negative competence fails closed to zero and malformed Skill-owned competence keys are repaired away;
- serialization preserves generic persistent progress and invokes Skill repair;
- `skillAtLeast` is implemented read-only through the normal condition evaluator;
- repository validation and `validateEditableContent()` validate Skill definitions/references/thresholds;
- artificial non-zero Swordsmanship has no timing/performance effect in Slice 4;
- Slice 4 contains no production Skill earning path and no player-facing Skill UI;
- the current player-facing progression destination remains `Mastery` / `MemoryView`.

These facts are compatible with the Slice-5 architecture below. No Slice-5 code may be implemented on PR #41.

---

# 2. Cross-discipline reconciliation

## Story ↔ Gameplay — recognition

Agent 10 explicitly accepts Agent 20's recognition rule. Canonical recognition is therefore:

> **The first resolved qualifying Swordsmanship practice episode whose lived execution has credited positive broad Swordsmanship competence.**

A qualifying resolved outcome is:

- successful completion of `act_train_swordplay / m_drill` after positive credited learning; or
- a truthful terminal outcome of `act_fight_bandit_sentry / method_sword`, including fatal failure after positive lived sword practice.

A voluntary drill cancellation is not a recognition event, even though competence already earned from valid elapsed practice remains persistent.

Recognition itself grants no extra competence, no hidden Method, no sentry omniscience, no teacher knowledge and no curriculum knowledge.

## Story ↔ UX — disclosure

The same recognition event is the only disclosure trigger. There is no UX-only threshold and no separate Story flag derived from history.

Before recognition:

- progression navigation remains `Mastery`;
- there is no Skills section;
- Swordsmanship is not shown;
- existence of the Skill definition, sword ownership, old Mastery, old sentry victories or repaired save data reveals nothing.

At/after recognition:

- the same progression destination becomes player-facing `Learning`;
- the destination remains in the same navigation position;
- a Skills section appears with legitimately known `Swordsmanship`;
- existing Mastery/Familiarity remains visible as a distinct progression layer;
- no second permanent Skills tab is introduced.

## Gameplay ↔ UX — state ownership

Engine/model code owns all learning and reason state. React must consume authoritative results and must not recompute learning math, challenge relevance or reason precedence.

Required authoritative states include:

- positive credited Skill gain;
- known/disclosed state;
- learning-through-practice / slowing / near-limit / plateau classification;
- zero-gain reason from global plateau versus local challenge irrelevance;
- resulting Skill performance contribution;
- independent exact/broad Mastery gain/state.

If both global plateau and challenge irrelevance apply, the primary zero-gain reason is **self-taught limit reached**.

## No contradiction remains

Story, Gameplay and UX now agree on:

- the recognition event;
- cancellation behavior;
- death/failure learning boundaries;
- separation of Skill and Mastery;
- temporary self-taught plateau semantics;
- teacher/curriculum secrecy;
- dynamic `Mastery` → `Learning` disclosure;
- independent global plateau and local challenge-irrelevance feedback.

No specialist repair is required before implementation, apart from the external Slice-4 acceptance gate.

---

# 3. Production Skill and practice-source contract

Slice 5 proves exactly one production mundane Skill:

```text
swordsmanship
```

No second mundane Skill is authorized.

Skill relevance is explicit authored Method semantics. It must never be inferred from:

- `Combat` category;
- action or Method ID;
- animation category;
- presence/ownership of a sword;
- descriptive text.

The reviewed production learning sources are exhaustive for current Act-1 content:

| Action / Method | Swordsmanship practice | Practice quality | Challenge profile | Failure learning | Offline |
|---|---:|---:|---|---|---|
| `act_train_swordplay / m_drill` | yes | `1.00` | adaptive, `Q = 1` while below ceiling | no authored failure path | yes, only through existing safe simulated elapsed-time rules |
| `act_fight_bandit_sentry / method_sword` | yes | `0.75` | fixed sentry profile | yes, lived pre-failure sword practice can teach | no |
| sentry evocation Method | no | — | — | — | — |
| sentry slip-past/stealth Method | no | — | — | — | — |
| sword possession/retrieval | no | — | — | — | — |
| wizard magical force/disruption | no | — | — | — | — |
| unrelated Combat actions | no unless explicitly authored in a future revised contract | — | — | — | — |

There is no completion XP bonus. Skill learning is credited continuously from qualifying lived execution time. Partial drill execution may therefore teach even if later cancelled, and fatal sentry sword practice may retain competence earned before failure.

---

# 4. Authoritative learning formula

Let:

- `S` = current Swordsmanship competence;
- `C` = current resolved learning ceiling;
- `R` = base learning rate in competence points per effective in-loop hour;
- `Q` = challenge relevance in `[0, 1]`;
- `I` = authored practice-quality multiplier;
- `H` = qualifying lived in-loop execution hours for the credited segment.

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

Slice-5 implementation values:

```text
R = 3.5 competence / effective in-loop hour
I_drill = 1.00
I_sentry_sword = 0.75
plateauSnap = 0.05 competence
```

The engine may evaluate this in the existing bounded action-execution steps and must re-read current competence/ceiling between credited segments. The safe adaptive drill may use the same closed form over actual simulated offline elapsed time because its `Q` is fixed at `1` below the ceiling.

There is no Skill completion bonus.

---

# 5. Self-taught ceiling and no overflow

The intended general competence design scale is:

```text
0..100
```

Initial authored Swordsmanship baseline:

```text
selfTaughtCeiling = 25
```

Slice 5 introduces persistent **current Skill ceiling** state so Slice 6 has a legitimate future state to raise without changing the Skill definition or releasing banked grind.

Expected semantic namespace, hidden behind helpers:

```text
skill:<skillId>:ceiling
```

Resolved ceiling semantics:

```text
baseline = authored selfTaughtCeiling
persisted = stored Skill ceiling, if valid

C = persisted if finite and baseline <= persisted <= 100
    otherwise baseline
```

Therefore:

- missing ceiling → authored baseline;
- non-number / `NaN` / infinite → baseline;
- below-baseline → baseline;
- above `100` → baseline as malformed;
- valid future raised ceiling survives reset/save;
- competence is not reduced when `S > C`;
- Slice 5 has no teacher/content route that raises `C`.

## Literal plateau

The exponential curve supplies diminishing learning; the explicit `0.05` snap supplies a finite plateau.

At/above the ceiling:

```text
S >= C -> gain = 0
```

There is no:

- hidden XP;
- banked practice time;
- overflow counter;
- pending reward;
- delayed competence payout after a future ceiling increase.

If a credited segment enters the snap distance, set competence exactly to `C` and discard excess requested learning. If Slice 6 later raises the ceiling, only **new future practice** may increase competence.

This no-overflow rule is load-bearing acceptance behavior.

---

# 6. Challenge relevance and anti-farming rule

Challenge relevance answers only:

> How much broad Swordsmanship can this fixed problem still teach this protagonist?

It does not decide whether the encounter remains repeatable, whether exact Mastery can still grow, whether the player survives or whether a Method is known.

## Adaptive drill

For `m_drill`:

```text
Q = 1 while S < C
```

The self-taught ceiling, not opponent trivialization, ends productive broad learning from this adaptive practice source.

## Fixed sentry problem

For `act_fight_bandit_sentry / method_sword`:

```text
S_eff = clamp(S, 0, 100)
E = clamp(exactTaskReps / exactHardCapReps, 0, 1)
G = clamp((combatGroupSpeed - 1) / (combatGroupMaxSpeed - 1), 0, 1)

P = S_eff
    + 6 * E
    + 4 * G
```

Relevance:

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

Included retained-capability inputs:

- Swordsmanship competence;
- exact sentry Mastery;
- broad Combat Mastery.

Excluded inputs:

- equipment stats or deliberate unequipping;
- temporary resources;
- intentionally slower execution choices;
- death count;
- loop number;
- hidden Methods/phases/information;
- future teacher state.

Consequences:

- early sentry swordplay is productive;
- relevance declines monotonically with retained capability;
- `P >= 24` yields literal `Q = 0` and zero broad Swordsmanship from that sentry;
- exact sentry Mastery may still grow independently below its cap;
- deliberately self-nerfing equipment/execution cannot restore relevance;
- death itself grants no bonus;
- switching to evocation/stealth cannot bypass relevance because those Methods grant no Swordsmanship;
- future multiple sword Methods for the same fixed problem must share the same challenge profile unless Gameplay explicitly establishes that they are genuinely different sword-learning challenges.

This closes the suicide-training, self-nerf and Method-switching farm loops without introducing hidden encounter knowledge.

---

# 7. Transferable performance and stacking

Swordsmanship first affects **execution time** on Methods explicitly authored as Swordsmanship-performance relevant.

Performance uses:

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

Preserve the existing Mastery calculation unchanged:

```text
masterySpeed = min(existingMasteryTotalMaxSpeed,
                   exactMasterySpeed * broadGroupMasterySpeed)
```

Current Mastery total cap remains `6x`.

For a Method whose authored Skill relationship includes Swordsmanship time performance:

```text
combinedProgressionSpeed = min(8.0, masterySpeed * skillSpeed)
```

Apply this to the same execution-time basis where existing Mastery currently applies. Preserve independent search/exploration modifiers around that calculation rather than folding them into Skill.

Required separation:

- Skill does not raise exact Mastery hard caps;
- Skill does not raise broad Mastery max speed;
- exact Mastery remains valuable exact-problem familiarity;
- broad Combat Mastery remains useful modest broad execution familiarity;
- Skill is an independent transferable layer;
- Method remains the contextual solution profile, not a third generic progression multiplier.

A different/new explicitly relevant sword problem at exact Mastery `0` must execute strictly faster at `S = 10` than at `S = 0`, all else equal.

---

# 8. Method metadata contract

Do not create a parallel Skill-action mapping engine.

Extend the existing `ActionMethod` content primitive with semantics capable of expressing:

```text
skillRelationship:
  skillId: swordsmanship
  performance: time | none
  practice?:
    quality: positive finite number
    challengeProfileId: authored profile id
```

Exact TypeScript field names/shapes are implementation-owned; these semantics are not.

Required meaning:

- absent relationship → no Skill relevance;
- `performance: time` → the Skill may contribute to execution time;
- `performance: none` → no performance contribution;
- absent `practice` → Method may benefit from the Skill but does not teach it;
- present `practice` → lived qualifying execution may teach using authored quality/challenge profile;
- Method selection can therefore alter relevant Skill/performance/practice semantics;
- Method does not gain its own XP.

Production intent:

- sentry `method_sword`: Swordsmanship performance + practice + fixed sentry challenge profile;
- sentry evocation: no Swordsmanship relationship;
- sentry slip-past: no Swordsmanship relationship;
- drill `m_drill`: Swordsmanship practice + adaptive challenge profile; no requirement to make it a performance showcase.

No new Method-discovery system is authorized.

---

# 9. Persistence and old-save semantics

Slice 5 has three independent persistent Swordsmanship facts:

```text
skill:swordsmanship:competence   # established by Slice 4
skill:swordsmanship:ceiling      # Slice 5
skill:swordsmanship:known        # Slice 5
```

Exact key strings must remain behind helpers. If the accepted Slice-4 implementation provides a cleaner equivalent helper/API, use it while preserving these semantics.

## Competence

- fractional, finite and non-negative;
- persistent across loop reset;
- missing/malformed pre-Slice-5 state resolves to zero under final Slice-4 behavior;
- no retroactive award from Mastery/history.

## Ceiling

- persistent current learning potential;
- missing/malformed resolves to the authored baseline `25`;
- sparse storage is acceptable; the baseline does not need to be eagerly serialized;
- valid raised values are preserved for future Slice-6 compatibility;
- competence above current ceiling is preserved rather than truncated.

## Known marker

Expected semantic namespace:

```text
skill:<skillId>:known = 1
```

- missing/malformed/other representation → false;
- set once only by the canonical recognition event;
- persists across loop reset/save-load;
- grants no competence, Method knowledge, challenge data or teacher knowledge.

## Old saves

Explicit behavior:

- pre-Slice-5 saves retain whatever valid Slice-4 Skill competence they already contain;
- no historical sentry conversion;
- no exact Mastery conversion;
- no broad Combat Mastery conversion;
- no Aptitude conversion;
- no story/history/flag conversion;
- no retroactive learning for elapsed historical practice;
- missing ceiling → baseline `25`;
- missing known marker → false;
- an old/imported save with positive competence but no known marker remains hidden until a **new canonical resolved positive qualifying practice episode** occurs.

This preserves sparse state and does not reinterpret the player's history.

---

# 10. Learning UI and disclosure contract

## Before canonical recognition

Preserve Slice 4 exactly:

- bottom-nav label `Mastery`;
- screen title `Mastery`;
- no Skills section;
- no Swordsmanship row;
- no empty `Learning` UI;
- no future Skill catalogue.

## Recognition feedback

On the first canonical resolved positive practice outcome, normal action-result/activity feedback should make the discovery legible, e.g. a concise `New learning: Swordsmanship` treatment. Exact wording remains UX implementation detail so long as it does not add teacher/curriculum information.

The same event persists the known marker and changes the existing progression destination's player-facing identity from `Mastery` to `Learning`.

## After recognition

`Learning` contains:

1. **Skills** — Swordsmanship only in Slice 5;
2. **Mastery / Familiarity** — all existing exact-task, broad-group and local-route information.

The Swordsmanship row must communicate:

- current competence with sensible stable precision;
- current learning state;
- positive gain this loop when useful;
- plateau text when applicable.

Do not show a denominator/progress bar that visually claims the current self-taught ceiling is final completion.

Preserve `✓ Fully familiar` **only** for exact Mastery.

The following divergent states must remain understandable:

- Swordsmanship learns while exact Mastery is complete;
- Swordsmanship is plateaued while exact Mastery still grows;
- both grow;
- both stop for independent reasons.

## Action presentation

Keep actionable resulting time/cost primary. Do not turn Method buttons into training spreadsheets.

Any progression decomposition is secondary and must work on touch/keyboard, not hover-only.

Responsive acceptance includes the existing `400 CSS px / 1.3×` text-scale lane with no horizontal overflow and non-color-only state communication.

---

# 11. Plateau and challenge feedback

These are different player truths and must use different authoritative reasons.

## Global ceiling

Canonical player-facing state:

```text
Self-taught limit reached
```

Supporting truth:

> self-practice cannot currently advance broader technique; new instruction or insight is needed.

Allowed understanding:

- the protagonist has exhausted what they can currently identify/correct alone;
- some new instruction or insight is needed for further broad development.

Forbidden disclosure:

- teacher identity;
- teacher location;
- curriculum;
- next ceiling value;
- number of instruction tiers.

## Local challenge irrelevance

If `S < C` but the current fixed problem has `Q = 0`, the Skill is **not** plateaued. The problem is simply no longer sufficiently challenging to teach broader technique.

The UI/result layer must consume this authoritative reason rather than deriving it in React.

If both conditions apply, global self-taught plateau is primary.

---

# 12. Validation and authoring lanes

Extend existing validation lanes; do not create parallel validators.

## Repository-authored content — `content-schema/validate.mjs`

Extend the current Skill/reference traversal to reject at least:

- unknown Skill IDs in Method Skill relationships;
- unknown challenge profile references;
- malformed performance relation/enum;
- missing practice challenge profile;
- non-finite or `<= 0` practice quality;
- invalid per-Skill learning balance;
- baseline ceiling `<= 0` or above `100`;
- non-finite/invalid plateau snap or rate;
- non-finite challenge thresholds;
- `zeroRelevanceAtOrAbove <= fullRelevanceAtOrBelow`;
- negative/non-finite challenge weights.

## Resolved/editable/import content — `validateEditableContent()`

Enforce equivalent rules and cross-reference existence so Content Studio/browser overrides/imported resolved JSON cannot bypass repository validation.

## Runtime fail-closed behavior

Even after validation:

- unknown/missing Skill relationship → no Skill effect/gain;
- malformed practice quality/relevance → zero gain;
- malformed competence → Slice-4 safe read;
- malformed ceiling → authored baseline;
- relevance → clamp `[0,1]`;
- performance competence → clamp `0..100`;
- absent metadata never falls back to category/ID inference.

## Documentation synchronization

Implementation must update, as applicable:

- `CONTENT_AUTHORING.md` for Method↔Skill relationship, practice/challenge-profile authoring and validation;
- `docs/gameplay/skill.md` so future/prototype material does not contradict the implemented finite plateau model;
- gameplay tables if they present the now-canonical Skill/Mastery/Method relationships;
- current-state development documentation required by repository convention.

---

# 13. Balance seeds

These values are implementation-authoritative for Slice 5. Most are provisional playtest tuning, but Agent 40 must not invent alternatives during implementation.

| Parameter | Value | Classification |
|---|---:|---|
| Swordsmanship self-taught ceiling | `25` | provisional playtest seed |
| Competence design scale | `0..100` | canonical normalization/validation scale |
| Base learning rate `R` | `3.5 / effective in-loop hour` | provisional playtest seed |
| Plateau snap | `0.05` | canonical Slice-5 finite-plateau rule |
| Drill practice quality | `1.00` | provisional seed |
| Sentry sword practice quality | `0.75` | provisional seed |
| Sentry full relevance | `P <= 8` | provisional seed |
| Sentry zero relevance | `P >= 24` | provisional seed |
| Exact-Mastery capability weight | `6` | provisional seed |
| Combat-group capability weight | `4` | provisional seed |
| Skill performance gain | `+0.01x / competence` | provisional seed |
| Skill speed cap | `1.75x` | implementation seed/contract |
| Skill speed at self-taught plateau | `1.25x` | derived |
| Combined Mastery × Skill speed cap | `8.0x` | provisional seed |
| Existing exact Mastery task max | unchanged `4x` | preserve |
| Existing broad Combat max | unchanged `2x` | preserve |
| Existing Mastery total cap | unchanged `6x` | preserve |

First playtest tuning should focus on time-to-first-visible-learning, time to meaningful slowdown and how long the sentry remains educational—not on aesthetically round values.

---

# 14. Required implementation acceptance

Agent 40 must add deterministic coverage and Agent 50 must independently verify at least the following behaviors.

## Skill learning

- drill grants real positive fractional Swordsmanship below ceiling;
- sentry sword grants real positive lived-time learning when `Q > 0`;
- equal effective practice at higher competence gives smaller gain;
- snap reaches exactly the ceiling;
- post-plateau gain is exactly zero;
- competence above ceiling is preserved but gains zero;
- no completion bonus;
- no overflow/banked XP/delayed award.

## Practice-source truth

- drill teaches;
- sentry sword teaches;
- sentry evocation does not;
- sentry stealth/slip-past does not;
- sword acquisition does not;
- wizard magical force/disruption does not;
- an unrelated Combat fixture without explicit metadata does not;
- production source exhaustiveness remains explicit.

## Partial/failure/offline

- partial drill execution teaches before completion;
- cancelling drill retains earned competence but does not newly reveal Swordsmanship;
- a later resolved positive practice can reveal it;
- fatal sentry sword practice retains earned competence and may satisfy recognition;
- dangerous sentry practice remains offline-ineligible;
- safe drill can learn only from actually simulated offline elapsed time and stops exactly at plateau.

## Challenge relevance / anti-farm

- early sentry has `Q = 1`;
- increasing Skill, exact sentry Mastery or Combat group Mastery never increases `Q`;
- a middle fixture yields `0 < Q < 1` and reduced broad gain;
- `P >= 24` yields literal `Q = 0`;
- exact Mastery may still grow while Skill gain is zero;
- equipment sabotage cannot restore relevance;
- deliberate slow execution cannot restore relevance;
- death count does not alter `Q`/gain directly;
- switching to non-Swordsmanship Methods cannot bypass the rule.

## Divergence

- exact grows while Skill does not because challenge is irrelevant;
- exact grows while Skill does not because self-taught plateau is reached;
- Skill grows while exact is at hard cap when `Q > 0`;
- both may grow simultaneously;
- exact and Skill may both stop for independent reasons.

## Transfer

- at exact Mastery `0` on a different/new relevant problem, `S = 10` produces strictly shorter execution time than `S = 0`;
- unrelated Methods receive no Skill speed benefit;
- `S = 25` gives `1.25x` Skill speed before combined cap;
- Skill speed caps at `1.75x`;
- Mastery × Skill stacks multiplicatively then caps at `8x`;
- existing exact/broad Mastery caps remain unchanged.

## Persistence / old saves

- competence survives loop reset and save/load;
- ceiling survives loop reset and save/load when explicitly persisted;
- known marker survives loop reset and save/load;
- missing old competence resolves under accepted Slice-4 behavior;
- missing old ceiling resolves to `25`;
- malformed ceiling resolves to baseline;
- missing/malformed known marker resolves false;
- no historical Mastery/sentry/Aptitude/story conversion;
- old positive competence without known remains hidden until a new canonical recognition event.

## Knowledge / UX

- Skill is hidden before canonical recognition;
- first canonical recognition reveals only legitimate Swordsmanship concept/state;
- no teacher/Method/attack/challenge-number leak;
- `Mastery` becomes `Learning` only at recognition;
- Swordsmanship and Mastery remain distinct;
- `✓ Fully familiar` remains exact-Mastery-only;
- plateau wording is truthful;
- challenge-irrelevance feedback is distinct/truthful;
- actionable resulting time remains primary;
- `400 CSS px / 1.3×` remains usable with no horizontal overflow;
- required states are understandable without color and required detail is not hover-only.

## Validation

- unknown Skill relationship references fail repository and editable validation;
- unknown challenge profiles fail;
- malformed performance semantics fail;
- invalid practice quality fails;
- invalid learning balance fails;
- invalid challenge thresholds/weights fail;
- runtime malformed metadata fails closed;
- no category/ID inference fallback exists.

Required repository checks remain:

```text
npm run typecheck
npm run lint
npm run validate:content
npm test
npm run test:e2e
npm run build
```

Also preserve all applicable workflow lanes documented in `CI_CHECKS.md`. Passing automated checks is necessary but not sufficient; Agent 50 must independently inspect progression feel, knowledge boundaries, persistence and anti-farming behavior.

---

# 15. Smallest coherent implementation architecture

Slice 5 should extend the systems already present rather than introduce parallel progression machinery.

Use:

- Slice-4 `SkillDef`, content indexing, competence helpers and `skillAtLeast` foundation;
- current `ActionMethod` as the authored Skill relationship carrier;
- current live action execution path for lived-time Skill accrual;
- current exact/broad Mastery state and helpers for challenge relevance;
- shared engine Skill-learning helpers for competence, ceiling, known, relevance, gain and performance;
- balance/content data for Skill learning and challenge-profile constants;
- engine/model-derived learning/reason state consumed by UI;
- existing `MemoryView` destination evolved by presentation into `Learning` after disclosure.

Avoid:

- a second progression engine;
- hidden Skill XP pools;
- React learning formulas;
- parallel sentry familiarity state;
- global `Combat -> Swordsmanship` mapping;
- ID/category/animation inference;
- Story flags as the persistent Skill-known fact;
- a new Method discovery system;
- a separate permanent Skills navigation destination.

---

# 16. Explicit Slice-6 exclusions

Slice 5 must not implement or reveal:

- a teacher-raised ceiling route;
- named teacher;
- teacher location;
- Bellhollow curriculum;
- lesson interaction;
- instruction scene;
- future lesson/tier structure;
- next ceiling value;
- second mundane Skill;
- Health;
- Hydration;
- Satiety;
- Survival drain;
- broader Bellhollow expansion;
- Routine Compression;
- new Method-discovery system.

Slice 6 owns the first actual instruction source that raises learning potential.

---

# 17. Unresolved owner-specific findings

## Blocking — Slice-4 acceptance/merge gate

**Owner:** Agent 50 / normal merge owner  
**Status:** blocking final Slice-5 readiness

At the final refresh used for this integration:

- PR #42 exact HEAD remained `4191c70e78341fc20676901f87eff8812b8070de`;
- PR #42 remained open;
- no independent GitHub review was recorded;
- Slice 4 had therefore not satisfied its own merge gate and was not merged.

The implementation reviewed provisionally is compatible with this Slice-5 design, including Skill shape, production `swordsmanship`, competence persistence/repair, serialization, `skillAtLeast`, repository validation and runtime/editable validation. That provisional compatibility is **not** a substitute for Agent-50 acceptance.

Smallest repair:

1. Agent 50 independently reviews the exact final PR #42 HEAD and runs/assesses the required acceptance lanes.
2. If accepted, merge Slice 4 normally.
3. Agent 00 refreshes current `main` and checks the exact accepted/merged implementation contract once more.
4. If that contract remains materially compatible with this integration, change the Slice-5 verdict to implementation ready without reopening Story/Gameplay/UX unnecessarily.

If PR #42 changes before acceptance, re-review its exact new HEAD. If acceptance identifies a material Skill-foundation change, reconcile only that changed dependency against this document.

## Story

No unresolved Story finding.

## Gameplay

No unresolved Gameplay finding beyond the same Slice-4 implementation recheck.

## UX

No unresolved UX finding.

---

# 18. Final readiness statement

The integrated Slice-5 design is coherent and sufficiently specified for Agent 40 **once** Slice 4 is independently accepted and its final implementation contract is rechecked.

Agent 40 should not need to invent:

- practice-source semantics;
- learning math;
- plateau/no-overflow behavior;
- challenge relevance;
- Skill/Mastery stacking;
- Skill recognition/disclosure;
- Story knowledge boundaries;
- persistent ceiling/known semantics;
- old-save behavior;
- validation rules;
- Learning/Mastery UX behavior;
- implementation-facing balance seeds.

However, the repository's own gate is explicit: Slice 5 is not finally implementation-ready until the actual accepted Slice-4 implementation is verified.

**SLICE 5 IMPLEMENTATION NOT READY**
