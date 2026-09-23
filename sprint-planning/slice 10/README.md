# Slice 10 — Wider Hollow/Bellhollow planning workspace

This is the single shared planning workspace for Slice 10 on `mcp/slice-10-readiness`.

## Current delivery state

- **Slice 8 is shipped.**
- **Slice 9 planning is merged.**
- Slice 9 implementation proceeds separately on its own implementation branch/PR.
- Slice 10 planning must not modify Slice 9 implementation.
- Agents 10, 20 and 30 plan in parallel and do **not** wait for one another.
- Agent 00 integrates the three specialist handoffs only after all three exist.
- Final Slice-10 implementation readiness requires reconciliation against the **independently accepted Slice-9 implementation**, not merely the current in-progress candidate.

## Canonical scope

From `plan.md`, Slice 10 authors the **smallest** useful set of Hollow/Bellhollow content needed to make the systems already built combine:

- POIs and retained place knowledge;
- believable community interactions;
- supplies and preparation;
- shortcuts and route improvement;
- contextual alternate Methods where genuinely needed;
- existing Knowledge / Skill / Mastery / Method / Survival primitives.

Reuse validated content primitives. Do not turn `src/content/index.ts` into the primary authoring layer.

Bellhollow is a community, not a trainer catalogue.

## Acceptance

> The Hollow evolves from dangerous uncertainty into a compact, efficient launch route through learned systems rather than raw stat grind.

## Planning files

- `00-input.md` — shared planning contract
- `10-story.md` — Story & Worldbuilding handoff
- `20-gameplay.md` — Gameplay Mechanics & Balance handoff
- `30-ux.md` — UX / UI / Visual Design handoff
- Agent 00 integration follows after all specialist handoffs are present.

Planning only. Do not implement Slice 10, modify Slice 9 implementation, or merge from a specialist planning pass.
