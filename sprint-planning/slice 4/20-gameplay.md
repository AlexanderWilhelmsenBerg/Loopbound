# Slice 4 — Gameplay foundation readiness handoff

**Owner:** Agent 20 — Gameplay Mechanics & Balance  
**Implementation owner after planning acceptance:** Agent 40 — Coder / Implementation Owner  
**Independent implementation acceptance:** Agent 50 — Code Reviewer / Game Acceptance  
**Status:** **GAMEPLAY READY**  
**Scope:** Slice 4 — General Skill foundation only

This document is the binding Gameplay/data contract for the Slice-4 mundane Skill foundation. It establishes the smallest persistent and content-facing meaning required for formal Skills without pulling forward Slice-5 learning, plateaus, teachers, challenge relevance, transferable performance or balance effects.

## Review baseline

Reviewed exact repository state before finalizing this handoff:

- `main`: `0e7016e56741fac756507ded2b6db9b0309d0943`
- PR #39 — Slice 3 implementation exact HEAD: `e3f03f856c24563b07c1901c08cb86680fba0e86`
- PR #40 planning HEAD immediately before this Gameplay commit: `97e9f3e6ab7f8f700bb28dbff5b372a47ae76a78`

PR #39 was rechecked immediately before finalization. At that exact HEAD it still contains only the initial `docs/development-status.md` synchronization commit; the accepted finite exact-Mastery implementation has not yet changed runtime code. Slice 4 therefore plans against current post-Slice-2 runtime code plus the accepted Slice-3 contract in `slice planning/slice 3/gameplay.md` and must be rechecked against the eventual exact PR #39 implementation before Slice-4 implementation acceptance.

Reviewed relevant sources include:

- `AGENTS.md`;
- `.claude/agents/gameplay.md`;
- `plan.md`, especially Slices 3–6 and the settled Skill/Mastery/Method distinction;
- `sprint-planning/slice 4/README.md`;
- `sprint-planning/slice 4/00-input.md`;
- current Agent-30 handoff `sprint-planning/slice 4/30-ux.md`;
- `docs/gameplay/skill.md`;
- `CONTENT_AUTHORING.md`;
- `CI_CHECKS.md`;
- `src/model/types.ts`;
- `src/model/content.ts`;
- `src/engine/serialize.ts`;
- `src/engine/conditions.ts`;
- `src/engine/EventEngine.ts`;
- `src/engine/LoopManager.ts`;
- `src/engine/Game.ts`;
- `src/content/index.ts`;
- `content-schema/validate.mjs`;
- current serialization/content-validator coverage.

## Settled domain distinction

Slice 4 must preserve the already accepted separation:

- **Discovery / Knowledge** — whether the protagonist knows that something exists or understands a fact.
- **Skill** — broad transferable mundane competence across related problems.
- **Exact Mastery** — bounded familiarity with one exact task, route, encounter or problem.
- **Broad group Mastery** — modest execution familiarity shared across a broad activity family; it remains Mastery, not Skill.
- **Method** — a particular solution profile for a problem.
- **Magical Aptitude** — the existing seven-school magical progression domain; it is not mundane Skill.

A Skill definition existing in content does **not** mean the protagonist knows that Skill exists, has unlocked it, owns it, can train it, or has any competence in it.

## Skill-definition semantics

A `SkillDef` has only the following Gameplay-owned conceptual meaning in Slice 4.

### Required now

Every production Skill definition must have:

1. **Stable identity** — a unique persistent content ID suitable for save references and future content references. IDs are author-facing contracts and must not be throwaway/test names in production.
2. **Display name** — the canonical player-facing name for later use once the Skill becomes legitimately visible.
3. **Description/domain statement** — a short definition of the broad transferable competence represented by the Skill. It must be sufficient for authors/reviewers to distinguish the Skill from exact Mastery, broad group Mastery, Methods and magical Aptitude.

The exact TypeScript/interface organization is Agent 40's implementation decision. Gameplay owns the above semantics, not a specific field layout beyond needing those concepts to exist in authored content.

### Not required in Slice 4

Do **not** add the following merely for anticipated future use:

- category hierarchies;
- tags;
- parent/child Skill trees;
- rate classes;
- difficulty classes;
- practice quality;
- challenge relevance;
- current/self-taught ceiling;
- maximum ceiling;
- teacher/curriculum identifiers;
- prerequisite graphs;
- action-performance coefficients;
- authored starting competence;
- Skill XP pools;
- level labels/ranks;
- discovery/visibility flags inside `SkillDef`.

