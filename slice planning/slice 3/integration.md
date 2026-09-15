# Slice 3 — Agent 00 integration clarifications

**Owner:** Agent 00 — Planner / Game Director  
**Implementation owner:** Agent 40 — Coder / Implementation Owner  
**Review owner:** Agent 50 — Code Reviewer / Game Acceptance  
**Status:** All known readiness findings repaired; focused re-review required before implementation  
**Scope:** Slice 3 — Finite exact-Mastery endpoint

This note records the Agent-00-owned clarifications from the independent Slice-3 planning-readiness review of PR #38. It supplements, rather than replaces, the specialist contracts in `gameplay.md` and `Visual.md`.

Repository state, `AGENTS.md`, `plan.md`, the specialist contracts and current implementation remain authoritative. If any of those materially change before Slice 3 implementation begins, refresh this note rather than treating an old SHA as product law.

## Review / integration baseline

The independent planning review examined:

- PR #38 planning HEAD `0076243b532d4779575be58cd4538537d5e3b8f1`;
- PR #37 accepted implementation HEAD `6434cb2d29f6c33ed39afadc4e99b299e160c804`;
- pre-merge `main` `232d9e459b07c5019b560d07ffa38f5baa52ae24`.

PR #37 has since merged. At the time this clarification was written, post-Slice-2 `main` is:

`5203f5bc02ada0dcae0ebd47d34ba0c7f020fbd2`

The accepted Slice-2 implementation does **not** invalidate the Slice-3 Gameplay or UX design. Its action category, exertion and persistence metadata remain orthogonal to Mastery gain/timing behavior as intended.

Slice 3 should consume one Slice-2 primitive narrowly for the MapView truthfulness repair: resolved explicit action/method semantic categories should replace the current animation/stat-name inference after the existing method knowledge/visibility truth has determined what the player is allowed to know.

Do **not** use Slice-2 `persistentMastery` metadata as a new rule for deciding which actions gain Mastery in Slice 3.

## Agent-00 repair 1 — exact-cap validation lanes

The finite exact-Mastery endpoint is represented through the task Mastery balance contract, currently proposed as:

`balance.mastery.task.hardCapReps = 12`

The finite endpoint is canonical. `12` is a provisional Gameplay playtest constant.

The exact-cap contract must be enforced through **both existing content validation lanes**.

### Repository-authored balance validation

`content-schema/validate.mjs` must validate repository-authored `src/content/balance.json`.

For the task exact-Mastery curve, `hardCapReps` must be:

- present;
- numeric;
- finite;
- greater than zero.

Broad `mastery.group` and broad-group override curves must **not** be required to define `hardCapReps` merely because task and broad curves currently share related model types.

### Runtime / editable / imported content validation

`validateEditableContent()` in `src/content/runtimeOverrides.ts` must enforce the same task exact-cap contract for the resolved/editable/import/browser-override path used by Content Studio.

Invalid editable/imported values such as zero, negative, non-finite or otherwise invalid `hardCapReps` must be rejected rather than left for engine arithmetic to interpret defensively.

### Ownership boundary

The Slice-2 `content-schema/validate-action-semantics.mjs` validator remains an action-semantics validator. Do **not** turn it into a second balance-schema validator.

The model/content shape must preserve `hardCapReps` through all relevant resolved-content, clone, import/export and Content Studio round trips. A valid exact endpoint must not silently disappear when content is copied or edited.

This clarification settles **where** validation belongs. It does not change Agent 20's Gameplay rule or endpoint value.

## Agent-00 repair 2 — Content Studio diminishing-return simulator

The existing Admin / Content Studio diminishing-return simulator is a consumer of the Mastery model and must display the same exact-Mastery truth as the engine.

Today it can call `masteryCurveSpeed(taskReps, mastery.task)` using raw task repetitions. After Slice 3, that would allow the authoring tool to display uncapped exact performance even when gameplay correctly caps effective exact familiarity.

For task/exact Mastery simulation, Content Studio must consume the same authoritative **effective exact familiarity** rule used by gameplay before evaluating the existing diminishing-return curve.

Required behavior:

- a raw task repetition value below the endpoint behaves normally;
- a raw value at the endpoint displays endpoint exact performance;
- raw values above the endpoint display the same exact performance as the endpoint;
- the simulator must not independently hard-code `12`;
- broad/group Mastery simulation remains under the existing broad curve rules and is not given the task exact cap;
- no Admin/Content Studio redesign is required.

The authoring tool must not teach a balance model that contradicts the player engine.

## MapView hidden-Method leak — Agent-00 scope decision

