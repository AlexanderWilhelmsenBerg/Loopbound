# Loopbound Development Status

This file is the live implementation ledger. `plan.md` remains the canonical cross-discipline design and acceptance contract; current code and merged PRs remain authoritative for shipped behavior.

## Current baseline

Status synchronized from `main` at:

`0e7016e56741fac756507ded2b6db9b0309d0943`

That baseline includes:

- PR #35 — Slice 1 implementation;
- PR #36 — canonical Slice-2 Gameplay tables;
- PR #37 — Slice 2 implementation;
- PR #38 — accepted Slice-3 Gameplay, UX and integration planning.

## Delivered

### Slice 1 — Hollow truth, terminology and current tutorial corrections

**Status:** shipped.

Player-facing shipped progression is named **Mastery**, premature catastrophe timing leakage was removed, ordinary world time remains available, and the affected narrow-screen/text-scaling behavior was corrected.

### Slice 2 — Action semantics

**Status:** shipped.

Repository-owned actions now have explicit category, exertion and persistence semantics, with method inheritance/approved overrides, compatibility defaults for legacy/external content, and validation that keeps those semantics descriptive rather than a second execution rules engine.

## Active

### Slice 3 — Finite exact-Mastery endpoint

**Status:** implementation starting.

The accepted implementation contract is versioned in:

- `slice planning/slice 3/gameplay.md`;
- `slice planning/slice 3/Visual.md`;
- `slice planning/slice 3/integration.md`.

The active implementation PR owns the finite exact endpoint, authoritative exact-gain/effective-familiarity rules, sentry/local-route acceptance, old-save over-cap behavior, `✓ Fully familiar` presentation, Content Studio consistency and the narrow MapView hidden-Method truthfulness repair.

Planning acceptance does not mean these mechanics are already shipped.

## Next planning

### Slice 4 — General Skill foundation

**Status:** specialist planning begins in parallel with Slice 3 implementation.

All Slice-4 planning inputs, specialist reports, integration notes and handoffs must live under:

`sprint-planning/slice 4/`

Slice 4 establishes persistent mundane Skill definitions/state separately from Mastery and magical Aptitude, with validation, conditions/effects and save-repair/default behavior, but no production earning route or balance change unless separately approved by the accepted planning contract.

## Documentation synchronization required in Slice 3

The Slice-3 implementation PR must also synchronize stale current-state documentation that predates the shipped slices. In particular:

- `plan.md` must stop describing the implementation sequence as a post-PR-28 baseline and record Slice 1/2 as shipped, Slice 3 as active, and Slice 4 as next planning;
- `README.md` must remove stale current-state claims such as an always-visible catastrophe countdown, player-facing “Muscle Memory” as the current progression identity, and the removed monolithic `src/content/act1.json` structure;
- `CONTENT_AUTHORING.md` must remain truthful about which Slice-3 authoring primitives are actually implemented, and be updated with the finite exact-Mastery endpoint contract when the implementation lands.

Do not edit design-history documents merely to make them look current. Design contracts may describe future systems as long as they are clearly identified as design rather than shipped behavior.

## Workflow

For each implementation slice:

1. specialists prepare the next slice while the current slice is implemented;
2. Agent 00 integrates specialist contracts and resolves ownership gaps;
3. Agent 40 implements one coherent slice on one implementation PR;
4. Agent 50 performs independent game/code acceptance;
5. merge only after exact-head acceptance and required CI.

Do not treat a future-slice planning document as evidence that the feature is already implemented.