Those fields require actual Slice-5+ behavior before they earn a place in the data model.

### Starting competence

Production Skill definitions do **not** author starting competence in Slice 4.

Fresh player competence is `0` for every defined mundane Skill. Any future non-zero starting competence would be a Gameplay rule requiring explicit approval; it must not be inferred from content, story, Mastery, Aptitude, flags or existing progress.

### Learning-ceiling metadata

Learning ceilings/current curriculum state do **not** belong in Slice 4.

The Slice-4 foundation stores competence only. Slice 5 owns the first applied learning/plateau model and is the earliest slice that should establish ceiling representation. Do not add dormant ceiling fields with guessed defaults now.

## Persistent Skill-state semantics

Slice 4 introduces one persistent mechanical fact per Skill:

> **competence** — a finite, non-negative numeric measure of broad transferable mundane ability.

Gameplay semantics:

- competence supports fractional values; it is not restricted to whole levels;
- `0` is the universal default;
- negative values are invalid;
- non-finite values (`NaN`, `Infinity`, `-Infinity`) are invalid and must never survive validated authoring/state mutation;
- Slice 4 defines no maximum competence and no learning ceiling;
- competence survives normal loop reset because Skill is persistent progression;
- competence has **no current effect on action time, success, risk, exact Mastery, broad Mastery, Survival, Method availability or magical Aptitude**.

Agent 40 may choose a sparse or eagerly populated state representation. The binding semantic rule is:

> A missing Skill-state entry and an explicit competence value of `0` both resolve mechanically to competence `0` in Slice 4.

This allows old saves to acquire a valid empty state without materializing a giant catalogue of zero entries.

### Zero does not mean “known but untrained”

`0` means only **zero competence**.

It does not mean:

- known;
- discovered;
- unlocked;
- trainable;
- visible;
- owned.

Likewise, absence of an entry does not mean “undiscovered.” Discovery/Knowledge remains a separate domain.

### Definition existence and player knowledge are distinct

Definition existence is a content fact.

Player knowledge/visibility is a separate gameplay fact that Slice 4 does not newly model. Existing flags/journal/discovery primitives may later participate in an accepted knowledge rule, but Slice 4 must not invent a generic “known Skill” bit simply because Skill definitions now exist.

No Skill catalogue should become player-visible from persistence alone; this aligns with the accepted Agent-30 Slice-4 UX contract.

## Old-save migration and repair meaning

The binding old-save rule is:

> Existing saves receive valid empty/zero mundane Skill state. Nothing historical is converted into Skill competence.

Specifically, migration/`repair()` must not infer or seed mundane Skill competence from:

- exact task Mastery;
- local route/travel familiarity;
- broad group Mastery;
- legacy repetition counters;
- magical Aptitude level/XP/study time;
- exploration percentages;
- journal topics;
- persistent flags;
- loop-local flags;
- action completion/history;
- region unlocks;
- recipes;
- achievements;
- story progress;
- prior sentry victories;
- any other existing progress ledger.

Historical data keeps the meaning it originally had. No hidden conversion table is permitted.

An old save lacking every Slice-4 Skill field must deserialize successfully, resolve every defined Skill to competence `0`, preserve all pre-existing progress unchanged, and serialize again without inventing non-zero Skill competence.

A save containing malformed Skill competence must be repaired/handled safely according to the repository's existing save-compatibility philosophy. The player must never receive a mechanical advantage from `NaN`, infinity, negative competence or malformed non-numeric data. Agent 40 owns the concrete repair organization; Gameplay requires a safe finite non-negative result, with `0` as the fallback where no valid competence exists.

## Skill conditions required in Slice 4

Slice 4 needs exactly one new runtime Skill condition concept:

> **Skill competence at least N** for a referenced Skill definition.

Recommended authoring spelling is `skillAtLeast`, but exact naming/TypeScript shape is implementation-owned if Agent 00/40 have a concrete repository-consistency reason to choose otherwise.

Semantic contract:

- references one valid authored Skill ID;
- compares persistent competence against a finite threshold;
- threshold must be strictly greater than `0` in Slice 4;
- missing/zero state evaluates as competence `0`;
- the condition must be reusable anywhere the existing generic `Condition` system is legitimately consumed;
- it is a pure gate and must not mutate Skill state.

The strictly-positive threshold is intentional. A threshold of `0` would be a tautological pseudo-“Skill exists” test and would encourage authors to misuse runtime state to query content-definition existence.

