# Loopbound Development Status

This file is the live implementation ledger. `plan.md` remains the canonical cross-discipline design and acceptance contract; current Forgejo code and merged PRs remain authoritative for shipped behavior.

## Current baseline

Status synchronized against current Forgejo `main`. Exact commit identity is resolved from Forgejo during implementation/acceptance rather than embedded here.

That baseline includes:

- Slice 5 implementation merged through Forgejo PR #2 after independent Agent-50 acceptance;
- Slice 6 planning merged through Forgejo PR #1;
- Slice 6 implementation merged after independent Agent-50 acceptance with accepted implementation HEAD `30f5701993727382143f4bae71fa7a4a67a6a442` and merge commit `0b41dabf89b8f36ed2aafd48eb3e58d0cfbc6e78`;
- Slice 7 planning completed and merged through Forgejo PR #4;
- Slice 7 implementation was independently accepted at exact HEAD `8173104582f69f79cdb46b70a3c78fd702d229aa` with `BLOCKER 0 / MAJOR 0 / MINOR 0`, then merged through Forgejo PR #6;
- Slice 8 planning merged through Forgejo PR #7;
- Slice 8 Health was independently accepted and merged through Forgejo PR #9;
- Slice 9 Hydration/Satiety/exertion was independently accepted and merged through Forgejo PR #12 with all required exact-head checks green;
- Slice 10 wider Hollow/Bellhollow planning is merged through Forgejo PR #11 and its implementation is active on Forgejo PR #14 pending exact-head CI and independent Agent-50 acceptance.

Historical GitHub PR numbers remain useful history only. Forgejo `alexander/Loopbound` is authoritative.

## Delivered

### Slice 1 — Hollow truth, terminology and current tutorial corrections

**Status:** shipped.

Player-facing shipped progression is named **Mastery**, premature catastrophe timing leakage was removed, ordinary world time remains available, and the affected narrow-screen/text-scaling behavior was corrected.

### Slice 2 — Action semantics

**Status:** shipped.

Repository-owned actions have explicit category, exertion and persistence semantics, with method inheritance/approved overrides and validation.

### Slice 3 — Finite exact-Mastery endpoint

**Status:** shipped.

Applicable exact task/local-route familiarity has a finite endpoint, broad Mastery remains separate, and `✓ Fully familiar` continues to mean exact-Mastery completion only.

### Slice 4 — General Skill foundation

**Status:** shipped.

The formal mundane `SkillDef`, sparse persistent competence storage, safe old-save/malformed-state defaults, read-only `skillAtLeast`, and both validation lanes are merged. Production defines only `swordsmanship`; Slice 4 itself introduced no earning route or performance effect.

### Slice 5 — Applied Skill learning + self-taught plateau

**Status:** shipped via Forgejo PR #2.

Slice 5 activates Swordsmanship through two explicit practice sources: the deliberate drill and the west sentry sword Method. It adds lived-time diminishing learning, persistent current ceiling/known state, literal no-overflow self-taught plateau, fixed-problem sentry challenge relevance, transferable Skill execution speed, canonical recognition, and the Mastery→Learning presentation transition while preserving independent exact/broad Mastery.

Agent 50 independently accepted exact implementation HEAD `0acfde0eef200f1e2b2901c8a3c5e2c3fc8ee4db` before merge.

### Slice 7 — Method integration

**Status:** shipped via Forgejo PR #6 after independent Agent-50 acceptance of exact implementation HEAD `8173104582f69f79cdb46b70a3c78fd702d229aa`.

The authoritative design contract is `sprint-planning/slice 7/00-integration.md`. Shipped behavior adds authored Method discovery through `ActionMethod.discoveredIf`, enforces discovery before execution, uses the exact Western Watch observation to reveal **Slip past him**, and gives the independent movement capability a production source through Serah Rook's separate quiet-footwork lesson. Method discovery remains derived from retained Knowledge; no Method-known state or Method XP is stored.

Slice 6 remains shipped and separate: its Swordsmanship demonstration/lesson raises learning potential rather than granting the quiet-footwork capability.

## Active

### Slice 9 — Hydration, Satiety, exertion and routine supplies

**Status:** integrated planning is merged and Agent-40 implementation is active on Forgejo PR #12 (`mcp/slice-9-implementation`). It is not shipped until exact-head required CI, independent Agent-50 acceptance and manual merge.

The implementation extends the accepted Slice-8 Health path rather than creating a parallel survival engine. It adds loop-local Hydration/Satiety and disclosure latches, exertion-driven lived-time drain, zero-state Health pressure, deterministic routine/protected Survival-resource policy, zero-time manual use, the Hollow Cold Spring water loop, Bellhollow provisions, Rest need gates, exact action/route projection, progressive disclosure, responsive/accessibility HUD treatment, save repair, validation and deterministic/offline coverage.

The authoritative implementation contract is `sprint-planning/slice 9/00-integration.md`.

## Documentation synchronization

`CONTENT_AUTHORING.md`, `docs/gameplay/survival.md`, `docs/gameplay/skill.md`, `docs/gameplay/gameplay-tables.md` and `plan.md` are synchronized to the current boundary: Slice 8 Health is shipped; Slice 9 planning is merged; Slice 9 implementation is active on PR #12 and remains unshipped until acceptance and manual merge.

## Workflow

For each implementation slice:

1. specialists prepare the next slice while the current slice is implemented;
2. Agent 00 integrates specialist contracts and resolves ownership gaps;
3. Agent 40 implements one coherent slice on one implementation PR;
4. Agent 50 performs independent game/code acceptance;
5. merge only after exact-head acceptance and required Forgejo CI.

Do not treat a planning document or an open implementation PR as evidence that a feature is already shipped.
