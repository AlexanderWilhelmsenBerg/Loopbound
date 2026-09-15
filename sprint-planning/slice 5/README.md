# Slice 5 planning workspace

This directory is the only repository location for **Slice 5 — Applied Skill learning + self-taught plateau** planning inputs, specialist reports, integration decisions and implementation handoffs.

## Rules

- Planning only. Do not implement Slice 5 source code on this branch/PR.
- Current repository state, `AGENTS.md`, `plan.md`, merged contracts and accepted implementation outrank stale notes.
- Slice 4 implementation may proceed while Slice 5 planning runs. Every specialist must inspect the latest exact Slice-4 implementation state before finalizing readiness and identify any assumption that depends on Slice 4 landing as planned.
- Preserve the settled Discovery / Skill / Mastery / Method / magical Aptitude separation.
- Do not pull forward the Slice-6 teacher-raised-ceiling vertical slice. Slice 5 owns self-taught learning and plateau behavior only.
- Do not invent story revelations, teachers, Methods, Survival systems or later-act content merely to demonstrate the Skill system.

## Files

- `00-input.md` — Agent-00 scope/baseline input for all specialists.
- `10-story.md` — Agent 10 knowledge/reveal/story-boundary handoff.
- `20-gameplay.md` — Agent 20 learning, plateau, challenge-relevance and performance handoff.
- `30-ux.md` — Agent 30 Learning/Mastery presentation handoff.
- `00-integration.md` — Agent 00 cross-discipline integration after specialist reports and after refreshing against the actual Slice-4 implementation.

If another discipline is genuinely required, add its handoff in this directory using the owning agent number. Do not scatter Slice-5 planning across unrelated docs or chat-only decisions.

## Exit condition

Slice 5 is implementation-ready only when Agent 00 has reconciled Story, Gameplay and UX into `00-integration.md`, has rechecked the actual accepted Slice-4 implementation, and no implementation-critical rule is left for Agent 40 to invent.
