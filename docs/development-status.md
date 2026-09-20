# Loopbound Development Status

This file is the live implementation ledger. `plan.md` remains the canonical cross-discipline design and acceptance contract; current Forgejo code and merged PRs remain authoritative for shipped behavior.

## Current baseline

Status synchronized from Forgejo `main` at:

`31608053f88a71c405b9786932904d7c90c8f445`

That baseline includes:

- Slice 5 implementation merged through Forgejo PR #2 after independent Agent-50 acceptance;
- exact accepted Slice-5 implementation HEAD `0acfde0eef200f1e2b2901c8a3c5e2c3fc8ee4db`;
- Slice-5 merge commit `4603a7d6fa7392b755411fbb5034d8f58a9aa22f`;
- Slice 6 planning completed and merged through Forgejo PR #1;
- current `main` merge commit for the Slice-6 planning contract: `31608053f88a71c405b9786932904d7c90c8f445`.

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

## Active

### Slice 6 — First teacher-raised ceiling vertical slice

**Status:** implementation is complete but unmerged on Forgejo PR #5 (`mcp/slice-6-implementation`); independent Agent-50 acceptance and merge are still pending.

Slice-6 Story, Gameplay and UX planning is complete and merged through Forgejo PR #1. The implementation contract is `sprint-planning/slice 6/00-integration.md`.

The implemented vertical slice uses Serah Rook as the single source, proves the need → source → instruction → renewed-practice loop, raises the resolved Swordsmanship learning ceiling monotonically from the ordinary self-taught 25 to at least 50, grants zero immediate competence and zero lesson Mastery, releases no banked overflow, and requires fresh practice afterward. The source-known fact persists, while Serah's demonstration state is loop-local and resets normally.

Slice 6 must not introduce a global teacher/trainer system or pull forward broader Method integration.

## Planning ahead

### Slice 7 — Method integration

**Status:** planning active on Forgejo PR #4 (`mcp/slice-7-readiness`).

The Slice-7 workspace explicitly records Slice-5 implementation as complete and Slice-6 planning as complete. Slice-7 planning itself becomes **complete** only after all three required specialist handoffs (Agent 10 Story, Agent 20 Gameplay, Agent 30 UX) and Agent-00 integration have landed and have been reconciled against the actual independently accepted Slice-6 implementation.

Slice 7 remains planning-only while Slice 6 is implemented.

## Documentation synchronization

`CONTENT_AUTHORING.md` and the gameplay briefs document the shipped Slice-5 primitives plus the complete-but-unmerged Slice-6 authoring additions. `docs/gameplay/skill.md` records Slice 5 as shipped and Slice 6 as implemented but not yet accepted/merged. `plan.md` records the same delivery boundary, while Slice 7 remains planning-only.

## Workflow

For each implementation slice:

1. specialists prepare the next slice while the current slice is implemented;
2. Agent 00 integrates specialist contracts and resolves ownership gaps;
3. Agent 40 implements one coherent slice on one implementation PR;
4. Agent 50 performs independent game/code acceptance;
5. merge only after exact-head acceptance and required Forgejo CI.

Do not treat a planning document or an open implementation PR as evidence that a feature is already shipped.
