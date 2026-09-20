# Slice 6 — First teacher-raised ceiling vertical slice planning input

**Owner:** Agent 00 — Planner / Game Director  
**Implementation owner after planning acceptance:** Agent 40  
**Independent implementation acceptance:** Agent 50  
**Planning status:** specialist readiness may proceed in parallel with Slice-5 implementation

## Repository baseline

Planning begins from post-Slice-5-planning `main`:

`7e24529b2a9e419218d2a1423d832b1bf587c8ef`

Slice 1–4 are implemented and merged. Slice 5 planning is accepted and merged. Slice 5 implementation is the active implementation workstream on:

`feature/slice-5-applied-skill-learning`

Before finalizing any Slice-6 handoff, refresh current `main`, the latest exact Slice-5 implementation branch/PR, and relevant code. Repository state outranks this recorded SHA.

## Canonical Slice-6 scope

From `plan.md`:

- use one believable Bellhollow teacher/curriculum chain;
- earn access through authored prerequisites/demonstration;
- lesson raises learning potential and/or unlocks approved curriculum/Method;
- lesson does **not** grant completed Skill competence;
- practice afterward proves renewed learning.

Acceptance:

> the full **need → source → instruction → renewed-practice** loop works across resets and does not resemble buying XP levels.

All three design gates are mandatory:

- **Agent 10 — teacher fiction / reveal / narrative prerequisites**;
- **Agent 20 — instruction mechanics / ceiling mutation / renewed-learning balance**;
- **Agent 30 — discovery / lesson interaction / post-instruction learning UX**.

Agent 00 integrates only after all three reports exist.

## Inherited Slice-5 contract

Slice 6 must build on the accepted Slice-5 contract rather than redefine it.

The accepted Slice-5 planning establishes, subject to the actual implementation being rechecked:

- production mundane Skill: `swordsmanship`;
- persistent competence, current ceiling and known state;
- competence design scale `0..100`;
- initial self-taught Swordsmanship ceiling `25`;
- lived-time, fractional, diminishing learning;
- literal finite self-taught plateau with no banked overflow;
- challenge relevance for broad Skill learning;
- exact Mastery and broad Combat Mastery remain independent;
- Swordsmanship may improve relevant execution time without raising Mastery caps;
- `Self-taught limit reached` is distinct from challenge irrelevance;
- plateau may truthfully communicate that new instruction or insight is needed without revealing a source;
- no specific teacher, teacher location, curriculum or next ceiling is revealed in Slice 5;
- no prior grind is released when a future ceiling rises: **new practice after instruction is required**.

Slice 6 is the first slice allowed to make one real instruction source concrete.

## Required Story questions — Agent 10

Agent 10 must define the smallest believable Bellhollow teacher/curriculum chain.

At minimum settle:

- which existing or newly-authorized Bellhollow character fills the teacher role, grounded in current canon rather than invented casually;
- why that person can credibly teach Swordsmanship;
- how the protagonist learns that this person/source may help only after the current plateau/need is legitimate knowledge;
- what prerequisites or demonstration make the teacher willing/able to teach;
- what the lesson fictionally consists of;
- what the protagonist learns conceptually from the lesson without receiving finished competence;
- whether the lesson unlocks only raised learning potential or also one narrowly approved curriculum/Method;
- what remains unknown after the lesson;
- how the teacher/source and learned principle remain meaningful across loop resets while physical conversation/lesson circumstances reset;
- what existing Bellhollow/Hollow story text needs the smallest update, if any.

Do not turn Bellhollow into a trainer menu. Do not invent a school/guild/tree of trainers. Do not expose later-act institutions.

## Required Gameplay questions — Agent 20

Agent 20 must make the instruction mechanics implementation-ready.

At minimum settle:

