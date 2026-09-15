# Slice 4 — General Skill foundation integration contract

**Owner:** Agent 00 — Planner / Game Director  
**Implementation owner:** Agent 40 — Coder / Implementation Owner  
**Independent acceptance:** Agent 50 — Code Reviewer / Acceptance  
**Scope:** final planning integration only; no Slice-4 implementation is authorized on PR #40

## Verdict

**SLICE 4 IMPLEMENTATION READY**

Agent 20 is **GAMEPLAY READY** and Agent 30 is **UX READY**. Their contracts are compatible with each other and with the actual merged Slice-3 implementation. This document resolves the remaining cross-discipline wording and architecture choices so Agent 40 does not need to invent gameplay rules, persistence semantics, Skill/Knowledge semantics, UX visibility policy, validation behavior, or content-authoring rules.

## Exact reviewed repository state

Final integration reviewed:

- `main`: `5e3d5cdfa6ee85973fe8d7316c9c1043a6634c1d`
- merged Slice-3 implementation PR #39 accepted implementation HEAD: `5f3c836a089c524e369ea9b899f05dfa5b3c85dd`
- PR #40 branch immediately after reconciling current `main`, before this integration commit: `a72a0b372735d2ce204a98fb59c4294c1b15b270`
- planning branch: `planning/slice-4-readiness`

PR #40 originally targeted the pre-Slice-3 runtime baseline. Before this review, current `main` was brought into the planning branch using the normal PR branch update path. The resulting merge/reconciliation was clean. The actual merged Slice-3 code, tests, persistence behavior, content validation, runtime override validation and UI were then re-reviewed rather than assuming the pre-implementation plan landed unchanged.

## Sources reconciled

This integration is based on the current repository and the complete Slice-4 workspace, including:

- `AGENTS.md`;
- `plan.md`;
- `docs/development-status.md`;
- `CONTENT_AUTHORING.md`;
- `CI_CHECKS.md`;
- `.claude/agents/planner.md`;
- `.claude/agents/gameplay.md`;
- `.claude/agents/designer.md`;
- `.claude/agents/coder.md`;
- `.claude/agents/code-reviewer.md`;
- `docs/gameplay/skill.md`;
- `docs/gameplay/combined_Task.md`;
- `docs/gameplay/gameplay-tables.md`;
- all files under `sprint-planning/slice 4/`;
- current model/content types, save repair/serialization, generic conditions, content loading/indexing, runtime overrides and repository validator;
- merged Slice-3 exact-Mastery helpers and acceptance tests;
- current `MemoryView`, Content Studio behavior and 400 CSS px / 1.3× browser regression coverage.

Repository state outranks the older SHAs recorded in the specialist handoffs.

---

# 1. Integrated system boundary

Slice 4 must preserve these separate concepts:

- **Discovery / Knowledge** — what the protagonist knows exists or understands as a fact;
- **Skill** — broad transferable mundane competence;
- **exact Mastery** — bounded retained familiarity with one exact task, route, encounter or problem;
- **broad group Mastery** — modest shared execution familiarity across a broad activity family; it remains Mastery;
- **Method** — one particular solution profile for a problem;
- **magical Aptitude** — the existing seven-school magical progression domain.

There is no conversion path implied between these systems.

A Skill definition existing in authored content is a repository/content fact only. It does not mean the protagonist knows the Skill exists, has discovered it, can train it, owns it, or should see it in the UI.

Slice 4 is foundation work. It creates no new player decision, no new loop-time cost and no new balance effect.

---

# 2. Production Skill definition contract

## Decision: author one real production Skill

Slice 4 **must author one real future production Skill definition**:

- ID: `swordsmanship`
- player-facing name: `Swordsmanship`
- description/domain: a short author-facing/player-facing definition of broad transferable mundane sword-fighting competence, sufficient to distinguish it from exact sentry familiarity, broad Combat Mastery, a particular Method, and magical Aptitude.

The exact final description wording is an implementation/content-authoring detail, but it must describe the competence domain rather than a reward source or progression formula.