### No “Skill known/exists” condition yet

Do **not** add a runtime `skillKnown`, `skillExists` or equivalent condition in Slice 4.

- Whether a Skill definition exists is statically validated content, not a player-state gate.
- Whether the protagonist knows about a Skill is Discovery/Knowledge and has no new generic Skill-knowledge rule in this slice.

If later content needs a genuine knowledge gate, that rule belongs to the slice that defines how mundane Skill discovery/learning becomes player-meaningful.

## Skill effects required in Slice 4

No Skill-mutating production content effect is required or approved in Slice 4.

In particular, do **not** add production effects such as:

- grant Skill XP;
- add Skill competence;
- set Skill competence;
- raise Skill ceiling;
- unlock curriculum;
- discover all Skills;
- convert Mastery into Skill.

Why: Slice 4 deliberately has no production earning route. Adding a generic competence-granting effect now would create an accidental alternate earning system before Slice 5 defines learning quality, ceilings, overflow rules and challenge relevance.

The plan phrase “conditions/effects/validation/repair defaults needed for Skill references” does not require a dormant mutation primitive when no accepted gameplay uses it. For Slice 4, the required content-facing reference primitive is the competence condition; Skill mutation should be exercised in tests through explicit test-state setup/helpers rather than a production content effect.

If a later accepted slice genuinely needs a content effect for instruction or scripted state transitions, that effect must be designed against the then-current learning contract rather than retrofitted from an unrestricted Slice-4 setter.

## Production-definition decision

**Choose option 1: author one real future production Skill, `swordsmanship`, with no production earning route.**

This is preferable to a test-only catalogue because it proves the production content-loading, indexing, validation and persistence-reference path against a stable ID that the accepted design already intends to use.

### Meaning of `swordsmanship` in Slice 4

Its existence means only:

- the game formally recognizes **Swordsmanship** as a mundane Skill domain;
- it has a stable production ID;
- authored content can validly reference that definition through the foundation condition system;
- persistent state can represent Swordsmanship competence without conflating it with Mastery or Aptitude;
- future Slice-5+ work has a stable real definition to build on.

Its existence does **not** mean:

- the protagonist knows the term/discipline;
- the Skill is visible in normal UI;
- fighting the sentry grants Swordsmanship;
- any current action grants Swordsmanship;
- current Combat group Mastery becomes Swordsmanship;
- `rep_swordplay` becomes Swordsmanship;
- magical Aptitude contributes to Swordsmanship;
- Swordsmanship affects time, success, damage, risk, Survival or any Method;
- Swordsmanship has a self-taught ceiling;
- a teacher or curriculum exists;
- any story content changes.

Fresh and repaired saves therefore resolve `swordsmanship` competence to `0`, and Agent 30's contract requires that zero/unearnable definition to remain hidden from normal player-facing UI.

Do not create production `test_skill`, `dummy_skill`, `generic_skill` or other disposable persisted identifiers.

## Gameplay/balance invariance

Slice 4 is intentionally balance-neutral.

With identical pre-Slice-4 player state and authored content behavior, introducing Skill definitions/state must produce identical current gameplay outcomes.

A Skill definition or competence value must not yet:

- change action duration;
- change travel duration;
- increase success chance;
- reduce danger/risk;
- change resources gained/spent;
- change doom-clock behavior;
- alter exact Mastery gain or endpoint;
- alter broad group Mastery gain or benefit;
- alter Survival;
- alter magical Aptitude gain/level/time compression;
- reveal Discovery/Knowledge;
- unlock or hide a Method;
- change current story/event outcomes unless a deliberately authored Slice-4 `skillAtLeast` condition is used in a test/fixture to prove the primitive.

No shipped current action/event should acquire a Swordsmanship gate in Slice 4 merely to demonstrate the condition. Production behavior should remain unchanged.

## Validation requirements

Static/runtime validation must make invalid Skill content fail clearly rather than silently degrading into a different progression domain.

### Definitions

Reject at minimum:

- duplicate Skill IDs within or across loaded packs;
- empty/malformed Skill IDs under the repository's normal ID rules;
- missing/invalid display name;
- missing/invalid description/domain text;
- a definition shape containing malformed competence/starting-competence data if implementation exposes such a field despite this contract; the preferred implementation is not to expose that field at all.

### References

For every Slice-4 Skill condition reference:

