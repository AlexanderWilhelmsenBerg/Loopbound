# Slice 5 — Applied Skill learning + self-taught plateau planning input

**Owner:** Agent 00 — Planner / Game Director  
**Implementation owner after planning acceptance:** Agent 40  
**Independent implementation acceptance:** Agent 50  
**Planning status:** specialist readiness may proceed in parallel with Slice-4 implementation

## Repository baseline

Planning begins from post-Slice-4-planning `main`:

`542df1b2d5560131a210564fbf4a4fb13ee3d09c`

Slice 1–3 are implemented and merged. Slice 4 planning is accepted and merged. Slice 4 implementation is the active implementation workstream.

Before finalizing any Slice-5 handoff, refresh current `main`, the latest exact Slice-4 implementation branch/PR, and relevant code. Repository state outranks this recorded SHA.

## Canonical Slice-5 scope

From `plan.md`:

- prove one Act-1 Skill through real relevant practice;
- implement the minimum Skill→action-performance contract: Skill improves transferable performance, exact Mastery remains bounded familiarity with the exact problem, existing broad group Mastery remains modest execution familiarity, and Method selects the solution profile rather than acting as another generic progression multiplier;
- implement diminishing Skill learning toward the current self-taught ceiling;
- stop productive broad Skill learning at the plateau with no banked overflow;
- keep exact Mastery able to progress independently until its own cap;
- apply challenge relevance so a solved/trivial sentry ceases to be an optimal source of broad Swordsmanship learning even though the encounter remains physically repeatable.

Acceptance from `plan.md`:

- the player can understand “I am still learning this exact problem, but this is no longer teaching me broader technique,” or the reverse, when those states diverge;
- a higher relevant Skill has a real transferable performance effect even at zero exact Mastery;
- a trivialized sentry is not an infinite optimal broad-Skill training target.

## Settled Slice-4 foundation assumptions

The accepted Slice-4 planning contract establishes, subject to the actual implementation being rechecked:

- formal mundane `SkillDef` exists separately from Mastery and magical Aptitude;
- production `swordsmanship` is the first real future Skill definition;
- persistent Skill competence is finite, non-negative, fractional-capable and defaults to zero;
- missing Skill state resolves to zero;
- no historical Mastery/Aptitude/story progress converts into Skill competence;
- Skill competence persists across loop reset;
- Slice 4 has no production earning route, no Skill performance effect, no learning ceiling and no player-facing Skill UI;
- `skillAtLeast` is the only accepted Slice-4 Skill condition;
- no generic Skill mutation effect is approved in Slice 4.

Slice 5 activates this dormant foundation. It must not reinterpret what Slice 4 persisted.

## Required Story questions — Agent 10

Slice 5 is the first point where `swordsmanship` can become meaningfully learned and therefore legitimately player-known/player-visible. Agent 10 must settle the smallest knowledge/reveal contract without pulling forward Slice 6 teachers.

At minimum decide:

- what fictionally makes the protagonist recognize “Swordsmanship” as a broad learnable competence rather than merely repeated sentry familiarity;
- whether that recognition occurs on first relevant practice, after a small amount of practice, after observing transferable improvement, or through another existing fiction-supported cue;
- what the protagonist may truthfully know about self-teaching slowing/plateauing before any teacher is discovered;
- what must remain unknown about future teachers/curricula;
- how the west sentry can serve as an early practice source without becoming a lore vending machine;
- whether any existing Act-1 text/journal wording needs a narrow update to make the Skill reveal believable.

Do not invent a Bellhollow teacher, curriculum, teacher identity or instruction scene; those belong to Slice 6.

## Required Gameplay questions — Agent 20

Agent 20 must define the complete applied-learning contract so Agent 40 does not invent:

- which real Act-1 actions/methods contribute Swordsmanship practice and by how much conceptually;
- the learning-unit representation and authoritative write path;
- self-taught ceiling representation and initial Swordsmanship ceiling;
- diminishing learning curve toward that ceiling;
- exact no-overflow semantics at the plateau;
- challenge-relevance rule and how it is measured;
- how exact Mastery and broad group Mastery remain independent from Skill gain;
- the minimum transferable Skill→performance effect and how it combines with exact/broad Mastery and Method;
- how a non-zero Skill affects a new relevant action at zero exact Mastery;
- how the sentry becomes a poor/zero broad-Skill source once trivialized while remaining repeatable and still potentially relevant to exact Mastery if not capped;
- persistence/old-save semantics for new ceiling/learning state;
- validation/content-authoring requirements;
- required balance seeds and which are provisional playtest constants.

Do not design teacher-raised ceilings yet. Slice 6 owns raising the ceiling.

## Required UX questions — Agent 30

Slice 5 is the first slice where formal mundane Skill becomes meaningfully player-facing.

Agent 30 must define:

- when Swordsmanship becomes visible under the accepted knowledge rule;
- whether this is the point to evolve the existing Mastery destination into the progressively disclosed **Learning** destination, or whether a smaller presentation is more truthful;
- how Skill and Mastery appear together without implying they are the same progression;
- how to communicate active broad learning, slowing learning, and self-taught plateau;
- how to communicate divergence such as exact `✓ Fully familiar` while Swordsmanship still learns, or Swordsmanship plateaued while exact Mastery still grows;
- how to communicate “needs instruction” without naming or implying an undiscovered teacher/source;
- how resulting action time/performance remains understandable without exposing an unreadable multiplier spreadsheet;
- 400 CSS px / 1.3× text-scale behavior and non-color-only plateau states.

Do not create teacher UI or a global Methods spreadsheet.

## Cross-system boundaries

Slice 5 must preserve:

- Discovery/Knowledge ≠ Skill;
- Skill ≠ exact Mastery;
- Skill ≠ broad group Mastery;
- Skill ≠ Method;
- Skill ≠ magical Aptitude;
- exact Mastery caps remain finite and are not raised by Skill;
- broad group Mastery remains under its existing rules unless an explicit approved Slice-5 interaction says otherwise;
- Methods remain contextual solution profiles.

## Explicit non-goals

Do not implement or require in Slice 5 planning:

- teacher-raised ceilings;
- named teacher/curriculum implementation;
- instruction scenes;
- new teacher Methods;
- Health/Hydration/Satiety;
- Survival drain;
- wider Bellhollow content expansion;
- later rescue/deadline work;
- Routine Compression;
- new magical Skill/Aptitude conflation.

## Planning outputs

All authoritative Slice-5 handoffs must be committed under:

`sprint-planning/slice 5/`

Expected specialist outputs:

- `10-story.md`
- `20-gameplay.md`
- `30-ux.md`

Agent 00 integrates them later into:

- `00-integration.md`

Do not leave final decisions only in chat.