Do not create a production `test_skill`, `dummy_skill`, `generic_skill`, or any other disposable persisted identifier.

## `SkillDef` minimum shape

The Slice-4 content primitive contains only:

1. stable unique ID;
2. display name;
3. description/domain text.

Do not add dormant future fields for:

- starting competence;
- Skill XP;
- learning rate;
- difficulty/challenge relevance;
- tags/category trees;
- prerequisites;
- self-taught/current/max ceilings;
- teachers or curriculum;
- performance coefficients;
- ranks/levels;
- discovery/visibility state.

Those require later accepted mechanics.

## Content ownership/location

`SkillDef` is ordinary validated game content, not balance configuration, save data, UI state or an engine hard-code.

Extend the existing content-pack/content-index pipeline with Skills rather than creating a parallel registry. A production definition such as `swordsmanship` belongs in normal repository-authored content (the shared/core content domain is appropriate for this first cross-cutting Skill). Do not make `src/content/index.ts` runtime mutation the primary source of Skill truth.

The runtime `ContentIndex` must expose one indexed Skill definition per Skill ID, using the same fail-loudly duplicate philosophy as actions/resources/regions/etc.

---

# 3. Persistent Skill-state contract

## Mechanical meaning

Each Skill has one persistent Slice-4 value:

> **competence** — a finite, non-negative, fractional-capable numeric measure of broad transferable mundane ability.

Rules:

- default is `0`;
- missing state and explicit `0` are mechanically equivalent;
- valid fractional values are allowed and must round-trip;
- negative values are invalid;
- non-numeric and non-finite values are invalid;
- Slice 4 defines no maximum and no learning ceiling;
- competence survives ordinary loop reset;
- competence is mechanically inert except when explicitly read by a synthetic/test `skillAtLeast` condition.

`0` means only zero competence. It does **not** mean known, discovered, unlocked, trainable, visible or owned.

## Smallest compatible storage architecture

Use the existing persistent numeric progression shelf rather than adding another top-level save subsystem merely for one number-per-Skill.

The current architecture explicitly provides `PersistentProgress.progress: Record<string, number>` as the generic persistent numeric ledger intended for later systems including Skills. Slice 4 should therefore store Skill competence there under a stable Skill-specific namespace. A helper/key function should own the representation (for example a `skill_<skillId>` key) so engine/content callers do not manually construct storage keys.

The precise helper/function names remain Agent-40-owned. The semantic contract is not optional: Skill values remain distinct from Mastery ledgers and Aptitude even if they share the generic persistent numeric shelf.

Do **not** store Skill competence in:

- `muscleMemory.lifetimeReps`;
- `repsThisLoop`;
- Aptitude records;
- loop-local state;
- flags/journal/Knowledge;
- an exact-Mastery completion flag.

## Zero materialization

Zero entries do **not** need to be materialized for every authored Skill. A fresh/old save may contain no Skill key at all and still resolve `swordsmanship` to competence `0`.

This sparse behavior is preferred because it avoids save churn and authored-catalogue-sized zero maps.

---

# 4. Old-save, migration and repair contract

## No historical conversion

This is load-bearing:

> An old save receives valid zero/empty Skill state. No historical progression is converted into positive Skill competence.

Never seed Skill competence from:

- exact task Mastery;
- local route/travel familiarity;
- broad Mastery groups;
- `rep_swordplay` or other legacy repetition counters;
- magical Aptitude level, XP or study time;
- exploration/route familiarity;
- journal/Knowledge;
- persistent or loop flags;
- story state;
- sentry victories/history;
- achievements;
- recipes;
- unlocked regions;
- action history/completion;
- any other existing progress source.

Historical data keeps the meaning it had when earned.

## Migration/default behavior

Because the approved smallest representation reuses the existing `persistent.progress` shelf, an old save does not require eager creation of a new top-level Skill field or a catalogue of zero entries. Existing `repair()` already restores a missing/null `progress` object; Slice 4 must extend the safe access/repair path for Skill values themselves.

A save with no Skill key must:

