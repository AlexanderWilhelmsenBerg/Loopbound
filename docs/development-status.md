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
- Slice 10 wider Hollow/Bellhollow implementation was independently accepted and merged through Forgejo PR #14;
- Slice 11 rescue / failed-salvation reveal / Act-1 acceptance planning is merged, and Agent-40 implementation is active on Forgejo PR #15 pending repaired exact-head CI and a new independent Agent-50 acceptance pass.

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

### Slice 10 — Wider Hollow/Bellhollow content

**Status:** shipped after independent Agent-50 acceptance and manual merge through Forgejo PR #14.

The implementation composes the shipped Slice-9 Survival path with retained route Knowledge and existing content primitives. It adds the generic conditional TravelEdge base-time override, the Back Lanes route payoff, Maren's herb-cost Health treatment, truthful route/Survival presentation, accessibility coverage, validation parity and Slice-10 acceptance tests without adding a shortcut persistence ledger, new Skill or parallel survival subsystem.

The authoritative implementation contract is `sprint-planning/slice 10/00-integration.md`.

## Active

### Slice 11 — Rescue, failed-salvation reveal and Act-1 acceptance

**Status:** planning is merged and Agent-40 implementation is active on Forgejo PR #15 (`mcp/slice-11-implementation`). The first independent Agent-50 pass returned **NOT ACCEPTED** because the implementation lacked the required Slice-11 proof/guardrail layer despite green generic CI.

The repair scope is focused: deterministic proofs 1–79, Slice-11 browser coverage, validator parity for physical deadline/rescue rules, conservative malformed deadline-state repair, and synchronized authoring/gameplay documentation. The implementation remains unshipped until the repaired exact HEAD is green, independently accepted by Agent 50, and manually merged.

The authoritative implementation contract is `sprint-planning/slice 11/00-integration.md`.

## Documentation synchronization

`CONTENT_AUTHORING.md`, `docs/gameplay/survival.md`, `docs/gameplay/skill.md`, `docs/gameplay/gameplay-tables.md` and `plan.md` are synchronized to the current boundary: Slice 10 is shipped; Slice 11 implementation is active on PR #15 and is undergoing the proof/guardrail repair required by the first independent Agent-50 pass.

## Workflow

For each implementation slice:

1. specialists prepare the next slice while the current slice is implemented;
2. Agent 00 integrates specialist contracts and resolves ownership gaps;
3. Agent 40 implements one coherent slice on one implementation PR;
4. Agent 50 performs independent game/code acceptance;
5. merge only after exact-head acceptance and required Forgejo CI.

Do not treat a planning document or an open implementation PR as evidence that a feature is already shipped.
