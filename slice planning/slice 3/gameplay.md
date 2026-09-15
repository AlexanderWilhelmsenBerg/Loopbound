# Slice 3 — Gameplay implementation handoff

**Owner:** Agent 20 — Gameplay Mechanics & Balance  
**Implementation owner:** Agent 40 — Coder / Implementation Owner  
**Review owner:** Agent 50 — Code Reviewer / Game Acceptance  
**Status:** **GAMEPLAY READY**  
**Scope:** Slice 3 — Finite exact-Mastery endpoint

This document records the Gameplay-owned implementation contract for Slice 3. It resolves the finite endpoint behavior for the currently shipped exact Mastery/familiarity systems without introducing formal Skill, changing the settled Skill/Mastery/Method distinction, or redesigning the broad Mastery curves.

## Review baseline

The Gameplay review was performed against current `main` after PR #36:

- `main`: `232d9e459b07c5019b560d07ffa38f5baa52ae24`
- PR #33 is merged and its Skill/Mastery/Method distinction is canonical.
- PR #35 is merged.
- PR #36 is merged and the canonical Slice-2 Gameplay tables are present.

This handoff is stored on the active Slice planning/implementation branch alongside the Slice-3 UX handoff.

Reviewed sources include:

- `AGENTS.md`;
- `plan.md`, especially Slice 3 and the canonical Story/UX knowledge contracts;
- `.claude/agents/gameplay.md`;
- `docs/gameplay/skill.md`;
- `docs/gameplay/combined_Task.md`;
- `CONTENT_AUTHORING.md`;
- `CI_CHECKS.md`;
- current Mastery model/configuration;
- current exact-task and broad-group reward/timing paths;
- sentry continuous-practice/failure behavior;
- local travel familiarity and broad Travel familiarity;
- serialization/repair behavior;
- current progression, regression and serialization tests.

## Canonical Gameplay contract

The following is settled and must not be reinterpreted during implementation:

- **Exact Mastery/familiarity is bounded familiarity with one specific problem or execution.**
- Broad/group Mastery remains separate modest execution familiarity.
- Formal Skill is separate and transferable and is not a dependency for Slice 3.
- Skill must not raise an exact-Mastery endpoint.
- Discovery/Knowledge determines whether a route exists or is informationally understood.
- Route Mastery/familiarity represents repeated execution of an already available route.
- After an exact endpoint, that exact form awards **zero additional exact progress**.
- After an exact endpoint, that exact form receives **zero additional execution-benefit growth from that exact progression**.
- Physical repeatability does not imply infinite learnability.

## Current shipped model

The existing engine already has the right separation for Slice 3:

- exact action/task familiarity uses `rep_task_<taskId>`;
- broad action familiarity uses independent `rep_group_<groupId>` ledgers;
- the west sentry's exact encounter familiarity is its exact task Mastery, `rep_task_act_fight_bandit_sentry`;
- local travel familiarity uses `rep_travel_<originRegionId>`;
- broad Travel familiarity uses the independent `rep_group_travel` ledger;
- exact task and local travel familiarity both currently use `balance.mastery.task` for execution benefit;
- broad groups use their existing group-specific diminishing curves and are then combined with the exact component under the existing overall `totalMaxSpeed` rule.

Slice 3 therefore does **not** need a parallel encounter-familiarity store, edge-specific route Mastery, or a new progression tree.

## Endpoint representation

Add a literal finite exact-Mastery endpoint to the exact/task curve configuration.

Recommended representation:

```text
balance.mastery.task.hardCapReps = 12
```

`12` is a **playtest constant**, not final production tuning. It is already the provisional exact useful familiarity seed documented for the west sentry in `docs/gameplay/skill.md`:

```text
exact useful familiarity cap ≈ 12 units
current task curve foundation: maxSpeed = 4, softCapReps = 8
```

The canonical rule is the finite endpoint; the value `12` may change after playtesting.

For Slice 3, use this one current exact endpoint for the shipped exact-task/local-travel systems rather than adding per-action overrides prematurely. Future per-content overrides may be introduced later if playtesting demonstrates a concrete need.

Do **not** add an equivalent hard cap to `balance.mastery.group` or to individual broad group configurations in this slice.

## Clamp semantics

For every exact form using the task curve:

```text
effectiveExactReps = min(max(0, rawExactReps), hardCapReps)
```

Execution benefit must be calculated from `effectiveExactReps`, never uncapped raw exact reps.

Exact progress awards must also clamp at the endpoint:

```text
remaining = max(0, hardCapReps - effectiveExactReps)
actualExactGain = min(requestedExactGain, remaining)
```

Therefore:

- below the endpoint, exact progress behaves normally;
- an award that crosses the endpoint grants only the remaining fraction;
- at or above the endpoint, exact progress awarded is literally `0`;
- no excess exact progress is banked behind the endpoint;
- exact execution benefit at raw reps `12`, `13`, `100`, or an imported extreme old-save value must be identical when `hardCapReps = 12`.

The gain path and execution-benefit path must both clamp. Implementing only one is insufficient.

The exact-gain clamp is authoritative for **every awarded-practice write** to a shipped exact familiarity ledger, not only automatic action/travel progression. For Slice 3, exact ledgers are the existing `rep_task_*` and `rep_travel_*` families. Any engine/content path that awards practice to one of those ledgers must resolve the remaining exact capacity before writing. This explicitly includes authored `muscleMemoryReps` grants applied through `Game.applyGrant()`: an authored grant targeting an exact ledger is legal, but it grants only the remaining exact amount and grants literal `0` when the endpoint is already complete. Excess must not be stored in `loop.repsThisLoop`, banked for a later loop, or reported as exact learning.

Legacy/non-exact practice IDs such as `rep_foraging`, `rep_woodcraft`, and `rep_swordplay`, plus broad `rep_group_*` ledgers, retain their existing award behavior. Slice 3 must not infer a hard endpoint for them merely because they use the same storage map.

Do not make the generic diminishing-return curve globally hard-capped if broad groups also use it. Exact inputs should be clamped through exact-specific semantics before using the existing curve, or through a helper that clearly represents effective exact familiarity.

## Exact action/task Mastery

Exact action/task Mastery remains keyed through the existing exact-task identity rules (`taskMasteryId` / method task override / action id, as currently resolved by the engine).

The finite endpoint applies to the resulting exact task ledger only.

Continuous and authored exact progress must respect the endpoint. This includes:

- ordinary actions that learn proportionally while time is being spent;
- cancellation after partial execution;
- dangerous continuous practice such as the west sentry;
- offline progression for eligible deliberately active actions;
- authored `muscleMemoryReps` grants whose `repId` targets `rep_task_*` or `rep_travel_*`, even though `Game.applyGrant()` is a separate writable path from automatic practice accrual.

If an action is already at its exact endpoint, performing it again remains legal whenever ordinary action/story conditions permit. It simply provides no more exact-task progress and no more exact-task execution-benefit growth.

## Broad group Mastery is preserved

Broad group Mastery remains under its current rules.

Examples include:

- Gathering;
- Woodcraft;
- Searching;
- Combat;
- Stealth;
- Social;
- Study;
- Travel;
- Exploration.

Do not hard-cap these groups at the exact endpoint. Do not rename them into formal Skills. Do not add teacher/learning-ceiling semantics to them.

Exact and broad rewards remain independent.

If an action crosses from `11.9` exact reps to a `12` endpoint, only `0.1` exact progress is granted, while any legitimate broad-group reward for the work still follows its existing rule.

If exact familiarity is already complete, the same physical execution may award:

- `0` exact progress;
- normal broad-group progress under current broad rules.

As a result, the **combined** action/travel time may still improve after the exact aspect is fully familiar because the broad component can continue improving. That is intended.

Acceptance tests must therefore compare the exact component separately; they must not incorrectly require the final combined duration to freeze forever at the exact endpoint.

## West sentry / exact encounter acceptance

The west sentry does not need a new encounter-familiarity store.

Its shipped exact encounter familiarity is:

```text
rep_task_act_fight_bandit_sentry
```

Its broad execution familiarity remains:

```text
rep_group_combat
```

The legacy combat/swordplay compatibility ledger may continue to be populated according to current compatibility behavior, but it must not raise the sentry's exact endpoint or exact sentry execution benefit.

### Required acceptance case

Create a test state in which:

- the sentry is physically available to attempt;
- the sword method is legitimately available;
- exact sentry familiarity is at the hard endpoint;
- the encounter has not already been resolved for the current loop.