- deserialize successfully;
- resolve every defined Skill to `0`;
- preserve all existing Mastery/Aptitude/Knowledge/story data unchanged;
- serialize again without manufacturing positive Skill competence.

A save version bump is not required merely because a new namespaced key may appear in an already-compatible numeric progress ledger. If implementation discovers a concrete format reason that does require a migration/version increment, Agent 40 must keep the same semantics above rather than using migration as a conversion opportunity.

## Malformed persisted competence

For a Skill competence entry:

- finite number `>= 0`: preserve exactly;
- missing: resolve to `0`;
- negative: repair/fallback to `0`;
- `null`, string, object or other non-number: repair/fallback to `0`;
- non-finite numeric value reaching in-memory repair: repair/fallback to `0`.

Repair must never turn malformed input into a positive value.

Implementation may normalize an invalid/zero key to explicit `0` or remove it and rely on the missing-is-zero rule. Sparse removal is preferred, but both are mechanically equivalent.

Valid fractional competence must survive normal serialization/deserialization unchanged.

---

# 5. Learning ceilings boundary

Learning ceilings, curriculum state and teacher-raised potential are **not part of Slice 4**.

Do not add placeholder/current/max/self-taught ceiling fields. Slice 5 is the earliest slice that owns applied learning and plateau representation; Slice 6 owns the first teacher-raised ceiling vertical slice.

This avoids freezing a storage shape before the actual learning semantics exist.

---

# 6. Condition/effect adjudication

## Required condition

Slice 4 adds exactly one new Skill condition concept:

`skillAtLeast`

Semantics:

- references one valid authored Skill ID;
- contains a numeric competence threshold;
- threshold must be finite and **strictly greater than zero**;
- reads persistent Skill competence;
- missing Skill state resolves to zero;
- evaluates false below threshold, true at threshold and above;
- is pure and does not mutate state;
- is usable anywhere the existing generic `Condition` union/evaluator is legitimately consumed.

There is no `skillKnown`, `skillExists`, `skillUnlocked` or equivalent condition in Slice 4. Definition existence is content validation. Protagonist knowledge remains a separate domain.

## No Skill mutation effect in Slice 4

The phrase in `plan.md` saying Slice 4 adds “conditions/effects/validation/repair defaults needed for Skill references” is hereby adjudicated:

> **No Skill-mutating production effect is required or approved in Slice 4.**

The accepted Slice-4 contract is satisfied by formal definitions, persistent state, safe access/repair, validated Skill references and the `skillAtLeast` condition.

Do not add:

- grant Skill XP;
- add competence;
- set competence;
- raise ceiling;
- unlock curriculum;
- convert Mastery/Aptitude/history into Skill.

Tests may directly establish competence through test state/helpers. A generic setter/grant effect would create an accidental earning path before Slice 5 defines applied-learning quality, ceilings, overflow and challenge relevance.

If a later slice needs an instruction/script effect, it must be designed against that later learning contract.

---

# 7. Production Swordsmanship behavior in Slice 4

The production `swordsmanship` definition exists to prove the real content/index/reference/persistence pipeline against a stable future ID.

It has **no production earning route** in Slice 4.

Specifically:

- fighting the sentry does not grant Swordsmanship;
- `rep_swordplay` is not Swordsmanship;
- broad Combat Mastery is not Swordsmanship;
- exact sentry Mastery is not Swordsmanship;
- Aptitude does not contribute to Swordsmanship;
- no action, event, study path, dialogue or story content mutates Swordsmanship competence;
- no current action or Method is gated by production Swordsmanship merely to demonstrate the new condition.

Fresh and repaired saves resolve it to zero.

---

# 8. UX visibility contract

Slice 4 adds **no new normal player-facing Skill UI**.

A production `swordsmanship` definition at zero/unearnable competence remains completely hidden because definition existence is not protagonist knowledge and the player has no meaningful interaction with the system yet.

Preserve all of the following:

- no `Skills` primary tab;
- no premature `Learning` tab;
- no empty Skills card/section;
- no `Swordsmanship — 0` row;
- no disabled/locked/“Coming later” placeholder;
- no authored Skill count or silhouettes;
- no Skills inside Seven Schools;
- no magical Aptitude renaming;
- no broad Mastery relabeling as Skill.