- referenced Skill ID must resolve to a defined Skill;
- missing/unknown Skill IDs are validation errors;
- threshold must be numeric, finite and strictly greater than `0`;
- malformed/non-numeric/non-finite/zero/negative thresholds are validation errors.

Runtime generic-condition handling should fail closed for malformed/unresolved input rather than accidentally passing a gate, while repository-authored content must be rejected before shipping.

### Persistent values

Persistent competence is valid only when finite and non-negative.

- missing state resolves to `0`;
- malformed values must not propagate into gameplay calculations;
- old-save repair must not invent positive values;
- serialization round-trip must preserve valid competence exactly within the chosen numeric representation.

### Content indexing/resolution

The resolved content index must have one authoritative Skill definition per ID. Runtime overrides/import/export/content tooling must not silently drop Skill definitions or Skill condition references.

Agent 40 owns whether this is implemented through a `Record`, map builder, generic duplicate checker, schema helper or another existing pattern.

## Slice-3 compatibility

Slice 4 remains a separate progression domain from PR #39's finite exact-Mastery endpoint.

Skill state and Skill conditions must **not** depend on or derive from:

- `hardCapReps`;
- effective exact reps;
- exact-completion booleans;
- `✓ Fully familiar` presentation;
- sentry exact familiarity completion;
- local-route familiarity completion;
- MapView hidden-Method truthfulness work.

Conversely, adding Skill state must not alter Slice-3 exact-Mastery math, cap behavior, broad-group independence or completion observability.

A future player may be fully familiar with one exact sentry while still having low Swordsmanship, or have higher Swordsmanship while having zero exact familiarity with a new opponent. Slice 4 must preserve the ability to represent that divergence even though it does not yet apply Skill to performance.

### Dependency on PR #39

At final planning recheck PR #39 had not yet implemented runtime changes, so no concrete Slice-3 code contradicts this contract.

Before Slice-4 implementation is merged/accepted, Agent 40/50 must rebase/reconcile against the actual accepted Slice-3 implementation and prove that:

- Skill persistence additions do not damage Slice-3 save repair/serialization;
- Skill conditions do not reuse or reinterpret exact-Mastery helpers;
- any content-index changes preserve Slice-3 balance/config content;
- Slice-3 tests remain green;
- no Skill UI work overwrites or reinterprets `✓ Fully familiar`.

## Required Gameplay acceptance scenarios

Agent 40 must later prove at minimum the following.

### 1. Fresh state

Given production content containing `swordsmanship`, a fresh game has mechanically resolved Swordsmanship competence `0`.

Prove that merely defining the Skill changes no existing action/travel/story/balance outcome.

### 2. Old save with no Skill fields

Deserialize a representative pre-Slice-4 save containing meaningful Mastery, Aptitude, flags/progress and loop state but no Skill field.

Prove:

- load succeeds;
- Swordsmanship resolves to `0`;
- existing progress is unchanged;
- no positive Skill competence is inferred;
- save remains playable.

### 3. Valid Skill reference

Use a fixture/test content reference to a defined Skill with `Skill competence at least N`.

Prove it is false below `N`, true at `N`, true above `N`, and resolves missing Skill state as `0`.

This test may set state directly/test-helper style; it must not require a production earning effect.

### 4. Invalid Skill reference

Author a condition referencing an undefined Skill ID and prove repository validation rejects it with a useful error.

Also reject malformed competence thresholds.

### 5. Persistence across reset

Set a non-zero valid Skill competence in test state, perform an ordinary loop reset through the real reset path, and prove competence survives unchanged while loop-local state resets normally.

This is a persistence-semantic test, not authorization for a production earning route.

### 6. Serialization round-trip

Round-trip a valid non-zero fractional Skill competence through the normal save serializer/deserializer and prove the value is preserved and the restored state remains operational.

Also prove a save lacking the new field repairs to zero successfully.

### 7. No Mastery conversion

Create/load state with high exact task Mastery, high route familiarity and high broad Combat/Travel group Mastery while Skill state is absent.

Prove Swordsmanship remains `0`.

### 8. No Aptitude conversion

Create/load state with high magical Aptitude levels/XP across one or more schools while Skill state is absent.

Prove Swordsmanship remains `0`.

### 9. No inference from other history

Create/load state with relevant flags, exploration progress, sentry completion/history, achievements or story progress and absent Skill state.

Prove Swordsmanship remains `0`.

### 10. No current performance/balance change