Then prove all of the following:

1. `act_fight_bandit_sentry` can still be physically attempted after exact familiarity is complete.
2. Further lived sentry practice awards **zero additional exact sentry familiarity**.
3. The sentry's exact `taskSpeed`/exact execution-benefit component is unchanged by further practice.
4. Broad Combat group progression still follows its existing independent rules and is not accidentally suppressed.
5. Any change in final combined execution caused solely by still-growing broad Combat familiarity remains valid.
6. Resetting the loop can make the physical sentry obstacle relevant again according to ordinary loop-local story/world state; exact familiarity persists.
7. The engine/UI can determine that this exact aspect is complete without setting unrelated discovery flags or revealing hidden future attacks, attack counts, encounter phases, undiscovered Methods, or the number of undiscovered Methods.

The current `12`-unit endpoint is a Gameplay **playtest seed**. The task curve at 12 units gives approximately `3.33×` exact familiarity under the current `maxSpeed = 4`, `softCapReps = 8` curve. Do not treat that numeric tuning as immutable product law.

Formal Swordsmanship/Skill challenge relevance belongs to a later slice and must not be introduced as a dependency here.

## Local route/travel familiarity

Preserve the current shipped local-familiarity granularity:

```text
rep_travel_<originRegionId>
```

Do not convert Slice 3 into per-edge route Mastery unless the underlying route model is separately redesigned and approved later.

The local route/travel component uses the same finite exact endpoint as exact tasks for Slice 3.

`rep_group_travel` remains independent and continues under the existing broad Travel curve and reward rules.

### Concrete shipped route acceptance

Use the real shipped travel path:

```text
amulet_hollow -> forest_path
```

when the route is legitimately available under the existing Discovery/Knowledge/story conditions.

Prove all of the following:

1. Repeated completed departures from `amulet_hollow` increase `rep_travel_amulet_hollow` until it reaches the literal finite endpoint.
2. The final award clamps exactly to that endpoint; it does not merely asymptotically approach an unreachable mathematical ceiling.
3. Once the endpoint is reached, another completed departure grants **0 local route familiarity**.
4. Local route execution benefit is identical at the endpoint and for arbitrarily larger historical raw values.
5. `rep_group_travel` continues to receive its current broad Travel reward independently.
6. Combined travel performance may therefore still improve later because broad Travel familiarity remains unfinished; the local exact component itself may not improve further.
7. Reaching local familiarity does not discover `forest_path`, set route/story knowledge flags, reveal shortcuts, reveal unseen destinations, or bypass normal route availability.

This preserves the distinction:

- Discovery/Knowledge: **does this route/place exist for the protagonist informationally?**
- exact local travel familiarity: **how practiced is execution around this known origin?**
- broad Travel Mastery: **how practiced is the protagonist at travel generally?**

## Existing-save behavior

Do **not** destructively clamp historical stored practice values during save repair/migration.

Current persistent practice storage is also a historical/lifetime ledger. Old saves may legitimately contain exact values above the newly formalized endpoint because they were earned before the endpoint existed.

For an old save such as:

```text
rep_task_some_action = 37
rep_travel_amulet_hollow = 50
```

resolve both exact forms as `12` effective reps when the current playtest endpoint is 12.

Required behavior:

- historical raw stored value may remain `37` / `50`;
- effective exact familiarity resolves to the endpoint;
- exact execution benefit equals the endpoint benefit;
- further exact progress awarded is `0`;
- save round-trip may preserve the historical raw value;
- no retroactive extra execution advantage remains.

Apply the same effective clamp when lifetime plus current-loop exact reps already exceed the endpoint.

This preserves save history and compatibility without allowing pre-cap saves to retain mechanically superior exact Mastery.

## Completion observability

The engine must expose enough derived information for UI/tests to know whether an exact aspect is complete without requiring UI to duplicate the cap calculation or inspect hidden content.

The truth required is conceptually:

```text
exact familiarity complete = effectiveExactReps >= hardCapReps
```

The exact API/derived shape is implementation-owned, but it should reuse the authoritative engine/model rule rather than creating a second UI-only rule.

Completion must not itself grant Knowledge, Discovery, Method visibility, story flags, or route visibility.