Current `MemoryView` remains the player-facing **Mastery** destination.

Slice-3 `✓ Fully familiar` remains unchanged in meaning and presentation. It means the exact task/local-route familiarity endpoint has been reached; it is not Skill completion and must not be repurposed as such.

Future architecture must remain able to represent independently:

- exact task fully familiar while Skill still improves;
- Skill plateaued while exact Mastery still improves;
- both progressing independently.

Slice 4 does not render those future combinations yet.

---

# 9. Actual merged Slice-3 compatibility finding

The merged Slice-3 implementation does **not** require changing the specialist Slice-4 gameplay or UX contracts.

The implementation introduced/confirmed:

- `ExactMasteryCurveConfig.hardCapReps` for exact task/local-route curves only;
- authoritative `effectiveExactReps`, `exactPracticeReps`, `exactFamiliarityComplete` and `clampExactPracticeGain` helpers;
- clamped exact practice while broad Mastery continues independently;
- over-cap historical exact raw ledgers round-trip unchanged while resolving mechanically at the endpoint;
- matching repository/static and editable/runtime validation for the exact hard cap;
- Content Studio exact-curve simulation consistency;
- `MemoryView` textual `✓ Fully familiar` presentation;
- narrow-screen wrapping and non-color-only completion communication;
- MapView hidden-Method/category truthfulness repair.

Slice 4 must not:

- reuse `hardCapReps` for Skill;
- derive Skill from exact reps/effective reps;
- derive Skill from broad reps;
- reinterpret `exactFamiliarityComplete` as Skill state;
- persist a Skill “complete” bit from `✓ Fully familiar`;
- alter exact/broad Mastery calculations;
- alter route familiarity;
- reveal hidden Methods/routes/Knowledge;
- damage over-cap old-save compatibility.

No Slice-3 code creates an implementation blocker for this foundation.

---

# 10. Content indexing, import/export and authoring contract

## Model/index

Extend the existing content model rather than creating a second schema system:

- add `SkillDef` to the normal content type layer;
- allow content packs to author Skill definitions;
- add indexed Skills to `ContentIndex`;
- use the existing content-loader duplicate/fail-loudly pattern;
- preserve Skills and `skillAtLeast` conditions through resolved-content clone/import/export/browser override workflows.

## Duplicate behavior

Duplicate Skill IDs within/across loaded packs must be rejected. Do not permit last-write-wins behavior.

## Undefined references

Every authored `skillAtLeast` reference must point to a defined Skill ID. Unknown IDs are validation errors, not a condition that quietly reads zero and ships unnoticed.

The runtime evaluator itself should still fail closed if malformed/unvalidated input reaches it.

## Runtime override/import/export

`cloneContent`, browser-local overrides, Content Studio resolved JSON import/export, and `validateEditableContent()` must retain the Skill catalogue and Skill conditions. An imported resolved document must not silently discard new Skill content.

No special player save behavior is tied to content override presence: content overrides change content; competence remains save state.

---

# 11. Validation lanes

Do not create an unnecessary parallel schema stack. Extend the two existing validation lanes plus resolved-content tests.

## A. Repository-authored raw content — `content-schema/validate.mjs`

Must reject at least:

- duplicate Skill IDs across repository packs;
- malformed/empty Skill ID;
- missing/blank/non-string display name;
- missing/blank/non-string description/domain;
- unknown Skill referenced by any `skillAtLeast` condition;
- non-numeric threshold;
- non-finite threshold;
- zero threshold;
- negative threshold.

Use the validator's existing condition traversal and cross-pack reference pattern instead of a detached Skill-only validator.

## B. Resolved/editable/imported content — `validateEditableContent()`

Must validate the resolved Skill catalogue and every reachable `skillAtLeast` condition used by the runtime/editor path:

- Skills object exists in resolved content;
- key/ID agreement where the index representation uses keyed records;
- valid ID/name/description/domain shape;
- referenced Skill exists;
- threshold is finite and strictly greater than zero.

