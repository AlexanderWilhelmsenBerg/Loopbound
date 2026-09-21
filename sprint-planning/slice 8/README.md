# Slice 8 — Health planning

## Scope

Slice 8 is **Health only**: the first visible physical Survival system.

This planning workspace is design-only. It must not implement source code, modify Slice-7 implementation work, or pull Hydration/Satiety into this slice.

## Repository handoff state

- Slice 6 implementation is accepted and merged.
- Slice 7 planning is complete and merged.
- Slice 7 implementation was independently accepted at exact HEAD `8173104582f69f79cdb46b70a3c78fd702d229aa` and merged through Forgejo PR #6; current `main` includes that implementation at merge commit `25756f5ffd6e50edc965fac51fdeae7997c1f746`.
- Slice 8 scope is Health only.
- Agent 10 — Story & Worldbuilding, Agent 20 — Gameplay Mechanics & Balance, and Agent 30 — UX / UI / Visual Design handoffs are complete.
- Agent 00 — Planner / Game Director has integrated the three specialist handoffs and reconciled them against the accepted Slice-7 implementation.
- **Slice 8 is implementation-ready.** No Slice-8 implementation PR exists yet; Agent 40 is the next implementation owner.

## Planning files

- `00-input.md` — shared scope, constraints and dependency gate.
- `10-story.md` — Agent 10 Story contract.
- `20-gameplay.md` — Agent 20 Gameplay contract.
- `30-ux.md` — Agent 30 UX contract.
- `00-integration.md` — completed Agent 00 final cross-discipline integration and authoritative Slice-8 implementation contract; it records the final reconciliation with accepted and merged Slice 7 and the **SLICE 8 IMPLEMENTATION READY** verdict.

## Hard boundaries

- No source-code implementation in this PR.
- No modification of Slice-7 implementation.
- No Hydration or Satiety.
- No persistent wounds, scars, disabilities or ordinary permanent max-Health progression.
- No broad healing, Herbalism, healer-faction, hospital or Life-magic system expansion.
- No automatic Method reveal from injury, near-death or death.
- No merge by planning agents.
