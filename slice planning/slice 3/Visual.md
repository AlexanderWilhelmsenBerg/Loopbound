# Slice 3 — Visual / UX implementation handoff

**Owner:** Agent 30 — UX / UI / Visual Design  
**Implementation owner:** Agent 40 — Coder / Implementation Owner  
**Status:** **UX READY**  
**Scope:** Slice 3 — Finite exact-Mastery endpoint

This document records the minimum truthful player-facing presentation required for Slice 3. It is an implementation handoff, not a new mechanics specification. Gameplay rules and endpoint values remain owned by Agent 20 and the canonical gameplay documentation.

## Review baseline

The UX review was performed against the post-Slice-1 UI and the current Slice-3 contract in `plan.md`.

Relevant current surfaces:

- `src/ui/views/MemoryView.tsx` — Mastery presentation;
- `src/ui/views/WorldView.tsx` — current actions and method execution;
- `src/ui/views/MapView.tsx` — known routes, resulting travel time/speed and region action-type summaries;
- `src/ui/styles.css` — responsive behavior.

The existing UI structure is sufficient. Slice 3 does **not** require a new progression dashboard, mastery modal, endpoint meter, extra HUD row or encounter-information panel.

## UX intent

The player must be able to distinguish these two truths:

1. **I can still do this again.**
2. **Repeating this exact problem will no longer make me more familiar with this exact problem.**

The finite endpoint therefore needs a small semantic completion state while leaving the normal action/travel controls available whenever the action remains physically repeatable.

Do not imply that reaching exact familiarity means the protagonist now knows every possible fact, method, shortcut, encounter phase or future event associated with that content.

## Canonical player-facing completion state

Use the ordinary-language state:

> **✓ Fully familiar**

Use both the checkmark and the words. Colour may reinforce the state, but completion must not rely on colour alone.

Avoid internal/mechanical language such as:

- `cap reached`;
- `MAX`;
- `100%`;
- `20 / 20` or any authored endpoint denominator;
- `remaining repetitions`;
- `mastery ceiling` in routine player-facing rows.

`Fully familiar` means that further repetition of this exact task/problem/local route will not increase that exact familiarity. It does **not** mean that broad-group familiarity, future formal Skills or other systems can never change execution performance.

## Memory / Mastery surface

The current `MemoryView` is the correct canonical place to expose the exact endpoint.

### Incomplete exact task

Preserve the existing style while exact familiarity can still grow, for example:

> **Deal with the bandit sentry** · 7 practice            **2.31×**

### Complete exact task

When the exact endpoint is reached, replace the practice-growth text with the completion state rather than adding a new row:

> **Deal with the bandit sentry** · ✓ Fully familiar            **4.00×**

The exact displayed speed must come from the implemented mechanics. The example value above is illustrative only; Agent 30 does not define the numerical endpoint.

### Local route familiarity

Use the same treatment in the existing `Local route knowledge` section:

> **Routes around the Hollow** · ✓ Fully familiar            **4.00×**

Keep the existing local-region granularity (`Routes around <known region>`) unless Gameplay changes the underlying route-familiarity model. Do not invent per-edge mastery UI if the engine still stores local familiarity by origin region.

### Explanation text

The Mastery screen should explain the completed state using existing explanatory space rather than adding permanent chrome. The minimum useful wording is:

> **Fully familiar** means repeating that exact task or local route will not make it more familiar. You can still do it again.

This sentence can be integrated into the current Mastery description or section help text. Do not create a permanent extra status row solely for it.

## Action/task endpoint

**UI change required:** yes, but only on the existing Mastery/Memory presentation.

Do not add `Fully familiar` badges to every action or method button in `WorldView`.

Where an action remains available, its normal action/method control should remain executable and continue to show its truthful resulting time/cost. That existing control communicates **“I can still do this again.”** The Mastery row communicates **“this exact repetition no longer teaches more exact familiarity.”**

Do not freeze or relabel the total resulting action speed as `maxed`. Broad group familiarity remains a separate system and may continue changing the final execution result after exact familiarity has stopped growing.

## Sentry / exact encounter endpoint

For the sentry, use the normal exact-task state:

> **Deal with the bandit sentry** · ✓ Fully familiar

Do not create a special encounter-completion panel.

Prefer **Fully familiar** over an unqualified player-facing **Fully understood** for the sentry. `Fully understood` can incorrectly imply knowledge of encounter structure or alternatives the protagonist has never observed.

Reaching the exact sentry endpoint must **not** reveal:

- hidden future attacks;
- unobserved attack patterns or phases;
- undiscovered Methods;
- how many Methods exist;
- empty or locked slots that imply missing Methods;
- authored encounter denominators;
- future alternatives simply because they exist in content.

The completion state means the protagonist has extracted the maximum exact familiarity available from repeating the problem they actually know. It does not grant omniscience about the encounter.

## Route / travel endpoint

**UI change required:** yes, on the existing local-familiarity row in Mastery/Memory only.

