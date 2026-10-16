# Loopbound Development Status

This file records implementation status. `plan.md` remains the original cross-discipline design contract; current GitHub `AlexanderWilhelmsenBerg/Loopbound` code, PRs and checks are authoritative for shipped behavior.

## Current baseline

Resolve current GitHub `main` and exact HEAD during each implementation/acceptance pass rather than embedding a changing baseline here. The accepted Hollow opening repair and the original rescue/deadline implementation are present in GitHub source and regression tests.

Historical delivery records (older hosting references below are history):

- Slice 5 implementation merged through Forgejo PR #2 after independent Agent-50 acceptance;
- Slice 6 planning merged through Forgejo PR #1;
- Slice 6 implementation merged after independent Agent-50 acceptance with accepted implementation HEAD `30f5701993727382143f4bae71fa7a4a67a6a442` and merge commit `0b41dabf89b8f36ed2aafd48eb3e58d0cfbc6e78`;
- Slice 7 planning completed and merged through Forgejo PR #4;
- Slice 7 implementation was independently accepted at exact HEAD `8173104582f69f79cdb46b70a3c78fd702d229aa` with `BLOCKER 0 / MAJOR 0 / MINOR 0`, then merged through Forgejo PR #6;
- Slice 8 planning merged through Forgejo PR #7;
- Slice 8 Health was independently accepted and merged through Forgejo PR #9;
- Slice 9 Hydration/Satiety/exertion was independently accepted and merged through Forgejo PR #12 with all required exact-head checks green;
- Slice 10 wider Hollow/Bellhollow implementation was independently accepted and merged through Forgejo PR #14;
- Slice 11 rescue / failed-salvation reveal / Act-1 acceptance implementation is now present on GitHub `main`, including strict deadline, Knowledge, proof and save-repair tests.

Historical hosting metadata does not establish current authority. Use GitHub and `CI_CHECKS.md` for current acceptance.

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

The formal mundane `SkillDef`, sparse persistent competence storage, safe old-save/malformed-state defaults, read-only `skillAtLeast`, and both validation lanes are merged. Slice 4 initially defined only `swordsmanship` and itself introduced no earning route or performance effect.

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

## Original rescue implementation

### Slice 11 — Rescue, failed-salvation reveal and Act-1 acceptance

**Status:** present on current GitHub `main`. The original planning contract remains `sprint-planning/slice 11/00-integration.md`.

Current source includes the generic physical deadline/state contract, strict pre-36h prevention, absolute 48h/120h catastrophe profiles, conservative save repair, Knowledge projection, proof guardrails and automated acceptance coverage. The progression redesign below preserves that contract.

## Act-1 progression redesign

**Status:** implemented, with a complete production-command acceptance journey.
The redesign has separate slice numbering from the original expansion.

[PRs #58–64](gameplay/act1-redesign.md#delivery) deliver retained surveys/research;
earned Sneaking, Tracking, Mycology and Hunting; Field Dressing Knowledge;
prepared camp access; Sema's physical-material commission; seven independent
magical foundations and genuine formula sources; and Vane's observed/researched
ward. Existing saves retain earned accomplishments without receiving invented
Skills, literacy or inventory. The accepted Hollow opening and strict
36h prevention / 48h baseline / absolute 120h corrected clock remain intact.

`tests/act1-redesign-journey.test.ts` starts from the actual novice prologue,
earns every rescue prerequisite through normal actions across loops, completes a
first proof rescue and repeats it faster using retained Knowledge. It reaches the
real uncorrected and corrected catastrophes with ordinary supplies and active
play, satisfying the original `act1_complete` conditions. It assigns no Skills,
XP, inventory, Knowledge or clock time. Per-slice regressions and browser tests
cover old saves, interrupted work, physical access and progressive disclosure.
The contracts, delivery links and acceptance map are in
[Act-1 progression redesign](gameplay/act1-redesign.md).

## Documentation synchronization

Current Skill authoring and redesign scope are reflected in `CONTENT_AUTHORING.md`, `docs/gameplay/skill.md` and `docs/gameplay/act1-redesign.md`. Other planning documents may retain historical delivery references; current GitHub implementation and `CI_CHECKS.md` outrank them when establishing what exists or which checks are required.

## Workflow

For each implementation slice:

1. specialists prepare the next slice while the current slice is implemented;
2. Agent 00 integrates specialist contracts and resolves ownership gaps;
3. Agent 40 implements one coherent slice on one implementation PR;
4. Agent 50 performs independent game/code acceptance;
5. the user merges after exact-head independent acceptance and required GitHub CI; agents do not merge or manually dispatch CI without explicit authorization.

Do not treat a planning document or an open implementation PR as evidence that a feature is already shipped.
