# Loopbound Development Status

This file is the live implementation ledger. `plan.md` remains the canonical cross-discipline design and acceptance contract; current code and merged PRs remain authoritative for shipped behavior.

## Current baseline

Status synchronized from `main` at:

`7e24529b2a9e419218d2a1423d832b1bf587c8ef`

That baseline includes merged Slice 4 implementation PR #42 (`86adac30edc5c777564ddfe5245fcf0ee10975e5`) and merged Slice-5 planning PR #41. Slice 6 is planning separately on PR #43.

## Delivered

### Slice 1 — Hollow truth, terminology and current tutorial corrections

**Status:** shipped.

Player-facing shipped progression is named **Mastery**, premature catastrophe timing leakage was removed, ordinary world time remains available, and the affected narrow-screen/text-scaling behavior was corrected.

### Slice 2 — Action semantics

**Status:** shipped.

Repository-owned actions have explicit category, exertion and persistence semantics, with method inheritance/approved overrides and validation.

### Slice 3 — Finite exact-Mastery endpoint

**Status:** shipped via PR #39.

Applicable exact task/local-route familiarity has a finite endpoint, broad Mastery remains separate, and `✓ Fully familiar` continues to mean exact-Mastery completion only.

### Slice 4 — General Skill foundation

**Status:** shipped via PR #42.

The formal mundane `SkillDef`, sparse persistent competence storage, safe old-save/malformed-state defaults, read-only `skillAtLeast`, and both validation lanes are merged. Production defines only `swordsmanship`; Slice 4 itself introduced no earning route or performance effect.

## Active

### Slice 5 — Applied Skill learning + self-taught plateau

**Status:** implemented on PR #44 (`feature/slice-5-applied-skill-learning`) and intentionally unmerged pending independent Agent-50 acceptance and exact-head CI.

Slice 5 activates Swordsmanship through two explicit practice sources: the deliberate drill and the west sentry sword Method. It adds lived-time diminishing learning, persistent current ceiling/known state, literal no-overflow self-taught plateau, fixed-problem sentry challenge relevance, transferable Skill execution speed, canonical recognition, and the Mastery→Learning presentation transition while preserving independent exact/broad Mastery.

Teacher-raised ceilings, teacher/curriculum fiction, lesson interactions and next-ceiling disclosure remain Slice 6 work and are not implemented by PR #44.

## Documentation synchronization

`CONTENT_AUTHORING.md` documents Method→Skill relationships, practice quality/challenge profiles, balance and no-inference validation. `docs/gameplay/skill.md` records the finite Slice-5 plateau/relevance model. `docs/gameplay/gameplay-tables.md` lists the only production Swordsmanship relationships. `plan.md` records Slice 4 as shipped and Slice 5 as an unmerged implementation PR.

## Workflow

For each implementation slice:

1. specialists prepare the next slice while the current slice is implemented;
2. Agent 00 integrates specialist contracts and resolves ownership gaps;
3. Agent 40 implements one coherent slice on one implementation PR;
4. Agent 50 performs independent game/code acceptance;
5. merge only after exact-head acceptance and required CI.

Do not treat a planning document or an open implementation PR as evidence that a feature is already merged.