For representative shipped action and travel paths, compare outcomes before/after the Skill foundation with Swordsmanship at `0` and with an artificially non-zero test competence.

Until Slice 5 applies Skill, both must produce identical:

- current execution timing;
- exact/broad Mastery behavior;
- resource effects;
- Aptitude behavior;
- story availability except where a deliberately synthetic Skill condition is under test.

A non-zero Skill value being inert is an intentional Slice-4 acceptance property.

### 11. Production definition is hidden/non-earning

Because this contract chooses real production `swordsmanship`, prove there is no shipped production action/event/study path that mutates Swordsmanship competence in Slice 4.

Per Agent 30's accepted UX contract, also retain the UI regression proving that the default-zero/unearnable production Skill is not exposed in normal player-facing UI.

### 12. Duplicate-definition validation

Create a fixture with duplicate Skill IDs across the content set and prove validation rejects it rather than allowing last-write-wins behavior.

### 13. Malformed persisted competence

Exercise representative malformed imported values (negative, non-finite/non-numeric as applicable to parsed save data) and prove repair produces safe finite non-negative state without granting positive competence.

## Explicit non-goals

Slice 4 does **not** implement or decide:

- normal action Skill earning;
- sentry Swordsmanship farming behavior;
- Skill practice rewards;
- Skill XP;
- learning-rate classes;
- diminishing learning math;
- self-taught plateaus;
- current learning ceilings;
- teacher-raised ceilings;
- curriculum state;
- instruction quality;
- challenge relevance;
- anti-farming rules beyond preserving current behavior;
- Skill→performance formulas;
- Skill→time/success/risk effects;
- Skill interaction with exact-Mastery caps;
- Skill interaction with broad Mastery benefit;
- Survival interaction;
- Method availability from Skill;
- new Methods;
- sentry content redesign;
- new story content;
- full Learning UI;
- a new Skills tab;
- a generic “Skill known” system;
- Mastery→Skill conversion;
- Aptitude→Skill conversion;
- flags/progress/history→Skill conversion.

Those belong to Slice 5+ or another explicitly accepted later contract.

## Gameplay decision / strategic impact

Slice 4 intentionally creates **no new player decision yet**. It is infrastructure for a later decision-rich learning loop.

That is acceptable because the slice's value is architectural correctness: it creates a clean persistent progression domain that later mechanics can use without retroactively reinterpreting Mastery/Aptitude or contaminating current balance.

The first actual player tradeoffs — spending loop time practicing, choosing a challenge, seeking instruction, deciding whether plateaued practice is worth continuing — belong to Slice 5+.

There is therefore no doom-clock budget change to tune in Slice 4: the new foundation consumes **0 in-loop seconds** and changes **0% of the 172,800-second baseline loop budget**.

## Dominant/dominated-strategy check

Because the foundation has no production earning or performance effect, it must create neither a dominant nor dominated gameplay strategy in Slice 4.

Any implementation that makes “grind the sentry for Swordsmanship,” “seek a hidden Skill stat,” or “raise a zero Skill through some generic grant effect” possible has accidentally pulled Slice-5 gameplay into Slice 4 and fails this contract.

## Cross-discipline alignment

Agent 30's current `30-ux.md` is compatible with this Gameplay contract:

- production `swordsmanship` may exist while hidden;
- zero/default competence does not imply discovery;
- no new primary Skill/Learning UI appears;
- current Mastery and magical Schools remain distinct;
- future Learning presentation can later expose Skill/Mastery divergence once gameplay makes it meaningful.

No Story input is required for Slice 4 because `swordsmanship` is a mechanical domain definition only and this slice adds no teacher, dialogue, narrative reveal or story gate.

## Genuine unresolved cross-discipline questions

None that require Agent 40 to invent Gameplay behavior.

Agent 00 should explicitly reconcile one wording point from the high-level plan: although Slice 4 says “conditions/effects ... needed for Skill references,” this Gameplay review finds **no Skill-mutating production effect is needed or safe before Slice 5**. The foundation is complete with a validated competence condition plus persistent state; test setup can mutate state directly. If Agent 00 believes an effect is architecturally mandatory despite having no accepted production semantic, that is a cross-discipline scope conflict and must be resolved before implementation rather than delegated to Agent 40.

## Final readiness

Agent 40 can implement the Slice-4 Gameplay/data foundation without inventing a Skill rule if Agent 00 integrates this handoff with the accepted UX handoff and preserves the no-mutation-effect boundary above.

**GAMEPLAY READY**