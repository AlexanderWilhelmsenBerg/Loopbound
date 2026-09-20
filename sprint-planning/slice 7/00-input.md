# Slice 7 — Method integration planning input

**Owner:** Agent 00 — Planner / Game Director  
**Implementation owner after planning acceptance:** Agent 40  
**Independent implementation acceptance:** Agent 50  
**Planning status:** specialists may proceed in parallel while Slice 6 is implemented

## Authoritative baseline

Planning starts from Forgejo `alexander/Loopbound` after:

- Slice 5 implementation was independently accepted and merged;
- Slice 6 planning was completed and merged;
- current `main` at planning start: `31608053f88a71c405b9786932904d7c90c8f445`.

Repository state always outranks this recorded SHA.

Before final readiness, every specialist and Agent 00 must inspect the latest actual Slice-6 implementation. Slice 7 must not be finalized against planning assumptions alone.

## Canonical scope from `plan.md`

Slice 7 — **Method integration**

- keep Methods on the action/problem they solve;
- distinguish undiscovered, discovered-but-unusable, available and mastered/familiar approaches without exposing hidden alternatives;
- prove at least one sentry alternative using existing `ActionMethod` rather than a parallel solver system.

Acceptance:

> the player can reason about alternatives without a global method spreadsheet.

## Existing principles that remain binding

Keep separate:

- **Discovery** — what exists;
- **Knowledge** — facts/concepts/clues the protagonist understands;
- **Skill** — broad transferable competence;
- **exact Mastery** — bounded familiarity with one exact problem;
- **broad Mastery** — modest execution familiarity;
- **Method** — one particular solution/technique profile;
- **magical Aptitude** — separate magical progression.

A Method is not automatically:

- a Skill;
- a separate XP bar;
- an exact-Mastery ledger;
- a global unlock-tree node;
- player-known because it is authored in content.

## Current sentry context to inspect, not assume

Current content already has multiple approaches around the west sentry, including sword, evocation and slip-past/stealth seams from prior slices.

Specialists must inspect the actual current content/conditions/visibility after Slice 6 rather than relying on names in this planning input.

Slice 7 must prove at least one alternative approach end to end while preserving hidden-information boundaries.

## Agent 10 — required Story questions

Agent 10 must decide:

- what fictionally makes one selected sentry alternative discoverable;
- what protagonist Knowledge is required before the Method may be advertised at all;
- whether the Method can be discovered before it is usable;
- what makes an unusable discovered Method truthfully known rather than a UI leak;
- what Method fiction says about the sentry without revealing hidden phases/solutions prematurely;
- whether repeated loops change dialogue/observation once the Method is known;
- whether Method familiarity needs any Story-facing language beyond existing exact Mastery;
- whether the selected alternative requires narrow new authored prose, observation or Journal knowledge;
- how Slice-6 Serah/Swordsmanship knowledge interacts with — but does not automatically reveal — the Method;
- what must remain unknown.

Do not invent a global technique school, Method codex or trainer tree.

## Agent 20 — required Gameplay questions

Agent 20 must settle:

- the canonical state model for:
  - undiscovered Method;
  - discovered but currently unusable Method;
  - available Method;
  - familiar/mastered Method, if Slice 7 genuinely needs such a state;
- which existing state/conditions should represent Method discovery and usability;
- whether a new generic Method-discovery primitive is necessary or current Knowledge/flags/content conditions are sufficient;
- whether Method familiarity is simply existing action/exact Mastery, derived from existing truth, or requires a genuinely new state;
- how Method selection interacts with Skill and exact/broad Mastery without becoming another generic multiplier;
- one concrete sentry alternative vertical slice and its prerequisites;
- what happens across loop reset;
- old-save/default/repair behavior for any new persistent state;
- authoring and validation rules;
- exploit/dominance risks between sword, evocation and stealth-style approaches;
- required tests.

Do not introduce a parallel encounter-solver engine.

## Agent 30 — required UX questions

Agent 30 must define:

- how an action/problem presents multiple Methods contextually;
- what is shown when only one Method is known;
- how a discovered-but-unusable Method is represented;
- how an available Method is chosen;
- whether and how existing exact familiarity is shown for a Method-related choice;
- how to communicate prerequisites without leaking undiscovered alternatives;
- whether a hidden Method occupies no slot at all (preferred unless a legitimate known unknown exists);
- how resulting time/cost/risk stays primary;
- how the sentry alternative is legible on phone and desktop;
- whether Learning needs any Method reference or whether Methods remain entirely contextual;
- touch/keyboard behavior;
- 400 CSS px / 1.3× text-scale acceptance.

Do not create a global Methods screen/table.

## Agent 00 integration questions

After 10/20/30 land, Agent 00 must reconcile:

- one exact sentry alternative vertical slice;
- canonical discovery event;
- canonical persistent/current-loop state, if any;
- discovered-but-unusable semantics;
- availability/prerequisite semantics;
- whether “familiar/mastered Method” is actually a new state or existing Mastery projected contextually;
- reset behavior;
- Skill/Mastery/Method interaction;
- authoring/validation;
- UI visibility;
- tests;
- Slice-8 exclusions.

Agent 00 must explicitly reject redundant state if existing Knowledge/Mastery already carries the truth.

## Scope exclusions

Slice 7 does not authorize:

- a global Method progression screen;
- Method XP;
- Method levels simply for symmetry;
- global solver tables;
- multiple new combat encounters merely to prove the system;
- generalized curriculum trees;
- teacher marketplaces;
- Slice 8 Health;
- Hydration/Satiety;
- damage simulation overhaul;
- new magical school systems;
- wider Bellhollow expansion unrelated to the selected Method.

## Planning outputs

Required in this directory:

- `10-story.md`
- `20-gameplay.md`
- `30-ux.md`
- `00-integration.md`

Do not leave final decisions only in chat.