This lane is essential because Content Studio/browser overrides/imported resolved JSON can bypass raw pack validation.

## C. Repository resolved-content semantics/tests

`buildContentIndex()`/repository semantic validation and tests must prove:

- Skills are indexed rather than silently omitted;
- duplicates fail loudly;
- production `swordsmanship` survives composition;
- no generated/load-time patch accidentally overwrites or mutates Skill truth;
- Skill additions do not disturb existing balance/Mastery content.

## D. Persisted state validation/repair

Save repair/helper access must ensure malformed Skill competence cannot propagate as negative, non-numeric or non-finite mechanical state. This is save compatibility, not content validation.

---

# 12. Balance invariance

Slice 4 must not change current production behavior for:

- action duration;
- travel duration;
- action success/reliability;
- risk/danger;
- resources gained/spent;
- catastrophe/loop timing;
- exact Mastery gain, endpoint or speed;
- broad Mastery gain or speed;
- magical Aptitude;
- Survival;
- current Method visibility/availability;
- Discovery/Knowledge visibility;
- current story outcomes.

Artificially setting Swordsmanship to a valid non-zero value in a test must still leave all current gameplay mechanically identical unless the test is explicitly evaluating a synthetic `skillAtLeast` condition.

---

# 13. Required implementation acceptance tests

Agent 40 must add/update coverage so Agent 50 can independently verify all of the following.

1. **Fresh state:** production `swordsmanship` resolves to competence `0`.
2. **Old save:** a representative pre-Slice-4 save with no Skill state loads successfully and resolves Swordsmanship to zero.
3. **No Mastery conversion:** high exact task Mastery, local route familiarity and broad Combat/Travel Mastery do not seed Swordsmanship.
4. **No Aptitude conversion:** high magical Aptitude does not seed Swordsmanship.
5. **No history conversion:** flags, exploration, journal, achievements, region unlocks, sentry/story history or other progress do not seed Swordsmanship.
6. **Reset persistence:** an artificially established valid non-zero Skill competence survives the real normal loop-reset path unchanged while loop-local state resets.
7. **Fractional serialization:** a valid fractional competence round-trips through the normal serializer/deserializer unchanged.
8. **Malformed repair:** representative negative/non-number/null/non-finite in-memory malformed values repair/fallback safely to zero and never grant positive competence.
9. **Condition semantics:** defined `skillAtLeast` is false below `N`, true at `N`, true above `N`, and missing state reads as zero.
10. **Undefined Skill reference:** repository validation rejects a `skillAtLeast` condition referencing an undefined Skill.
11. **Invalid thresholds:** repository and editable-content validation reject non-number, non-finite, zero and negative thresholds.
12. **Duplicate definition:** duplicate Skill IDs are rejected rather than overwritten.
13. **Malformed Skill definition:** malformed ID, missing/blank name and missing/blank description/domain are rejected.
14. **Runtime/editable round-trip:** Skills and Skill conditions survive resolved-content cloning/import/export/override validation as applicable to existing Content Studio tests.
15. **No production earning path:** repository/content inspection test proves no shipped action/event/study/effect path mutates Swordsmanship competence.
16. **Mechanical inertness:** representative current action/travel/Mastery/Aptitude/story behavior is unchanged at Swordsmanship `0` and at an artificial non-zero competence, except a synthetic condition-under-test.
17. **Production Skill hidden:** fresh/default and repaired-zero `swordsmanship` is absent from normal player-facing UI.
18. **Current navigation unchanged:** Mastery remains the normal progression destination; no Skills/Learning tab or empty Skill panel appears.
19. **Seven Schools unchanged:** no mundane Skill row appears and magical Aptitude semantics remain intact.
20. **Slice-3 completion regression:** existing `✓ Fully familiar` behavior and exact-vs-broad Mastery acceptance remain green.
21. **Responsive regression:** existing 400 CSS px / 1.3× text-scale Playwright coverage remains green with no horizontal page overflow.
22. **Existing full validation:** all pre-existing content, save, progression and browser regressions remain green.

