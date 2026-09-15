# Slice 4 — General Skill foundation planning input

**Owner:** Agent 00 — Planner / Game Director  
**Implementation owner after planning acceptance:** Agent 40  
**Independent implementation acceptance:** Agent 50  
**Planning status:** specialist readiness in progress

## Repository baseline

Planning begins from post-PR-38 `main`:

`0e7016e56741fac756507ded2b6db9b0309d0943`

Slice 1 and Slice 2 are merged. Slice 3 planning is merged and Slice 3 implementation is active in PR #39.

Before finalizing any Slice-4 handoff, refresh current `main`, PR #39 and the relevant code. Repository state outranks this recorded SHA.

## Canonical Slice-4 scope

From `plan.md`:

- add formal persistent mundane Skill state/definitions separately from Mastery and magical Aptitude;
- add conditions/effects/validation/repair defaults needed for Skill references;
- do not convert historical broad Mastery into Skill without a separately approved rule;
- prove persistence, migration/repair defaults, validation and content references without changing existing gameplay balance;
- use either a real future Skill definition with **no production earning route yet**, or keep synthetic Skills entirely in tests/fixtures;
- never persist a production `test_skill` or throwaway Skill that later requires save-format cleanup.

## Settled system distinction

Do not reopen these accepted semantics:

- **Discovery** — what the protagonist knows exists.
- **Skill** — broad transferable mundane competence.
- **Mastery** — retained familiarity/efficiency with exact tasks, routes, encounters and modest broad execution familiarity.
- **Method** — a particular solution profile for a problem.
- **Magical Aptitude** remains a separate magical progression domain and is not mundane Skill.

Slice 4 creates the Skill foundation only. It does **not** create the applied learning loop.

## Explicit non-goals

Do not implement or require for Slice 4:

- Skill practice/earning from normal actions;
- self-taught ceilings or plateau math;
- teacher-raised ceilings;
- challenge relevance;
- Swordsmanship balance/performance effects;
- Skill→action performance multipliers;
- Skill UI as a major new progression dashboard unless Agent 30 identifies a minimal truth requirement;
- Mastery-to-Skill conversion;
- Survival interaction;
- new Methods;
- new story content.

Those belong to later slices unless a specialist finds a concrete prerequisite that must exist structurally now.

## Required planning questions

Agent 20 must make the Gameplay/data contract explicit enough that Agent 40 does not invent:

- Skill identity/definition fields;
- persistent Skill state semantics;
- safe default competence for old saves;
- whether the foundation needs current learning-ceiling state now or whether that belongs entirely to Slice 5;
- conditions/effects needed for future Skill references without creating an earning route;
- whether one real future Skill (for example Swordsmanship) should exist in production content now and exactly what that definition means when it cannot yet be earned;
- validation rules and invalid references;
- explicit rule that existing Mastery/Aptitude/progress does not seed Skill competence.

Agent 30 must define the minimum truthful presentation boundary:

- whether a zero/unearnable Skill should be visible at all in Slice 4;
- how to avoid exposing a dead/teasing progression surface before the player has a legitimate learning route;
- how the eventual Skill + Mastery information architecture remains compatible with the accepted preference for one progressively disclosed Learning destination rather than another permanent top-level tab;
- what, if any, UI regression coverage Slice 4 needs if the correct answer is deliberately no new player-facing UI.

Agent 00 will reconcile those answers into `00-integration.md`, including persistence/migration and authoring boundaries.

## Current architecture to inspect

At minimum inspect:

- `src/model/types.ts` and `src/model/content.ts`;
- persistent progress and `repair()`/serialization paths;
- conditions/effects/event primitives;
- content loading/resolution and runtime overrides;
- `CONTENT_AUTHORING.md` and static validation;
- current Mastery and magical Aptitude state so Skill remains structurally distinct;
- current UI navigation/Memory/Schools surfaces;
- relevant tests for old-save compatibility and invalid content references;
- latest PR #39 changes before declaring final readiness.

## Planning output

All Slice-4 inputs and handoffs must be committed under:

`sprint-planning/slice 4/`

Do not leave the authoritative answer only in chat.
