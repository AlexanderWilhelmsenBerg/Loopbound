# Slice 8 — Health planning

## Scope

Slice 8 is **Health only**: the first visible physical Survival system.

This planning workspace is design-only. It must not implement source code, modify Slice-7 implementation work, or pull Hydration/Satiety into this slice.

## Repository handoff state

- Slice 6 implementation is accepted and merged.
- Slice 7 planning is complete and merged.
- Slice 7 implementation is active separately and remains authoritative for the implementation reality Slice 8 must eventually integrate with.
- Slice 8 scope is Health only.
- Agent 10 — Story & Worldbuilding, Agent 20 — Gameplay Mechanics & Balance, and Agent 30 — UX / UI / Visual Design handoffs are all required.
- Agent 00 — Planner / Game Director integrates only after all three specialist handoffs exist.
- Final Slice-8 implementation readiness requires reconciliation against the **actual independently accepted Slice-7 implementation**, not merely the Slice-7 planning contract.

## Planning files

- `00-input.md` — shared scope, constraints and dependency gate.
- `10-story.md` — Agent 10 Story contract.
- `20-gameplay.md` — Agent 20 Gameplay contract.
- `30-ux.md` — Agent 30 UX contract.
- `00-integration.md` — Agent 00 final cross-discipline integration, created only after all three specialist handoffs exist and Slice-7 implementation acceptance has been reconciled.

## Hard boundaries

- No source-code implementation in this PR.
- No modification of Slice-7 implementation.
- No Hydration or Satiety.
- No persistent wounds, scars, disabilities or ordinary permanent max-Health progression.
- No broad healing, Herbalism, healer-faction, hospital or Life-magic system expansion.
- No automatic Method reveal from injury, near-death or death.
- No merge by planning agents.
