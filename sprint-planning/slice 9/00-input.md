# Slice 9 — Shared planning input

## Purpose

Slice 9 adds Hydration and Satiety as current-body physical needs, with exertion increasing consumption and ordinary carried supplies used routinely without click maintenance.

The intended progression is:

> I can survive the fight now, but this longer route needs water.

Then:

> I can stay out longer, but now food planning matters too.

Survival complexity should arrive because the player succeeds, survives and travels farther.

## Dependency state at bootstrap

- Current `main` at workspace creation: `331aa252753a8279a56c2a44b0ed34963336c3f2`.
- Slice 7: shipped.
- Slice 8 planning: complete and merged.
- Slice 8 implementation: active separately in Forgejo PR #9 / `mcp/slice-8-implementation`.
- Slice 9 planning intentionally proceeds in parallel with Slice 8 implementation.
- Agent 10, Agent 20 and Agent 30 are parallel peers and must complete their discipline handoffs independently.
- Missing `10-story.md`, `20-gameplay.md` or `30-ux.md` is never by itself a blocker for another specialist.
- Agent 00 performs final cross-discipline integration only after all three handoffs exist.
- Final Slice-9 implementation readiness is gated on reconciliation against the actual independently accepted Slice-8 implementation.

Repository state at each specialist's finalization outranks this bootstrap snapshot.

## Slice 9 scope

In scope:

- loop-local Hydration;
- loop-local Satiety;
- exertion-linked consumption;
- ordinary water/food acquisition and carrying;
- routine automatic consumption;
- critical zero states that harm Health over time rather than killing instantly;
- source Knowledge and preparation Knowledge that may persist;
- Rest continuing to consume lived time and therefore Survival needs;
- relevance-driven progressive disclosure: Health, then Hydration, then Satiety.

Health itself is already owned by Slice 8 and must not be redesigned here.

## Shared truth constraints

- Hydration and Satiety represent current-body physical needs and reset with the body.
- Ordinary progression does not permanently change metabolism or extend the body's maxima.
- Physical water/food inventory is loop-local.
- Knowledge of where/how to obtain supplies may persist when legitimately discovered.
- Ordinary water and food are mundane unless existing canon says otherwise.
- Routine supplies may auto-consume, but must be physically carried/available; nothing teleports into the protagonist.
- Rare, magical, medicinal or otherwise strategically valuable consumables are not assumed to be routine auto-use items.
- Zero Hydration/Satiety is critical depletion, not arbitrary instant death; prolonged depletion may reduce Health.
- Exertion modifies Hydration/Satiety pressure. It does not create a new Stamina/Fatigue/Exhaustion resource.
- Rest remains a Health-recovery activity from Slice 8 while lived time, Hydration and Satiety continue to matter.
- The normal catastrophe deadline remains 48 in-loop hours.
- Survival upgrades do not extend the loop. The separately approved causal deadline change remains a world-state intervention.
- Death itself does not grant Knowledge. Only legitimate lived experience does.
- NPC physical actions and physical supplies reset normally; NPCs do not remember previous-loop eating/drinking unless existing canon separately establishes it.

## Explicit exclusions

Do not introduce:

- Fatigue;
- Stamina;
- sleep;
- temperature;
- encumbrance;
- disease;
- detailed nutrition;
- calories;
- macros;
- body weight;
- persistent metabolism upgrades;
- permanent thirst resistance;
- permanent hunger resistance;
- new Health progression;
- a food-shop simulator;
- a cooking simulator.

## Final readiness gate

Before Agent 00 may mark Slice 9 implementation-ready:

- all three specialist handoffs must exist;
- Agent 00 must reconcile contradictions and dependencies;
- Slice-8 implementation must have completed independent acceptance;
- Slice-9 planning must be rechecked against that accepted Slice-8 implementation, especially Health/death ordering, Rest, persistence and UI disclosure;
- any mismatch must be resolved by the owning discipline rather than hidden in implementation.
