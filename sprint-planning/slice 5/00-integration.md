# Slice 5 — Cross-discipline integration and implementation readiness

**Owner:** Agent 00 — Planner / Game Director  
**Scope:** Slice-5 planning only; no source implementation  
**Planning PR:** #41 (`planning/slice-5-readiness`)

## Verdict

**SLICE 5 IMPLEMENTATION READY**

Story, Gameplay and UX are reconciled with no implementation-critical contradiction. The prerequisite Slice-4 foundation is merged and has been rechecked against this plan.

Agent 50 independently accepted Slice-4 HEAD `4191c70e78341fc20676901f87eff8812b8070de` with the required CI lanes green. PR #42 later received only narrow corrective/documentation commits and merged with final head `df65f52d728cc58978e718d870ee5190abd1d99c` as `main` merge commit `86adac30edc5c777564ddfe5245fcf0ee10975e5`.

Agent 00 reviewed that post-acceptance delta. The additional code only tightens blank Skill-ID fail-closed behavior and restores pre-existing non-Skill condition semantics that were briefly disturbed during the fix; the other changes synchronize documentation. The merged result does not alter the accepted Slice-4 Skill shape, competence persistence/repair, serialization, `skillAtLeast`, production `swordsmanship`, validation lanes, player visibility, or the deliberate absence of Slice-5 mechanics.

Agent 40 can implement Slice 5 from this contract without inventing Gameplay, Story, UX, persistence or validation rules. PR #41 remains planning/documentation only.

---

## 1. Exact reviewed state

Final readiness review:

- `main`: `86adac30edc5c777564ddfe5245fcf0ee10975e5`;
- PR #41 HEAD before this readiness update: `f3c0395d9137ee829dde81bcd07c09c713baa38e`;
- Agent-50 accepted Slice-4 HEAD: `4191c70e78341fc20676901f87eff8812b8070de`;
- final PR #42 head at merge: `df65f52d728cc58978e718d870ee5190abd1d99c`;
- Slice-4 merge commit: `86adac30edc5c777564ddfe5245fcf0ee10975e5`;
- PR #42: merged;
- `10-story.md`: **STORY READY**;
- `20-gameplay.md`: **GAMEPLAY READY**;
- `30-ux.md`: **UX READY**.

Merged Slice-4 facts rechecked on `main`:

- shared `SkillDef` and `ContentIndex.skills` exist;
- production defines exactly one mundane Skill, `swordsmanship`;
- competence uses sparse persistent Skill-owned storage behind helpers;
- malformed/non-finite/negative competence fails closed and repair removes malformed Skill competence values;
- serialization preserves persistent competence and invokes Skill repair;
- `skillAtLeast` is read-only and validated;
- repository/static and editable/import validation cover Skill definitions/references/thresholds;
- non-zero Skill competence still has no action-time effect in Slice 4;
- Slice 4 has no earning route, ceiling, challenge relevance, teacher path or Skill UI;
- player-facing progression remains `Mastery` / `MemoryView` before legitimate Slice-5 recognition.

Repository state outranks this document if it changes. Agent 40 must perform the normal implementation-start refresh required by `AGENTS.md`.

---

## 2. Story / Gameplay / UX reconciliation

### Canonical recognition

Agent 10 accepts Agent 20's recognition rule. Swordsmanship becomes legitimately known on:

> **the first resolved qualifying Swordsmanship practice episode whose lived execution has credited positive broad Swordsmanship competence.**

Qualifying resolved outcomes are:

- successful completion of `act_train_swordplay / m_drill` after positive credited learning; or
- a truthful terminal outcome of `act_fight_bandit_sentry / method_sword`, including fatal failure after positive lived sword practice.

A voluntary drill cancellation may retain competence already earned from elapsed valid practice, but does **not** itself disclose Swordsmanship.

Recognition grants no bonus competence, hidden Method, hidden sentry information, teacher knowledge, curriculum knowledge or ceiling increase.

### Disclosure

Before recognition:

- navigation and screen remain `Mastery`;
- no Skills section;
- no Swordsmanship row;
- no empty Learning surface;
- Skill definition existence, sword ownership, old Mastery and historical sentry results reveal nothing.

At/after recognition:

- the same progression destination becomes `Learning`;
- it stays in the same navigation position;
- a Skills section appears with Swordsmanship;
- existing exact/broad/local-route Mastery remains present as separate Mastery/Familiarity information;
- no second permanent Skills tab is added.

