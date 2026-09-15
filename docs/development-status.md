# Loopbound Development Status

This file is the live implementation ledger. `plan.md` remains the canonical cross-discipline design and acceptance contract; current code and merged PRs remain authoritative for shipped behavior.

## Current baseline

Status synchronized from `main` at:

`542df1b2d5560131a210564fbf4a4fb13ee3d09c`

That baseline includes the merged Slice-3 implementation (PR #39) and accepted Slice-4 planning contract (PR #40). Slice-5 planning is separate on PR #41.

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

## Active

### Slice 4 — General Skill foundation

**Status:** implemented in PR #42 on `feature/slice-4-general-skill-foundation`; awaiting Agent 50 acceptance and merge.

The PR #42 implementation introduces the formal mundane `SkillDef` content primitive, persistent sparse competence storage, safe old-save/malformed-state defaults, fail-closed read-only `skillAtLeast`, and repository/editable-content validation. Production defines only `swordsmanship`. The foundation is mechanically inert: there is no Skill earning/mutation path, no performance effect, no Skill UI, and no Mastery/Aptitude/history conversion.

Applied Skill learning, self-taught plateaus, challenge relevance, teachers and performance effects remain future Slice-5+ work.

## Documentation synchronization

`CONTENT_AUTHORING.md` documents the Slice-4 authoring primitive and both validation lanes. `docs/gameplay/skill.md` distinguishes the implemented Slice-4 foundation from future Slice-5+ applied learning. `plan.md` records Slice 3 as shipped, Slice 4 as implemented in PR #42 pending final independent acceptance/merge, and Slice 5 as separate future work.

## Workflow

For each implementation slice:

1. specialists prepare the next slice while the current slice is implemented;
2. Agent 00 integrates specialist contracts and resolves ownership gaps;
3. Agent 40 implements one coherent slice on one implementation PR;
4. Agent 50 performs independent game/code acceptance;
5. merge only after exact-head acceptance and required CI.

Do not treat a future-slice planning document as evidence that the feature is already implemented.
