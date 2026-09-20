# Slice 7 planning workspace

This directory is the only repository location for **Slice 7 — Method integration** planning inputs, specialist reports, integration decisions and implementation handoffs.

## Status at planning start

- Slice 5 implementation: **COMPLETE, independently accepted and merged on Forgejo**.
- Slice 6 planning: **COMPLETE and merged on Forgejo**.
- Slice 6 implementation: active in a separate implementation workstream.
- Slice 7 planning: **IN PROGRESS** until all required specialist handoffs and Agent-00 integration are complete.

The Slice-7 planning contract must be refreshed against the actual accepted Slice-6 implementation before it may be declared implementation-ready.

## Required specialist handoffs

All three are required:

- `10-story.md` — Agent 10: Method fiction, discovery/knowledge boundaries and sentry-alternative narrative coherence.
- `20-gameplay.md` — Agent 20: Method state semantics, prerequisites, interaction with Skill/Mastery, and one sentry alternative proof.
- `30-ux.md` — Agent 30: contextual Method discovery/locked/available/familiar presentation without hidden-alternative leakage.

Agent 00 integrates only after all three exist:

- `00-integration.md`

Do not skip Agent 10. The canonical plan calls for Story approval of Method fiction, and this workspace requires that approval as a committed handoff.

## Rules

- Planning only. Do not implement Slice 7 source code on this branch/PR.
- Current Forgejo repository state, `AGENTS.md`, `plan.md`, merged contracts and accepted implementations outrank stale notes or old GitHub PR numbering.
- Preserve Discovery / Knowledge / Skill / exact Mastery / broad Mastery / Method / magical Aptitude separation.
- Methods remain contextual solutions to actions/problems; do not create a global Method progression spreadsheet.
- Do not expose undiscovered alternatives merely because content definitions exist.
- Prefer extending the existing `ActionMethod` architecture over parallel solver/progression systems.
- Do not pull forward Slice 8 Health or later Survival mechanics.

## Exit condition

Slice 7 planning is **COMPLETE** only when:

1. `10-story.md` says Story ready;
2. `20-gameplay.md` says Gameplay ready;
3. `30-ux.md` says UX ready;
4. Agent 00 reconciles them in `00-integration.md`;
5. Agent 00 refreshes and reconciles against the actual independently accepted Slice-6 implementation;
6. no implementation-critical Story, Gameplay, UX, persistence or architecture decision is left for Agent 40 to invent.

Until then, Slice 7 planning remains in progress.