Do not turn the Routes map into a mastery-completion map. In particular, do not add:

- region completion percentages;
- route-mastery bars;
- completion rings around region nodes;
- undiscovered route silhouettes;
- `3 / 5 routes mastered` style counters;
- hidden-shortcut indicators;
- any denominator based on authored routes or Knowledge the protagonist has not discovered.

The existing Routes surface should continue showing legitimate known places, known connections and the **actual resulting travel time/speed**. Active journey percentage is execution progress for the journey currently being performed and is not the Slice-3 familiarity denominator; it may remain.

`Routes around <region> · ✓ Fully familiar` must not mean that travel speed can never improve again. Existing broad travel-group familiarity remains separate unless Gameplay explicitly changes it.

Discovery/Knowledge continues to decide whether a route/place exists for the protagonist informationally. Exact route familiarity only describes repeated execution of routes already legitimately available.

## Existing truth leak to correct during Slice 3 acceptance

`src/ui/views/MapView.tsx` currently derives region action-type chips using `actionTypes(action)`, which iterates **all authored `action.methods`** and infers labels such as Combat, Stealth and Magic from their authored method data.

That means a known action can indirectly advertise the existence/nature of an undiscovered authored Method. For the sentry, for example, a category chip can reveal that a Stealth or Magic approach exists before the protagonist has legitimately discovered that approach.

This violates the Slice-3 boundary that exact completion must not reveal undiscovered Methods.

### Required correction

The smallest acceptable fix is:

- action-type summaries may only derive from information the protagonist is legitimately allowed to know;
- hidden authored Methods must not contribute categories merely because they exist in content;
- do **not** solve the leak by rendering hidden Methods, locked Method slots or counts of missing Methods.

Use the existing discovery/availability semantics or another already-approved truthful source. Do not introduce a second UI-only knowledge model.

This correction is a truthfulness requirement, not a request for a new method-discovery feature.

## Narrow-screen / text-scale requirements

Acceptance must hold at approximately **400 CSS px** and **1.3× text scale**.

The current Mastery rows can already contain a long task name, practice status, loop-gain tag and a right-aligned multiplier. For the completed state:

- **replace** the practice text with `✓ Fully familiar`; do not append another permanent field;
- allow the left label/status content to wrap naturally;
- keep the multiplier readable without causing horizontal overflow;
- if necessary, allow the value to fall onto the next visual line rather than truncating the task/region name;
- do not require horizontal scrolling;
- do not rely on colour to communicate completion;
- preserve normal touch target requirements on any existing interactive controls.

No new permanent row is needed to announce the endpoint.

## Per-surface implementation summary

| Endpoint/surface | Slice-3 UI change | Required presentation |
| --- | --- | --- |
| Exact action/task Mastery | **Yes** | Replace growth/practice status with `✓ Fully familiar` at the literal endpoint in `MemoryView` |
| Sentry/exact encounter | **Yes** | Same exact-task `✓ Fully familiar` state; no new encounter dashboard |
| Local route/travel familiarity | **Yes** | `Routes around <known region> · ✓ Fully familiar` in existing local-route Mastery section |
| Broad group Mastery | **No new completion treatment for Slice 3** | Preserve existing behavior/presentation unless Gameplay explicitly changes it |
| Action/method buttons | **No capped-state badge** | Remain usable and continue showing truthful resulting cost/time when action is repeatable |
| Routes map | **No mastery-completion overlay** | Preserve known routes and truthful resulting travel time/speed |
| Region action-type summaries | **Truthfulness fix required** | Do not derive visible categories from undiscovered authored Methods |

## Must remain hidden

Slice 3 must not expose any of the following merely because the engine knows an exact endpoint exists:

- exact authored cap size or denominator;
- remaining repetitions to endpoint;
- undiscovered encounter phases/patterns/attacks;
- undiscovered Methods or their count;
- empty slots implying hidden alternatives;
- undiscovered routes or destinations;
- hidden shortcuts;
- hidden Knowledge;
- a completion percentage whose denominator is authored rather than legitimately known by the protagonist.

## Acceptance for Agent 40

The UI portion of Slice 3 is acceptable when all of the following are true:

1. Reaching an exact action/task endpoint produces a textual, non-colour-only `✓ Fully familiar` state in the existing Mastery surface.
2. Reaching local route familiarity produces the same truthful state without exposing an authored route denominator.
3. The sentry can be shown as fully familiar without exposing future attacks, encounter structure or undiscovered Methods.
4. Repeatable actions/routes remain visibly repeatable after exact familiarity stops growing.
5. No UI implies that broad familiarity or future Skill progression is also capped merely because exact familiarity is complete.
6. The Routes screen exposes no undiscovered route/Knowledge information because of the endpoint.
7. Region action-type summaries do not leak hidden authored Methods.
8. The completed rows remain usable around 400 CSS px at 1.3× text scale without horizontal overflow or colour-only status.
9. No new large progression dashboard or permanent endpoint row is introduced.

**UX READY.**
