# Slice 4 planning workspace

This directory is the only repository location for **Slice 4 — General Skill foundation** planning inputs, specialist reports, integration decisions and implementation handoffs.

## Rules

- Planning only. Do not implement Slice 4 source code on this branch/PR.
- Current repository state, `AGENTS.md`, `plan.md`, merged contracts and accepted implementation outrank stale notes.
- Slice 3 may still be under implementation while Slice 4 planning runs. Every specialist must inspect the latest exact PR #39 state before finalizing a readiness conclusion and call out any assumption that depends on Slice 3 landing as planned.
- Do not reopen the settled Discovery / Skill / Mastery / Method distinction from PR #33 unless current code creates a concrete contradiction.
- Do not infer historical Mastery into Skill competence. Any conversion requires an explicit Gameplay decision; current Slice-4 scope expects no conversion.
- Do not pull forward applied Skill learning, self-taught plateaus, teachers, challenge relevance or Skill balance effects from Slice 5+.

## Files

- `00-input.md` — Agent-00 scope/baseline input for all specialists.
- `20-gameplay.md` — Agent 20 Gameplay readiness handoff.
- `30-ux.md` — Agent 30 UX/presentation readiness handoff.
- `00-integration.md` — Agent 00 cross-discipline integration/reconciliation after specialist reports.

If another discipline is genuinely required, add its input/handoff in this same directory with the owning agent number in the filename. Do not scatter Slice-4 planning across chat-only handoffs or unrelated docs.

## Exit condition

Slice 4 is implementation-ready only when Agent 00 has reconciled the specialist reports into `00-integration.md` and no implementation-critical Gameplay, UX, persistence or content-authoring decision is left for Agent 40 to invent.
