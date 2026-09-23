# Slice 10 — Shared planning input

## Delivery context

Slice 8 is shipped. Slice 9 planning is merged and Slice 9 implementation proceeds independently. Slice 10 is planning-only until the independently accepted Slice-9 implementation is reconciled into final readiness.

Agents 10, 20 and 30 are parallel peers. Each specialist starts from current repository state and finishes their own handoff without waiting for the others. Agent 00 performs cross-discipline reconciliation after all three handoffs exist.

Do not implement Slice 10 here. Do not modify Slice 9 implementation. Do not merge.

## Canonical scope

From `plan.md`:

- author the **smallest** set of POIs, teacher interactions, supplies, shortcuts and alternate Methods needed to exercise systems already built;
- reuse validated content primitives rather than expanding `src/content/index.ts` into the primary authoring layer;
- keep Bellhollow a **community**, not a trainer menu.

Acceptance:

> **The Hollow evolves from dangerous uncertainty into a compact, efficient launch route through learned systems rather than raw stat grind.**

## Product goal

Slice 10 is a focused production proof, not “all Bellhollow content.”

The intended expansion should make existing systems combine:

- retained Knowledge turns places into reliable preparation;
- Skill and Mastery improve execution without replacing discovery;
- Methods remain contextual and knowledge-gated;
- Health, Hydration and Satiety create route/preparation decisions;
- physical supplies and NPC state reset with the loop;
- source/route knowledge and intended progression persist;
- repeated loops become better planned rather than merely higher-stat.

## Audit before invention

Specialists must inspect the current production Hollow and Bellhollow before proposing new content, including:

- Hollow exploration milestones and Journal Knowledge;
- The Cold Spring;
- the hunter campsite / known sword route;
- the western sentry and current Methods;
- Hollow ↔ Bellhollow ↔ Forest Path travel;
- Bellhollow exploration milestones;
- Serah Rook and current instruction;
- current Maren, Poll, Sema and market/community fiction;
- current resources/supplies;
- the latest Slice-9 implementation candidate.

Prefer extending existing places and people. A POI should ideally serve more than one purpose. Do not add decorative checklist content.

## Discipline boundaries

Story owns fiction, character/community role, legitimate Knowledge ordering, environmental storytelling and reset-consistent NPC behavior.

Gameplay owns numerical costs, resource economy, route-time effects, learning balance and whether a proposal creates a healthy decision rather than a dominant option.

UX owns disclosure, interaction hierarchy, responsive presentation and prevention of hidden-information leaks.

Agent 00 resolves conflicts explicitly rather than averaging incompatible designs.

## Guardrails

- No new foundational subsystem unless existing primitives genuinely cannot represent the content.
- No NPC persistent memory unless explicitly established by Story.
- No public-well/water addition merely because it is plausible; add it only if it improves the route.
- No trainer marketplace, curriculum directory or Skill-for-currency fiction.
- Authored Method existence is not protagonist Knowledge.
- A shortcut must be believable route knowledge, exact familiarity or an explicit physical world change — never teleportation.
- Do not pull Slice 11 forward: no rescue completion, terminal-coupling resolution, failed-salvation reveal, 36-hour rescue deadline UI or corrected 120-hour state.

## Required handoffs

- `10-story.md` — current-state audit, minimal Story content set, exact POIs, NPC/community interactions, teacher decision, supply fiction, shortcuts, Method decision, Knowledge reveals, reset/persistence, Slice-11 exclusions and Agent-00 dependencies.
- `20-gameplay.md` — smallest healthy mechanics/content package, route/supply/shortcut balance, persistence and exploit/dominance review.
- `30-ux.md` — discovery/route/community presentation, progressive disclosure, accessibility and responsive acceptance.

Each specialist ends READY unless blocked by a real discipline-owned issue. Missing peer files are never a blocker.
