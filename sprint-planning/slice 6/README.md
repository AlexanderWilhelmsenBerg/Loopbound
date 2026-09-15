# Slice 6 planning workspace

This directory is the only repository location for **Slice 6 — First teacher-raised ceiling vertical slice** planning inputs, specialist reports, integration decisions and implementation handoffs.

## Rules

- Planning only. Do not implement Slice 6 source code on this branch/PR.
- Current repository state, `AGENTS.md`, `plan.md`, merged contracts and accepted implementation outrank stale notes.
- Slice 5 implementation may proceed while Slice 6 planning runs. Every specialist must inspect the latest exact Slice-5 implementation state before finalizing readiness and identify any assumption that depends on Slice 5 landing as planned.
- All three design gates from `plan.md` are mandatory: **Agent 10 Story**, **Agent 20 Gameplay**, and **Agent 30 UX**.
- Preserve the accepted Discovery / Skill / Mastery / Method / magical Aptitude separation.
- Preserve Slice-5 no-overflow semantics: instruction may raise future learning potential, but must not release banked practice or directly award finished competence.
- Do not pull forward Slice 7's broader Method-integration work, Slice 8+ Survival systems, or wider Bellhollow content merely to demonstrate instruction.
- Use one believable Bellhollow teacher/curriculum chain and the smallest coherent vertical slice.

## Files

- `00-input.md` — Agent-00 scope/baseline input for all specialists.
- `10-story.md` — Agent 10 teacher fiction, reveal order and narrative prerequisite handoff.
- `20-gameplay.md` — Agent 20 instruction/ceiling/prerequisite/re-practice mechanics handoff.
- `30-ux.md` — Agent 30 teacher discovery, lesson interaction and renewed-learning presentation handoff.
- `00-integration.md` — Agent 00 cross-discipline reconciliation after all three specialist reports and after refreshing against the actual Slice-5 implementation.

Do not leave authoritative decisions only in chat.

## Exit condition

Slice 6 is implementation-ready only when:

1. `10-story.md`, `20-gameplay.md`, and `30-ux.md` all exist and are ready;
2. Agent 00 has reconciled them into `00-integration.md`;
3. the actual accepted Slice-5 implementation has been rechecked;
4. Agent 40 would not need to invent teacher fiction, access/prerequisite rules, ceiling mutation semantics, lesson behavior, persistence/reset behavior, or UX interaction rules.