### State ownership

Engine/model code owns learning math, recognition, challenge relevance, learning-state classification, zero-gain reasons and Skill performance. React consumes those authoritative results and must not recompute them.

If both global plateau and local challenge irrelevance apply, the primary reason is **Self-taught limit reached**.

No Story, Gameplay or UX contradiction remains.

---

## 3. Production Skill and explicit practice sources

Slice 5 proves exactly one production mundane Skill:

```text
swordsmanship
```

No second Skill is authorized.

Skill relevance is explicit authored Method semantics. Never infer it from Combat category, IDs, animation, equipment possession or descriptive text.

Production practice sources are exhaustive for current reviewed Act-1 content:

| Action / Method | Practice | Quality | Challenge | Failure learning | Offline |
|---|---:|---:|---|---|---|
| `act_train_swordplay / m_drill` | yes | `1.00` | adaptive, `Q = 1` below ceiling | no authored failure path | yes, only existing safe simulated elapsed time |
| `act_fight_bandit_sentry / method_sword` | yes | `0.75` | fixed sentry profile | yes, lived pre-failure practice can teach | no |
| sentry evocation | no | — | — | — | — |
| sentry slip-past/stealth | no | — | — | — | — |
| sword acquisition/retrieval | no | — | — | — | — |
| wizard magical force/disruption | no | — | — | — | — |
| unrelated Combat Methods | no without explicit authored metadata | — | — | — | — |

There is no completion XP bonus. Learning is credited continuously from qualifying lived execution time.

---

## 4. Authoritative learning formula

Let:

- `S` = current competence;
- `C` = resolved current ceiling;
- `R` = base learning rate per effective in-loop hour;
- `Q` = challenge relevance in `[0,1]`;
- `I` = authored practice quality;
- `H` = qualifying lived in-loop execution hours.

For `S < C`, `Q > 0`, `I > 0`, `H > 0`:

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

Implementation values:

```text
R = 3.5 competence / effective in-loop hour
I_drill = 1.00
I_sentry_sword = 0.75
plateauSnap = 0.05 competence
```

The engine may evaluate this through existing bounded action-execution steps and must re-read competence/ceiling between credited segments. Safe drill offline continuation may apply the same closed form only over elapsed time actually simulated by existing safe-offline rules.

---

## 5. Self-taught ceiling and no overflow

General competence design scale:

```text
0..100
```

Initial authored Swordsmanship self-taught ceiling:

```text
25
```

Slice 5 adds persistent current Skill ceiling state behind Skill helpers. Expected semantic namespace:

```text
skill:<skillId>:ceiling
```

Resolved ceiling:

```text
baseline = authored selfTaughtCeiling
persisted = stored ceiling if valid

C = persisted if finite and baseline <= persisted <= 100
    otherwise baseline
```

Therefore:

- missing/malformed/below-baseline/above-100 ceiling → authored baseline;
- valid future raised ceiling persists;
- competence above current ceiling is preserved, not truncated;
- Slice 5 contains no route that raises the ceiling.

At or above the ceiling:

```text
S >= C -> gain = 0
```

There is no hidden XP, banked time, overflow counter, pending reward or delayed payout. Crossing the snap boundary stores exactly `C` and discards excess requested learning. A future ceiling raise releases nothing retroactively; only new practice can learn further.

---

## 6. Challenge relevance

Challenge relevance answers only how much broad Swordsmanship a fixed problem can still teach. It does not control repeatability or exact Mastery progression.

### Adaptive drill

```text
Q = 1 while S < C
```

The self-taught ceiling ends productive drill learning.

### Fixed sentry

```text
S_eff = clamp(S, 0, 100)
E = clamp(exactTaskReps / exactHardCapReps, 0, 1)
G = clamp((combatGroupSpeed - 1) / (combatGroupMaxSpeed - 1), 0, 1)

P = S_eff + 6 * E + 4 * G
```

```text
if P <= 8:
    Q = 1
else if P >= 24:
    Q = 0
else:
    Q = (24 - P) / 16
```

Included retained capability:

- Swordsmanship;
- exact sentry Mastery;
- broad Combat Mastery.

Excluded:

- equipment sabotage/unequipping;
- temporary resources;
- deliberately slow execution;
- death count;
- loop number;
- hidden Methods/phases/information;
- teacher state.

Consequences:

