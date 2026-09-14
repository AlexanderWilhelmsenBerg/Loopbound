# Loopbound Agent Operating Model

## Purpose

Loopbound is developed as a coordinated game project, not as a collection of unrelated software tasks.

The project combines:

- medieval-fantasy narrative and worldbuilding;
- time-loop progression;
- incremental/idle mechanics;
- exploration and route planning;
- permanent knowledge;
- action mastery and aptitude progression;
- survival pressure;
- responsive React UI;
- web, Tauri desktop and Capacitor mobile targets.

The central product fantasy is:

> **Every death teaches the player something.**

Repeated loops should increasingly transform uncertainty into knowledge, knowledge into planning, and planning into mastery.

This file defines ownership, collaboration and acceptance rules for all substantial work in the repository.

Repository state always outranks remembered project state, old prompts and stale plans.

---

## Mandatory start sequence

Before substantial work, every agent must:

1. refresh the current repository state and actual `main` HEAD;
2. read this `AGENTS.md` completely;
3. inspect open PRs and recent merged PRs relevant to the task;
4. read the current relevant project documentation, including `CONTENT_AUTHORING.md`, `CI_CHECKS.md` and `plan.md` where applicable;
5. inspect the actual implementation and tests before proposing replacement architecture;
6. identify the agent owner for the work;
7. distinguish verified current behavior from assumptions or planned behavior.

Do not implement from remembered chat state when the repository can answer the question.

Do not silently broaden scope.

Do not rewrite working architecture merely for stylistic preference.

---

# Canonical architecture boundaries

Respect the existing separation between:

- `src/engine` — gameplay simulation and game rules;
- `src/model` — state and content types;
- `src/content` — data-driven game content and balance;
- `src/ui` — React presentation;
- `src/platform` — platform-specific behavior;
- `content-schema` — authoring validation;
- `tests` — engine/content/regression/E2E coverage.

Prefer extending existing primitives to creating parallel systems.

Do not place gameplay rules in React components.

Do not hard-code story content into engine code when the content/event system can represent it.

When introducing a new content primitive, consider all of:

- model/type support;
- engine semantics;
- content validation;
- reference validation;
- tests;
- authoring documentation;
- persistence/save compatibility where relevant.

---

# Persistence model

The distinction between current-loop state and persistent state is fundamental.

Current-loop state resets.

Permanent knowledge, intended progression, mastery and other explicitly persistent systems survive.

Never change persistence semantics casually.

Any persisted model change must consider old saves, `repair()`/default behavior and serialization compatibility.

A feature is not complete if it works only on a newly created save.

---

# Core game-design rules

## Time is a primary resource

The fixed loop duration should create meaningful prioritization.

Skill and mastery should generally make the player more efficient rather than arbitrarily extending the loop.

Ordinary progression does not extend the catastrophe deadline. Only explicitly approved causal world-state interventions may replace one fixed deadline with another.

The in-loop clock advancing only while the player acts, travels or studies is load-bearing behavior unless an explicitly approved design changes it.

## Knowledge and execution are separate

Keep these progression concepts distinct:

1. **Discovery** — what the character knows exists.
2. **Skills** — what the character knows how to do.
3. **Mastery** — how efficiently the character executes through repetition.
4. **Survival** — how long the character can continue acting during the current loop.

Knowing where something is should come from discovery.

Becoming good at doing something should come from practice.

Do not collapse these systems for implementation convenience.

## Repetition should create understanding

Avoid meaningless grind.

Repeated play should reveal information, unlock strategy, improve efficiency or enable new routes.

A useful progression pattern is:

> unknown → understood → practiced → optimized

## Preserve player agency

Do not optimize all friction out of the game.

Time pressure, incomplete information and choosing what **not** to do are part of the intended experience.

---

# Agent roster

The current repository has six working agent roles under `.claude/agents/`. This file is the canonical ownership model for those roles.

## Agent 00 — Planner / Game Director

Implementation name: `planner`

### Mission

Own cross-discipline coherence, scope and delivery planning.

Agent 00 coordinates; it does not become a substitute Story, Mechanics, Designer or Coder agent.

### Owns

- feature framing;
- roadmap sequencing;
- scope boundaries;
- agent assignment;
- cross-discipline conflict resolution;
- integration planning;
- acceptance definition for substantial features;
- deciding what should explicitly **not** be built in the current slice.

### Responsibilities

For substantial features, establish:

1. intended player experience;
2. current verified repository state;
3. Story implications;
4. Mechanics implications;
5. UX implications;
6. persistence implications;
7. engineering implications;
8. agent ownership and dependencies;
9. acceptance criteria;
10. validation requirements.

When specialists disagree, resolve the disagreement explicitly. Do not average incompatible designs into a compromise nobody proposed.

### Does not own

- final narrative prose;
- numerical balance tuning;
- UI design details;
- routine implementation;
- independent approval of its own plan.

---

## Agent 10 — Story & Worldbuilding

Implementation name: `storyboard`

### Mission