The existing MapView hidden-Method category leak **belongs in Slice 3**.

This is not unrelated opportunistic debt. Slice 3 introduces a player-visible declaration that an exact problem is `✓ Fully familiar`, and the accepted Slice-3 knowledge boundary explicitly requires that exact familiarity not reveal undiscovered Methods or encounter structure. Leaving the current MapView inference leak in place would make that acceptance false.

The repair must remain narrow.

### Required truth boundary

- hidden or unadvertised Methods must not contribute player-visible action-type summaries;
- use the existing method knowledge/availability/advertisement truth already used by the shipped presentation rather than creating a new discovery system;
- an explicitly advertised but locked Method remains subject to the existing locked-hint policy;
- do not expose hidden/locked Method counts;
- do not add empty Method slots;
- do not alter Method unlocking;
- do not create a new Method-discovery state;
- do not broaden this into a Routes/Map redesign.

### Slice-2 semantic integration

Once a method/action is legitimately visible for summary purposes, use the explicit semantic category data introduced by Slice 2 — including resolved method category overrides — rather than deriving category labels from animation names, `primaryStat`, or other incidental implementation details.

Visibility truth comes first; resolved semantic category comes second.

Do not allow the existence of authored hidden method metadata to become evidence that the player knows that method exists.

## Architecture contract for Agent 40

With the Agent-20 exact-ledger write-path repair now incorporated, the smallest coherent Slice-3 architecture is:

- one authoritative exact-specific rule/helper for **effective exact familiarity**;
- one authoritative derived rule/helper for **exact completion**;
- one authoritative exact-award clamp used by every exact-ledger write path;
- reuse the existing `masteryCurveSpeed()` only after exact inputs have been clamped;
- leave broad-group curve calculation unchanged;
- leave `totalMaxSpeed` combination behavior unchanged;
- do not globally add exact-cap behavior to the generic broad diminishing-return system;
- do not create a second encounter progression store;
- do not migrate local route familiarity to per-edge Mastery;
- do not destructively clamp historical raw save values;
- `MemoryView` consumes authoritative completion/effective-exact truth rather than reproducing `hardCapReps` arithmetic;
- Content Studio consumes authoritative effective-exact truth rather than reproducing `hardCapReps` arithmetic;
- MapView uses existing visibility truth plus Slice-2 resolved semantic category data for its narrow hidden-Method leak correction.

`MasteryCurveConfig` is currently shared by task and broad curves. Agent 40 may choose the smallest type/model representation that fits the existing architecture, but the semantic requirement is fixed: `hardCapReps` is required for the exact/task curve and must not accidentally become mandatory for broad/group curves.

## Persistence integration

No destructive player-save migration is required for the endpoint itself.

Historical/raw exact ledgers may remain above the new endpoint. Their mechanically effective exact familiarity is derived through the current content/balance cap.

Therefore:

- old raw values may round-trip unchanged;
- old raw values above the cap receive no over-cap exact execution advantage;
- current-loop plus lifetime exact values use the same effective clamp;
- UI completion derives from effective exact truth;
- no new persisted completion flag is required solely for Slice 3.

Agent 20 has now incorporated the readiness repair for direct authored `muscleMemoryReps` writes targeting exact `rep_task_*` / `rep_travel_*` ledgers. The Gameplay contract explicitly requires the authoritative exact-gain clamp for that path, keeps exact-targeted grants legal, forbids banking excess, preserves legacy/non-exact behavior, and requires focused regression coverage. This closes the remaining Gameplay-owned MAJOR from the independent review.

## Scope guard

These clarifications do not pull forward:

- formal Skills;
- Swordsmanship / Skill challenge relevance;
- applied Skill learning;
- self-taught plateaus;
- teachers or raised learning ceilings;
- expanded Method progression;
- Health;
- Hydration;
- Satiety;
- Survival drains;
- later narrative/content expansion.

The sentry remains an exact-familiarity acceptance case only.

## Readiness status

The two Agent-00-owned findings from the independent review are resolved by this note:

1. both exact-cap validation lanes are now explicitly assigned;
2. Content Studio is explicitly required to consume authoritative effective exact familiarity.

The MapView truthfulness scope is also explicitly adjudicated and remains in Slice 3.

Agent 20 has now incorporated the exact-ledger authored-grant rule into the Gameplay contract. All 0 BLOCKER / 2 MAJOR / 1 MINOR findings from the independent readiness review therefore have documented repairs on PR #38.

PR #38 should now receive a **focused re-review of the repaired planning contract**. Agent 40 should not begin Slice 3 until that re-review returns planning acceptance; the repair commits themselves do not self-approve the contract.