- early sentry swordplay is productive;
- relevance declines monotonically;
- `P >= 24` gives literal `Q = 0`;
- exact sentry Mastery may still grow independently;
- self-nerfing cannot restore relevance;
- death grants no bonus;
- switching to non-Swordsmanship Methods cannot bypass relevance;
- future sword Methods against the same fixed problem share the same challenge profile unless Gameplay explicitly defines a genuinely different learning challenge.

---

## 7. Transferable performance and stacking

Swordsmanship affects execution time only on Methods explicitly authored as performance-relevant.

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

Existing Mastery remains unchanged:

```text
masterySpeed = min(existingMasteryTotalMaxSpeed,
                   exactMasterySpeed * broadGroupMasterySpeed)
```

Existing Mastery total cap remains `6x`.

For an explicitly Swordsmanship-time-relevant Method:

```text
combinedProgressionSpeed = min(8.0, masterySpeed * skillSpeed)
```

Skill does not raise exact caps or broad Mastery caps and does not replace exact/broad Mastery. A different/new relevant sword problem at zero exact Mastery must execute faster at non-zero Swordsmanship.

---

## 8. Method metadata contract

Extend existing `ActionMethod`; do not create a parallel Skill-action mapping engine.

Required semantics:

```text
skillRelationship:
  skillId: swordsmanship
  performance: time | none
  practice?:
    quality: positive finite number
    challengeProfileId: authored profile id
```

Exact TypeScript naming/shape is Agent-40 implementation detail; semantics are fixed:

- absent relationship → no Skill relevance;
- `performance: time` → Skill may affect execution time;
- `performance: none` → no Skill time contribution;
- absent `practice` → may benefit from Skill but does not teach it;
- present `practice` → lived execution may teach through the referenced profile;
- Method remains the contextual solution profile and gains no XP of its own.

Production intent:

- sentry `method_sword`: Swordsmanship performance + practice + fixed sentry challenge profile;
- sentry evocation/slip-past: no Swordsmanship relationship;
- drill `m_drill`: Swordsmanship practice + adaptive profile.

---

## 9. Persistence and old saves

Slice 5 has three independent persistent Swordsmanship facts:

```text
skill:swordsmanship:competence
skill:swordsmanship:ceiling
skill:swordsmanship:known
```

Exact key strings remain behind helpers.

### Competence

- finite, non-negative, fractional and persistent;
- uses accepted Slice-4 safe read/repair behavior;
- no historical conversion.

### Ceiling

- persistent current learning potential;
- missing/malformed → authored baseline `25`;
- sparse storage is acceptable;
- valid future raised values persist;
- competence above ceiling is preserved.

### Known marker

- missing/malformed → false;
- set only by canonical recognition;
- survives reset/save-load;
- grants no competence, Method knowledge, challenge information or teacher knowledge.

### Old saves

- retain existing valid Slice-4 competence;
- no retroactive Skill learning;
- no historical sentry conversion;
- no exact/broad Mastery conversion;
- no Aptitude/story/history conversion;
- missing ceiling → `25`;
- missing known → hidden;
- positive competence with no known marker remains hidden until a **new canonical resolved positive qualifying practice episode**.

---

## 10. Learning UI and feedback

Before recognition preserve Slice 4 exactly: `Mastery`, no Skills section, no Swordsmanship row, no empty Learning UI.

At canonical recognition:

- normal result/activity feedback makes discovery legible (for example `New learning: Swordsmanship` without teacher/curriculum implications);
- persistent known marker is set;
- player-facing destination changes from `Mastery` to `Learning`.

After recognition `Learning` contains:

1. **Skills** — Swordsmanship only;
2. **Mastery / Familiarity** — existing exact, broad-group and local-route information.

Preserve `✓ Fully familiar` exclusively for exact Mastery.

Required divergent states must remain understandable:

- Skill learns / exact complete;
- Skill plateaued / exact grows;
- both grow;
- both stopped for independent reasons.

Global plateau wording:

> **Self-taught limit reached**

Supporting truth: self-practice cannot currently advance broader technique; new instruction or insight is needed.

Do not reveal teacher identity/location, curriculum, next ceiling or tier count.

Challenge irrelevance is a different authoritative reason: this particular opponent/problem is no longer sufficiently challenging to teach broader technique. React must not derive that reason.

Action surfaces keep resulting time/cost primary. Detailed progression decomposition is secondary, touch/keyboard accessible, and never hover-only. Acceptance includes approximately 400 CSS px at 1.3× text scale with no horizontal overflow and no color-only state communication.