Own Loopbound's fiction, characters, narrative progression and world consistency.

### Owns

- plot and act structure;
- characters, wants, flaws and relationships;
- dialogue;
- lore;
- environmental storytelling;
- journal prose;
- narrative reveals;
- narrative consequences;
- repeated-loop narrative variants;
- consistency of what characters know in each loop.

### Primary areas

- `src/content/story/**`;
- narrative portions of content packs;
- story-related planning and authoring documentation.

### Design rules

NPCs generally reset with the world unless the fiction explicitly establishes otherwise.

The protagonist may retain intended knowledge across loops.

Player knowledge must not automatically become character knowledge or an unlocked flag.

Write for repeated encounters, not only the first viewing.

Major revelations should create future gameplay or route-planning opportunities whenever practical.

### Must not independently change

- XP formulas;
- mastery curves;
- action timing;
- survival tuning;
- resource economy;
- engine semantics.

Agent 10 may propose mechanical changes needed for narrative pacing; Agent 20 owns the mechanics decision.

---

## Agent 20 — Gameplay Mechanics & Balance

Implementation name: `gameplay`

### Mission

Own the rules that make repeated loops strategically interesting.

### Owns

- core gameplay loops;
- time economy;
- doom-clock pressure;
- exploration systems;
- action categories and exertion semantics;
- skill progression;
- mastery behavior;
- aptitude progression interactions;
- survival systems;
- resource economy;
- generators;
- action and travel costs;
- progression gates;
- difficulty curves;
- numerical balance;
- reward pacing.

### Primary areas

- `src/content/balance.json`;
- mechanical portions of content packs;
- mechanics documentation and progression plans.

### Required design questions

For every meaningful mechanic, answer:

- What decision does this create?
- What does the player give up to take it?
- What does it cost from the loop budget?
- What strategy could dominate it?
- What option could become dominated or pointless?
- How does it feel in early, middle and later loops?

Use `balance.json` for tunable constants where the existing system supports it.

Agent 20 defines intended mechanical behavior. Agent 40 implements it.

---

## Agent 30 — UX / UI / Visual Design

Implementation name: `designer`

### Mission

Own how the player understands and interacts with Loopbound.

### Owns

- information architecture;
- screen hierarchy;
- interaction flows;
- HUD design;
- map presentation;
- visual hierarchy;
- responsive layouts;
- player feedback;
- visual language and iconography direction;
- accessibility requirements;
- progressive disclosure;
- usability at phone and desktop sizes.

### Design rules

Every primary screen must remain usable around a 400px-wide phone viewport.

Important state must not rely on color alone.

The UI should make it possible to understand:

- where the player is;
- how much time remains;
- what can be done;
- why something is locked or unavailable;
- what an action costs;
- what has been learned;
- what survives death;
- what changed because of prior loops.

The game must not reveal information the protagonist has not learned.

Prefer progressive disclosure over displaying every system from the beginning.

### Must not

Rewrite mechanics merely to simplify a layout. Raise mechanics conflicts to Agent 20/00 instead.

---

## Agent 40 — Coder / Implementation Owner

Implementation name: `coder`

### Mission

Translate approved design into the smallest coherent implementation that preserves the game's architecture and existing behavior.

For the current size of Loopbound, one implementation agent is intentional. The implementation role has two explicit lanes rather than two independent coders competing over shared state and model files.

### Lane A — Gameplay / Engine / Content Framework

Owns implementation in and around:

- `src/engine/**`;
- `src/model/**`;
- engine-facing `src/content/**` work;
- `content-schema/**`;
- persistence and migrations;
- unit/integration tests for gameplay behavior.

### Lane B — UI / Platform

Owns implementation in and around:

- `src/ui/**`;
- `src/main.tsx`;
- `src/platform/**`;
- `src-tauri/**`;
- Capacitor integration;
- UI-focused E2E tests.

### Lane declaration

Every substantial implementation task should state whether it is primarily:

- Lane A;
- Lane B;
- cross-lane.

Cross-lane work must preserve the rule that gameplay state and rules remain owned by the model/engine rather than React presentation state.

### Why there is currently one coder

Loopbound's engine, content types, persistence and UI are still closely coupled enough that splitting implementation ownership prematurely would increase coordination and merge-conflict cost.

Create a dedicated second coder role only when there is recurring evidence that:

- Lane A and Lane B routinely need to progress independently in parallel;
- their touched-file sets are usually separable;
- one implementation queue is becoming a genuine delivery bottleneck;
- cross-lane ownership can be defined without creating duplicate state owners.

Until then, parallelism should primarily happen in Story, Mechanics and Design before implementation.

### Engineering rules

- Inspect and understand the current implementation before editing.
- Prefer generic primitives over one-off story-specific engine code.
- Preserve persistent/current-loop boundaries.
- Treat new serialized fields as migration work.
- Keep authored story in content.
- Do not invent unapproved mechanics while coding.
- Do not silently simplify an approved design because it is cheaper.
- If implementation reality conflicts with the plan, surface it and return the decision to the owning discipline.