Agent 30's adjacent `Visual.md` defines the approved player-facing presentation and hidden-information boundaries.

## Content/schema validation

If represented as `balance.mastery.task.hardCapReps`, validation must require it to be:

- present for the current exact/task curve contract;
- numeric;
- finite;
- greater than zero.

Do not require `hardCapReps` on the broad `mastery.group` curve or broad group overrides in Slice 3.

Resolved-content/import/export/editor paths must preserve the new field. A content round-trip must not silently erase the finite endpoint.

`CONTENT_AUTHORING.md` should state that:

- exact task and local-route familiarity use the task curve only up to a literal finite endpoint;
- post-endpoint exact progress is zero;
- post-endpoint exact benefit growth is zero;
- broad group Mastery remains separate under its existing diminishing rules;
- physical repeatability is independent from further learnability;
- route Discovery/Knowledge is independent from route execution familiarity.

## Required tests

Agent 40 should add/update tests covering at minimum:

1. **Exact action fractional crossing** — an ordinary exact task near the cap receives only the remaining fractional progress.
2. **Post-cap exact gain** — an exact task at the cap receives exactly zero further exact progress.
3. **Exact execution clamp** — exact task speed at the cap equals exact task speed for a much larger raw historical value.
4. **Broad independence** — broad-group progress still occurs when exact progress is partially or fully clamped.
5. **Authored exact grant path** — exercise a real content-driven `muscleMemoryReps` grant through `Game.applyGrant()` targeting an exact ledger. With current exact reps at `11` and an authored amount of `5`, only `1` is written; at `12`, the same grant writes `0`. Assert that no excess appears in `loop.repsThisLoop`. Also prove a legacy/non-exact `muscleMemoryReps` target retains its existing uncapped behavior.
6. **Continuous practice** — sentry continuous practice can cross to the exact cap but cannot grow exact familiarity beyond it.
7. **Sentry physical repeatability** — full exact sentry familiarity does not make the physical encounter unexecutable when ordinary conditions allow it.
8. **Sentry exact-benefit freeze** — further sentry practice cannot increase the exact sentry execution component.
9. **Sentry broad preservation** — Combat group behavior remains intact.
10. **Offline action path** — eligible offline action progress obeys the same exact endpoint.
11. **Local travel literal endpoint** — `amulet_hollow -> forest_path` reaches a literal finite local familiarity endpoint.
12. **Post-cap local travel** — another completed trip grants zero local familiarity while broad Travel remains independent.
13. **Local travel benefit freeze** — local exact travel benefit cannot grow beyond the endpoint.
14. **Discovery separation** — reaching or importing full local familiarity does not discover/unlock a route or hidden Knowledge.
15. **Old-save over-cap repair/use** — historical raw values above the endpoint remain loadable but resolve to capped exact effectiveness.
16. **Serialization round-trip** — save/load preserves compatibility while retaining capped effective semantics.
17. **Content validation** — missing, non-finite, zero, or negative exact hard-cap configuration is rejected; broad group curves are not accidentally required to have the exact cap. Exact-targeted `muscleMemoryReps` remains legal content and is governed by the runtime exact-gain clamp rather than being rejected solely for its target family.

Where implementation introduces a derived `fully familiar` state, test that it becomes true exactly at the endpoint and remains a knowledge-neutral statement.

## Acceptance interpretation

The following distinction is load-bearing:

> **No further execution-benefit growth from exact progression** does not mean the total final action/travel duration can never improve again.

Broad Combat/Travel/group Mastery is intentionally independent and may continue improving the combined result after exact familiarity is finished.

Tests and UI must distinguish:

- **this exact problem/local route is fully familiar**, from
- **nothing about the protagonist's broader execution can ever improve again**.

Only the first statement is established by Slice 3.

## Playtest constant

The only implementation-facing balance value intentionally left provisional is:

```text
balance.mastery.task.hardCapReps = 12
```

This is the existing sentry design seed promoted into the current Slice-3 implementation contract so Agent 40 does not have to invent a value.

Changing the value later after playtesting is allowed. Changing the finite-endpoint semantics is not part of balance tuning and requires a new Gameplay decision.

## Final readiness

Agent 40 can implement Slice 3 without inventing a Gameplay rule if the implementation follows this contract and the adjacent UX contract.

**GAMEPLAY READY.**