- exact prerequisite/demonstration gates for the first lesson;
- whether the protagonist must first reach the self-taught plateau, merely approach it, or satisfy another authored capability/knowledge requirement;
- exact persistent ceiling change caused by the lesson;
- initial raised ceiling value and whether it is a provisional playtest seed;
- idempotency: repeated lesson execution across loops must not stack the same ceiling raise indefinitely;
- whether the lesson consumes in-loop time/resources and how much;
- whether lesson repetition after the permanent lesson outcome provides any benefit;
- whether the lesson grants **zero immediate competence** as expected;
- proof that new practice after the lesson resumes the existing Slice-5 learning curve toward the raised ceiling;
- what happens to competence already at/above the old ceiling;
- old-save/default/repair semantics for instruction state;
- how prerequisites are represented using existing condition/effect/content primitives;
- whether one curriculum/Method unlock is genuinely needed in Slice 6; if not, explicitly keep it out and leave broader Method work to Slice 7;
- deterministic tests proving need → source → instruction → renewed practice.

Preserve Slice-5 no-overflow semantics. The lesson must never cash out old plateaued practice.

## Required UX questions — Agent 30

Agent 30 must define the minimum truthful interaction from plateau to renewed practice.

At minimum settle:

- how the player discovers/recognizes the teacher/source without premature map/journal leakage;
- what the Learning surface says once a real source of instruction is known;
- how lesson prerequisites/demonstration are communicated before commitment;
- lesson action presentation: time/cost, availability, lock reason and consequence truth;
- wording that clearly says instruction **raises learning potential** rather than directly granting Skill competence;
- immediate post-lesson feedback that does not look like buying a Skill level;
- how the Swordsmanship row changes from `Self-taught limit reached` to a renewed-learning state;
- how the player can see that actual competence remains unchanged until later practice;
- how renewed practice feedback proves the lesson mattered;
- what persists visibly across reset and what physical interaction must be repeated or need not be repeated;
- 400 CSS px / 1.3× text-scale behavior, touch accessibility and non-color-only states.

Do not build a teacher-selection dashboard, curriculum tree, or global training marketplace.

## Cross-discipline decisions Agent 00 must later reconcile

The specialist reports must converge on one implementation contract for:

1. teacher/source identity and reveal boundary;
2. prerequisite/demonstration chain;
3. lesson duration/cost and repeatability;
4. persistent lesson/instruction state;
5. exact ceiling mutation and idempotency;
6. whether any Method/curriculum unlock belongs in this slice;
7. lesson narrative vs mechanical effect;
8. post-lesson Learning UI state;
9. reset behavior;
10. renewed-practice acceptance.

## Architecture constraints

Prefer extending existing primitives:

- content-authored actions/events/conditions/effects;
- Skill persistent progress helpers;
- existing Story/Knowledge flags where semantically correct;
- existing `ActionMethod` only if a narrowly approved Method unlock is actually part of this vertical slice.

Do not create:

- a separate teacher subsystem merely for one lesson;
- a generic shop/XP-purchase system;
- a second Skill progression engine;
- a second curriculum state machine when existing content/event primitives suffice.

Physical current-loop state resets. Intended permanent learning/instruction outcomes persist only when explicitly approved.

## Explicit non-goals

Do not plan or implement in Slice 6 unless required by the smallest vertical slice:

- multiple teachers;
- a trainer catalogue;
- generalized curriculum trees;
- broad Method integration beyond one explicitly approved lesson outcome;
- a second mundane Skill;
- Health/Hydration/Satiety;
- Survival drain;
- wider Bellhollow content expansion;
- later rescue/deadline work;
- Routine Compression;
- magical Aptitude/Skill conflation.

Slice 7 owns broader Method integration. Slice 8+ owns Survival systems.

## Planning outputs

All authoritative Slice-6 handoffs must be committed under:

`sprint-planning/slice 6/`

Required specialist outputs:

- `10-story.md`
- `20-gameplay.md`
- `30-ux.md`

Agent 00 integrates them later into:

- `00-integration.md`

Do not declare Slice 6 implementation-ready without all three specialist handoffs and a refresh against the actual accepted Slice-5 implementation.