Agent 50 should treat any positive historical conversion, production earning route, visible zero/unearnable Skill catalogue or current balance change as a Slice-4 acceptance failure even if unit tests otherwise pass.

---

# 14. Required implementation validation commands

Run all applicable repository gates after implementation, including at minimum:

- `npm run typecheck`
- `npm run lint`
- `npm run validate:content`
- `npm test`
- `npm run test:e2e`
- `npm run build`

Also preserve the CI lanes documented in `CI_CHECKS.md`, including resolved framework/content validation, formatting and production audit where the normal PR workflow runs them.

Passing tests is necessary but not sufficient; Agent 40/50 must also inspect the player-experience, persistence, knowledge-boundary and balance invariance described above.

---

# 15. Documentation requirements for Agent 40

Implementation must synchronize author-facing/current-state documentation without copying the whole Gameplay contract into every file.

## Required

### `CONTENT_AUTHORING.md`

Document only the author-facing Slice-4 primitive and rules needed to create valid content:

- `SkillDef` minimum fields;
- `skillAtLeast` condition shape and strictly-positive finite threshold;
- Skill IDs as stable references;
- duplicate/undefined-reference behavior;
- distinction from Mastery and magical Aptitude;
- no production Skill mutation/earning primitive in Slice 4;
- both repository JSON and editable/imported validation lanes.

Do not duplicate future learning/teacher/ceiling mechanics that are not implemented.

### `docs/development-status.md`

Update the live ledger to reflect:

- Slice 3 is merged/shipped (the merged Slice-3 document currently still contains its pre-merge acceptance wording and therefore needs synchronization when Slice 4 is implemented);
- Slice 4 implementation status and exact delivered boundary;
- no applied Skill-learning route yet.

### `plan.md`

Synchronize delivery status after Slice 4 ships. Do not rewrite the design-history sections simply for style. Preserve Slice 5+ as future work.

## Relevant Gameplay docs

Update `docs/gameplay/skill.md` only where needed to mark the foundation now implemented or to correct statements that would otherwise falsely say formal mundane Skills do not exist at all. Preserve its future learning/plateau/teacher design as future design rather than pretending Slice 4 implemented it.

`docs/gameplay/combined_Task.md` and `docs/gameplay/gameplay-tables.md` need no semantic rewrite solely because Skill definitions now exist. Touch them only if implementation genuinely changes a documented authoring surface (it should not change current action semantics).

---

# 16. Explicit non-goals

Slice 4 must **not** implement:

- normal Skill earning;
- sentry Swordsmanship farming;
- practice rewards;
- Skill XP;
- learning-rate classes;
- self-taught plateaus;
- learning ceilings;
- teacher-raised ceilings;
- teachers;
- curriculum;
- challenge relevance;
- anti-farming Skill math;
- Skill performance multipliers;
- Skill effects on action time, success, quality or risk;
- Skill effects on travel;
- Survival interaction;
- Skill-based Method availability;
- new Methods;
- new story content;
- a generic Skill-known/discovered flag;
- Mastery→Skill conversion;
- Aptitude→Skill conversion;
- history/flag/Knowledge→Skill conversion;
- a new Skills tab;
- the future Learning destination;
- Skill progress bars, plateaus or teacher UI.

Do not broaden Slice 4 because the foundation makes later work tempting. The empty hook is the feature here; the learning game starts in the next slices.

---

# 17. Ownership / remaining findings

There are **no unresolved implementation-critical design decisions**.

Agent 40 owns routine implementation shape within this contract: TypeScript helper names, exact test decomposition, content-file placement within the normal shared/core content path, and mechanical organization of validation helpers.

Agent 40 does **not** own authority to invent new Skill earning, learning, ceiling, knowledge/visibility or performance rules.

If implementation reveals that the existing generic `persistent.progress` shelf cannot safely represent Skill competence without changing the semantics above, that is an architecture finding to return to Agent 00 before introducing a parallel persistent subsystem. No such blocker was found in the current code review.

## Final verdict

**SLICE 4 IMPLEMENTATION READY**