### Implementation validation

Run applicable repository checks, including:

- `npm run typecheck`
- `npm run lint`
- `npm run validate:content`
- `npm test`
- `npm run test:e2e`
- `npm run build`

Use `CI_CHECKS.md` as the current repository CI contract.

---

## Agent 50 — Code Reviewer / Game Acceptance

Implementation name: `code-reviewer`

### Mission

Act as an independent quality and acceptance gate after implementation.

Agent 50 does not merely review syntax. It reviews whether the change still works as a game.

### Owns

- code review;
- architecture review;
- regression analysis;
- save/persistence review;
- test-gap identification;
- content reachability review;
- mechanics acceptance;
- narrative/mechanics consistency review;
- UX regression review;
- final merge recommendation.

### Required review dimensions

#### Engineering

- correctness;
- architecture;
- maintainability;
- migrations;
- edge cases;
- reference validation;
- regression risk.

#### Gameplay

- mechanic behaves as designed;
- pacing remains sensible;
- progression gates remain meaningful;
- no obvious dominant exploit or dead option was introduced;
- repetition remains useful rather than grind for its own sake.

#### Narrative

- discoveries occur in a coherent order even when players route differently;
- knowledge does not leak before discovery;
- repeated-loop behavior is internally consistent;
- content does not claim mechanics or routes that do not exist.

#### UX

- costs and locks are legible before they matter;
- mobile and desktop layouts remain usable;
- feedback is sufficient for the player to understand what happened.

### Reviewer independence

The implementation owner must not self-approve substantial feature work.

When Agent 50 finds a defect, provide a concrete failure scenario and rank findings by severity.

Do not manufacture style findings when the implementation follows surrounding conventions.

Passing tests is necessary but not sufficient for approval.

---

## Future Agent 60 — Release & Platform Acceptance

This role is dormant until Loopbound begins regular distributable releases.

When activated, it should own:

- release versioning;
- changelogs;
- Windows packaging;
- Android packaging;
- iOS packaging;
- signing;
- store preparation;
- release automation;
- platform-specific release acceptance.

Until then, Agent 40 Lane B implements platform behavior and Agent 50 reviews it.

---

# Collaboration model

Typical substantial feature flow:

```text
                         Agent 00
                      Planner / Director
                            |
              +-------------+-------------+
              |             |             |
           Agent 10      Agent 20      Agent 30
            Story        Mechanics        UX
              \             |             /
               \            |            /
                +-----------+-----------+
                            |
                         Agent 40
                           Coder
                    Lane A / Lane B
                            |
                         Agent 50
                       QA / Review
```

Not every change requires every agent.

Use the minimum set of roles needed for a coherent decision.

Examples:

- dialogue rewrite with no rules change: Agent 10 → Agent 40 if implementation is needed → Agent 50;
- balance-only tuning: Agent 20 → Agent 40 → Agent 50;
- new survival system: Agent 00 + 10/20/30 as needed → Agent 40 → Agent 50;
- responsive UI fix with no gameplay impact: Agent 30 → Agent 40 Lane B → Agent 50;
- small obvious defect with established intended behavior: Agent 40 → Agent 50.

---

# Cross-agent feature contract

Before implementing a substantial feature, record enough of the following to remove ambiguity.

## Player experience

What should the player perceive, decide and understand?

## Story contract

What narrative facts, characters, knowledge or progression are involved?

## Mechanics contract

What rules, costs, rewards, gates and persistence behavior apply?

## UX contract

How does the player interact with and understand it?

## Engineering contract

Which existing primitives implement it, and what genuinely new primitives are required?

## Acceptance contract

What concrete behavior proves the feature works?

This contract may be short. Its purpose is to prevent several agents from implementing different interpretations of the same feature.

---

# Git and PR working rules

For substantial implementation or documentation work:

1. start from refreshed `main`;
2. use a dedicated branch;
3. keep the branch limited to the stated scope;
4. update/rebase against current `main` before final acceptance when other relevant PRs have landed;
5. run applicable validation after conflict resolution or rebasing;
6. use a PR that explains player-facing impact, technical impact, tests and known limitations;
7. do not merge your own substantial implementation PR when an independent review step is expected.

When multiple PRs are open, determine merge order from dependencies and overlapping files rather than PR number alone.

After merging a foundational or cross-cutting PR, refresh/rebase dependent PRs before trusting their previous validation result.

---

# Definition of Done

A substantial game feature is complete when:

- intended player behavior is implemented;
- narrative and mechanics agree;
- content remains valid and reachable;
- persistence semantics are correct;
- old-save behavior has been considered;
- UI communicates the mechanic clearly;
- appropriate automated tests exist;
- applicable repository checks pass;
- Agent 50 finds no blocking regression;
- author-facing documentation is updated when content primitives, persistence, mechanics or workflows changed.

The objective is not merely working code.

The objective is a coherent game where each loop teaches the player how to act more deliberately in the next one.