---

## 11. Validation and authoring lanes

Extend existing validators rather than creating parallel validation systems.

### Repository/static — `content-schema/validate.mjs`

Reject at least:

- unknown Skill references;
- unknown challenge profiles;
- malformed performance relation;
- practice with missing challenge profile;
- non-finite/`<= 0` practice quality;
- invalid per-Skill learning balance;
- baseline ceiling `<= 0` or `> 100`;
- invalid/non-finite rate or plateau snap;
- non-finite challenge thresholds;
- `zeroRelevanceAtOrAbove <= fullRelevanceAtOrBelow`;
- negative/non-finite relevance weights.

### Runtime/editable/import — `validateEditableContent()`

Enforce equivalent semantic and cross-reference rules.

### Runtime fail closed

- unknown/missing Skill relationship → no Skill effect/gain;
- malformed practice quality/relevance → zero gain;
- malformed competence → accepted Slice-4 safe read;
- malformed ceiling → authored baseline;
- relevance clamps `[0,1]`;
- performance competence clamps `0..100`;
- absent metadata never falls back to category/ID inference.

Implementation synchronizes `CONTENT_AUTHORING.md`, `docs/gameplay/skill.md`, relevant gameplay tables and current-state development documentation when those contracts change.

---

## 12. Balance seeds

These values are implementation-authoritative for Slice 5. Tuning-classified values remain provisional for later playtesting, but Agent 40 must not invent alternatives during implementation.

| Parameter | Value | Classification |
|---|---:|---|
| self-taught ceiling | `25` | provisional playtest seed |
| competence scale | `0..100` | canonical normalization/validation scale |
| base learning rate `R` | `3.5 / effective in-loop hour` | provisional |
| plateau snap | `0.05` | canonical finite-plateau rule |
| drill quality | `1.00` | provisional |
| sentry sword quality | `0.75` | provisional |
| full sentry relevance | `P <= 8` | provisional |
| zero sentry relevance | `P >= 24` | provisional |
| exact capability weight | `6` | provisional |
| Combat-group weight | `4` | provisional |
| Skill performance gain | `+0.01x / competence` | provisional |
| Skill speed cap | `1.75x` | implementation contract seed |
| Skill speed at ceiling 25 | `1.25x` | derived |
| Mastery × Skill combined cap | `8.0x` | provisional |
| exact Mastery max | unchanged `4x` | preserve |
| broad Combat max | unchanged `2x` | preserve |
| Mastery total cap | unchanged `6x` | preserve |

---

## 13. Required implementation acceptance

Agent 40 must add deterministic coverage and Agent 50 must independently verify at least:

### Skill learning

- positive fractional drill learning;
- positive sentry sword learning when `Q > 0`;
- diminishing gain at higher competence;
- exact snap to ceiling;
- exact zero post-plateau gain;
- competence above ceiling preserved with zero gain;
- no completion bonus;
- no overflow/banked XP/delayed payout.

### Practice sources

- drill teaches;
- sentry sword teaches;
- sentry evocation and slip-past do not;
- sword acquisition does not;
- wizard magical force/disruption does not;
- unrelated Combat fixture without metadata does not;
- source mapping remains explicit.

### Partial/failure/offline

- partial drill execution teaches;
- cancellation retains earned competence but does not newly reveal;
- later resolved positive practice can reveal;
- fatal sentry sword practice retains earned competence and may recognize;
- sentry remains offline-ineligible;
- safe drill offline learns only from actually simulated time and stops exactly at plateau.

### Challenge relevance / anti-farm

- early sentry `Q = 1`;
- increasing Skill/exact/Combat familiarity never increases `Q`;
- middle fixture gives `0 < Q < 1` and reduced gain;
- `P >= 24` gives literal `Q = 0`;
- exact Mastery may still grow at `Q = 0`;
- equipment sabotage and deliberate slow execution cannot restore relevance;
- death count does not directly affect `Q`;
- non-Swordsmanship Method switching cannot bypass relevance.

### Divergence and transfer

- exact grows while Skill does not from irrelevance;
- exact grows while Skill does not from plateau;
- Skill grows while exact is complete where `Q > 0`;
- both can grow;
- both can stop independently;
- a new/different relevant problem at exact `0` is faster with `S = 10` than `S = 0`;
- unrelated Methods get no Skill speed;
- `S = 25` yields `1.25x` Skill speed;
- Skill speed caps at `1.75x`;
- Mastery × Skill stacks multiplicatively and caps at `8x`;
- existing Mastery caps remain unchanged.

