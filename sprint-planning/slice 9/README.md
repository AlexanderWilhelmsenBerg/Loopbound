# Slice 9 — Hydration, Satiety & exertion planning

## Scope

Slice 9 introduces the next two loop-local Survival pressures after Health:

- Hydration;
- Satiety;
- exertion-linked consumption;
- routine water/food supply use.

This workspace is planning-only. It does not implement source code and does not modify Slice-8 implementation work.

## Parallel planning model

- Slice 7 is shipped.
- Slice 8 planning is complete and merged.
- Slice 8 implementation proceeds separately.
- Slice 9 planning intentionally runs concurrently with Slice 8 implementation.
- Agent 10 — Story & Worldbuilding, Agent 20 — Gameplay Mechanics & Balance, and Agent 30 — UX / UI / Visual Design are parallel peers.
- No specialist waits for another specialist's READY verdict or missing handoff file.
- Agent 00 integrates only after all three specialist handoffs exist.
- Final Slice-9 implementation readiness requires reconciliation against the actual independently accepted Slice-8 implementation.

## Planning files

- `00-input.md` — shared Slice-9 scope, constraints and reconciliation gate.
- `10-story.md` — Agent 10 Story contract.
- `20-gameplay.md` — Agent 20 Gameplay contract.
- `30-ux.md` — Agent 30 UX contract.
- `00-integration.md` — future Agent 00 cross-discipline integration after all specialist handoffs exist.

## Hard boundaries

- No source-code implementation in this PR.
- No modification of Slice-8 implementation.
- Health remains owned by Slice 8 except for the defined zero-Hydration/Satiety interaction.
- No Fatigue, Stamina, sleep, temperature, encumbrance, disease, detailed nutrition, calories/macros/body weight, persistent metabolism upgrades, permanent thirst/hunger resistance, or new Health progression.
- No specialist blocks on another specialist's unfinished file.
- No merge by planning agents.