### Persistence / old saves

- competence, ceiling and known survive reset/save-load;
- missing ceiling → `25`;
- malformed ceiling → baseline;
- missing/malformed known → false;
- no historical conversion;
- positive old competence without known stays hidden until a new canonical recognition event;
- serialization round-trip preserves valid fractional competence/current ceiling/known.

### Knowledge / UX

- hidden before recognition;
- recognition reveals only legitimate Swordsmanship;
- no teacher/Method/attack/challenge-number leak;
- `Mastery` → `Learning` only at recognition;
- Skill and Mastery remain distinct;
- `✓ Fully familiar` remains exact-only;
- plateau and challenge-irrelevance feedback are truthful and distinct;
- resulting action time remains directly visible;
- 400 CSS px / 1.3× remains usable;
- required states are not color-only or hover-only.

### Validation

- unknown Skill relationship references fail both validation lanes;
- unknown challenge profiles fail;
- malformed performance/practice/balance/threshold/weight semantics fail;
- runtime malformed metadata fails closed;
- no category/ID inference fallback exists.

Required repository checks:

```text
npm run typecheck
npm run lint
npm run validate:content
npm test
npm run test:e2e
npm run build
```

Preserve all applicable lanes in `CI_CHECKS.md`. Passing checks is necessary but not sufficient; Agent 50 must also inspect player experience, persistence, knowledge boundaries and anti-farming behavior.

---

## 14. Smallest coherent implementation architecture

Use:

- merged Slice-4 `SkillDef`, content index, competence helpers and `skillAtLeast`;
- current `ActionMethod` for authored Skill relationships;
- current live action execution path for lived-time learning;
- current exact/broad Mastery helpers for challenge relevance;
- shared engine Skill helpers for competence, ceiling, known, gain, relevance and performance;
- data-driven Skill learning/challenge-profile balance;
- engine/model-derived learning/reason state;
- existing `MemoryView` evolved by presentation into `Learning` after disclosure.

Avoid:

- second progression engine;
- hidden Skill XP pool;
- React learning formulas;
- parallel sentry state;
- global Combat→Swordsmanship mapping;
- ID/category/animation inference;
- Story flags as the permanent Skill-known fact;
- new Method-discovery system;
- separate permanent Skills destination.

---

## 15. Explicit Slice-6 exclusions

Slice 5 must not implement or reveal:

- teacher-raised ceiling route;
- named teacher or teacher location;
- Bellhollow curriculum;
- lesson interaction or instruction scene;
- future lesson/tier structure;
- next ceiling value;
- second mundane Skill;
- Health, Hydration, Satiety or Survival drain;
- broader Bellhollow expansion;
- Routine Compression;
- new Method-discovery system.

Slice 6 owns the first actual instruction source that raises learning potential.

---

## 16. Resolved dependency and owner findings

### Slice 4 — resolved

- Agent 50 accepted `4191c70e78341fc20676901f87eff8812b8070de` with required CI green;
- PR #42 final head was `df65f52d728cc58978e718d870ee5190abd1d99c`;
- PR #42 merged as `86adac30edc5c777564ddfe5245fcf0ee10975e5`;
- Agent 00 checked the post-acceptance delta and merged contract;
- the delta is contract-preserving for Slice 5.

No unresolved Story finding.  
No unresolved Gameplay finding.  
No unresolved UX finding.  
No unresolved persistence/validation finding.

---

## 17. Final readiness statement

The prerequisite foundation is merged, Story/Gameplay/UX are reconciled, persistence and old-save semantics are explicit, validation/authoring rules are explicit, implementation-facing balance seeds are fixed for this slice, and required acceptance coverage is defined.

Agent 40 should not need to invent:

- Skill practice rules;
- learning math;
- plateau/no-overflow behavior;
- challenge relevance;
- Skill performance stacking;
- Skill recognition/disclosure;
- Story knowledge boundaries;
- persistent ceiling/known semantics;
- old-save behavior;
- validation rules;
- Learning/Mastery UX behavior;
- implementation-facing numbers.

Agent 40 must refresh current `main` and PR #41 before implementation and must not silently change these approved semantics while coding.

**SLICE 5 IMPLEMENTATION READY**
