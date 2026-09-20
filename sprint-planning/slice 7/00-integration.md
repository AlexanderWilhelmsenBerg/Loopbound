# Slice 7 — Final cross-discipline integration and implementation contract

**Owner:** Agent 00 — Planner / Game Director  
**Scope:** Slice 7 — Method integration  
**Planning PR:** Forgejo PR #4 — Plan Slice 7 Method integration  
**Branch:** `mcp/slice-7-readiness`  
**Implementation owner after planning:** Agent 40  
**Independent implementation acceptance:** Agent 50

## Final verdict

**SLICE 7 IMPLEMENTATION READY**

Story, Gameplay and UX are all ready. The actual Slice-6 implementation was independently accepted at its exact implementation HEAD and has since been merged to `main`. This integration was refreshed after that merge, PR #4 was rebased onto the merged Slice-6 foundation, and no implementation-critical Story, Gameplay, UX, persistence, availability, architecture, validation or test decision remains for Agent 40 to invent.

This document is the authoritative Slice-7 implementation contract where older specialist reviewed-state snapshots differ from the final repository state.

---

## 1. Exact final reviewed state

Final Agent-00 reconciliation used current Forgejo state, not remembered chat state.

- current `main` reviewed: **`0b41dabf89b8f36ed2aafd48eb3e58d0cfbc6e78`**
- PR #4 HEAD reviewed immediately before this integration commit: **`9a88c9252cdcb85b0f38bc06104646cbb9128e80`**
- PR #4 base: **`0b41dabf89b8f36ed2aafd48eb3e58d0cfbc6e78`**
- PR #4 relation to `main` after required refresh/rebase: **0 commits behind**
- accepted Slice-6 implementation HEAD: **`30f5701993727382143f4bae71fa7a4a67a6a442`**
- Slice-6 merge commit now on `main`: **`0b41dabf89b8f36ed2aafd48eb3e58d0cfbc6e78`**
- Slice-6 Agent-50 independent acceptance on exact implementation HEAD: **BLOCKER 0 / MAJOR 0 / MINOR 0 — ACCEPT**
- Slice-6 exact-head Forgejo checks: **all required core checks PASS**

Required Slice-7 handoffs are present and authoritative for their disciplines:

- `10-story.md`: **STORY READY**
- `20-gameplay.md`: **GAMEPLAY READY**
- `30-ux.md`: **UX READY**

The final refresh also verified the accepted/merged Slice-6 implementation did not grant `skill_shadowstep_known`, did not rewrite the west-sentry Method contract, and kept Serah's Slice-6 Swordsmanship lesson separate from the Slice-7 capability source.

---

## 2. Player experience and selected vertical slice

Slice 7 proves this player-facing progression:

> **unknown approach → understood approach that cannot yet be executed → available approach → increasingly familiar execution**

The selected proof is the existing west-sentry problem:

- parent action: **`act_fight_bandit_sentry` — Deal with the bandit sentry**
- selected alternative: **`method_slip_past` — Slip past him**

Do not invent another Method for this slice.

The player should experience the bypass as a synthesis of two independently earned truths:

1. **I know this sentry has an exploitable opening.**
2. **I know how to move through that opening.**

Neither truth grants the other.

The Method remains one contextual solution to one authored problem. Slice 7 does not create a global technique inventory, solution spreadsheet or solver engine.

---

## 3. Story discovery contract

### Canonical discovery event

The canonical Method-discovery event is the existing Hollow exploration milestone:

- **`poi_hollow_west_watch` — The Western Watch Route**
- reached at the existing **90% Hollow exploration** milestone.

That milestone already teaches the exact sentry-specific observation: the sentry's repeated beat, timing and weak coverage window. It grants both the broader patrol topic and the exact west-watch Journal topic, but the exact topic is the canonical Method-discovery truth.

### Persistent discovery truth

The persistent discovery truth for `method_slip_past` is:

**Journal topic `poi_hollow_west_watch` is known.**

Do not add a duplicate `method_slip_past_discovered` flag, discovered-Methods array, Method progress key, Method XP record or other Method-known persistence.

Authored content existence does not equal protagonist knowledge.

### Broader patrol knowledge is insufficient

`topic_bandit_movements` alone must **not** reveal `method_slip_past`.

That broader topic can be learned through other patrol-intelligence content. It does not prove the protagonist has observed this exact sentry's timing window.

### Existing milestone lock presentation is not a discovery gate

The accepted content currently gives the 90% milestone:

- `requires: "a way of moving you have not been taught"`
- `requiresClearedBy: "skill_shadowstep_known"`

Current engine/UI semantics use those fields only to decide whether the already-revealed POI chip is presented as locked. They do **not** stop exploration progress, milestone effects or the Journal grants.

Therefore the required observation-first route is real and must remain real:

**west-watch observation can be learned before quiet footwork.**

Do not convert `requiresClearedBy` into a prerequisite for discovering the milestone.

### Capability source

The authoritative movement-capability source is:

**Serah Rook's separate quiet-footwork lesson at Bellhollow's existing watch drill.**

Story boundaries:

- Serah teaches controlled, quiet foot placement, balance and weight transfer.
- She does not mention the west sentry, patrol timing, split oak, dawn gap, `poi_hollow_west_watch`, `topic_bandit_movements`, `method_slip_past`, hidden alternatives or a global stealth system.
- Player-facing terminology is **quiet footwork**.
- Do not expose the internal identifier `skill_shadowstep_known`.
- Do not introduce “Shadowstep” as a formal Skill, school, curriculum or named technique in Slice 7.
- This lesson is separate from Serah's Slice-6 Swordsmanship measure/recovery lesson.

---

## 4. Canonical Method state model

Slice 7 has four conceptual presentation states, but only existing game truth plus authored conditions persist.

| State | Canonical truth | UI | Persistence |
| --- | --- | --- | --- |
| **Undiscovered** | `discoveredIf` is false; for slip-past, `poi_hollow_west_watch` is not known | Method does not exist in the rendered or accessibility-visible UI | No Method state stored |
| **Discovered but unusable** | `discoveredIf` true; one or more authored Method requirements false | Method visible as **Unavailable** with only safe, known lock copy | Discovery derives from retained Knowledge |
| **Available** | `discoveredIf` true and all Method requirements true | Method selectable/executable with resulting time/cost primary | No extra Method state stored |
| **Familiar / mastered context** | Existing exact/broad Mastery truth | Existing familiarity may be projected contextually | Existing Mastery only |

There is no persisted fourth-state “Method familiarity” field.

---

## 5. Generic Method discovery seam

### Required authoring primitive

Extend the existing `ActionMethod` with one optional generic discovery predicate:

```ts
discoveredIf?: Condition[]
```

This is authoring logic, not save state.

### Semantics

When `discoveredIf` is omitted:

- preserve current legacy Method discovery/presentation behavior.

When `discoveredIf` is present and false:

- the Method is undiscovered;
- it is absent from normal Method presentation;
- it is absent from named locked Method presentation;
- its label and `lockedHint` are not exposed;
- it contributes no slot, count, denominator, placeholder, silhouette or accessibility label;
- a direct engine request to select/execute that Method id must fail closed with no cost, time or side effects.

When `discoveredIf` is true:

- the Method is legitimately known;
- existing `requirements` decide unavailable versus available;
- normal cost, timing, progression and execution rules apply only if all availability requirements are met.

Discovery enforcement belongs in the game/model/engine path as well as the UI. Presentation filtering alone is insufficient.

### Selected Method authoring

For `method_slip_past`:

```json
"discoveredIf": [
  { "type": "journalTopic", "topicId": "poi_hollow_west_watch" }
],
"requirements": [
  { "type": "flag", "flag": "skill_shadowstep_known", "equals": true }
]
```

Remove the current `topic_bandit_movements` availability requirement from this Method. The exact west-watch topic is the discovery boundary; the broader patrol topic must not become a second accidental discovery path or redundant execution gate.

No ID-, label-, category-, animation-, stat- or Mastery-based inference is allowed.

---

## 6. Known-but-unusable semantics

For the selected vertical slice, the canonical known-but-unusable state is:

- `poi_hollow_west_watch` known;
- `skill_shadowstep_known` not true.

The protagonist truth is:

> I understand the timing window, but I do not yet know how to move through it reliably.

The approved lock copy remains the existing Story wording:

> **a way of moving you have not been taught**

Player-facing presentation may grammatically frame it as, for example, “Needs a way of moving you have not been taught.”

Lock copy is authored safe knowledge, not a serialized dependency graph.

It must not reveal:

- `skill_shadowstep_known`;
- “Shadowstep”;
- Serah as the acquisition source before that source is legitimately known in context;
- a hidden teacher, location, school or acquisition route;
- a numeric hidden gate;
- another undiscovered Method;
- how many total Methods exist.

If a future Method has several requirements, the UI may expose only prerequisite facts the protagonist legitimately knows. An undiscovered prerequisite must remain undisclosed even though the engine can evaluate it.

---

## 7. Availability contract

A Method is executable only when:

**discovered(Method) AND all authored Method requirements are met AND ordinary action readiness/cost rules pass.**

For `method_slip_past`, this means:

1. exact west-watch Knowledge `poi_hollow_west_watch` is known; and
2. persistent quiet-footwork capability `skill_shadowstep_known` is true.

Both acquisition orders are valid:

- quiet footwork first → Method remains hidden until west-watch observation, then appears immediately available;
- west-watch observation first → Method appears unavailable, then becomes available after quiet footwork.

Do not infer availability from Method ID, name, category, animation, primary stat, Mastery group or Story prose.

---

## 8. Quiet-footwork lesson mechanics

The capability lesson is a small content addition using existing Action/Method/effect primitives.

Authoritative mechanical contract:

- location/context: Bellhollow, Serah Rook's existing watch-drill context;
- access: reaching Bellhollow is sufficient while the capability is not yet learned;
- Swordsmanship competence prerequisite: **none**;
- Swordsmanship plateau prerequisite: **none**;
- Slice-6 Serah lesson prerequisite: **none**;
- west-watch/sentry prerequisite: **none**;
- magical prerequisite: **none**;
- resource prerequisite/cost: **none**;
- in-loop time cost: **900 seconds / 15 minutes**;
- category: **Train**;
- exertion: **Moderate**;
- completion truth: set existing persistent flag **`skill_shadowstep_known = true`**;
- once that flag is true, the unfinished capability lesson is no longer offered;
- no Swordsmanship competence gain;
- no Swordsmanship ceiling change;
- no Swordsmanship practice;
- no exact Mastery gain;
- no broad Mastery gain;
- no magical Aptitude gain;
- no sentry Mastery/familiarity;
- no sentry Journal Knowledge;
- no Method discovery;
- no Method XP.

Use an ordinary content-authored action and Method plus the existing persistent `setFlag` effect/grant path. No new progression subsystem is authorized.

Preferred repository-convention identities from Gameplay are `act_learn_quiet_footwork_from_serah` and `m_serah_quiet_footwork_lesson`; naming may follow surrounding repository conventions, but the behavior above is fixed.

---

## 9. Skill / Mastery / Method separation

### Skill

Skill remains broad transferable competence.

Only explicit `skillRelationship` authoring can make a Skill affect or learn from a Method.

Current sentry truth remains:

- `method_sword`: explicit Swordsmanship performance/practice relationship;
- `method_evocation`: no Swordsmanship relationship;
- `method_slip_past`: no Swordsmanship relationship.

Therefore slip-past:

- receives no Swordsmanship speed multiplier;
- grants no Swordsmanship practice;
- does not unlock from Swordsmanship competence;
- does not depend on Swordsmanship plateau/teacher state.

The internal quiet-footwork flag is a discrete learned capability, not a new formal `SkillDef`.

### Exact Mastery

The existing exact-task resolution remains authoritative:

`method.mastery.taskId ?? action.taskMasteryId ?? action.id`

The current sentry Methods do not need a Method-specific task id. Their exact obstacle familiarity remains the shared sentry task:

**`rep_task_act_fight_bandit_sentry`**

That truth means familiarity with this exact sentry/problem, not equal practice with every solution.

Switching sword ↔ evocation ↔ slip-past does not reset exact sentry familiarity.

### Broad Mastery

Broad execution familiarity remains Method-sensitive through existing authoring:

- sword → Combat;
- evocation → Combat;
- slip-past → Stealth.

Do not add Method XP, Method levels, a new Method broad family or another generic multiplier.

### Familiarity presentation

When exact sentry familiarity reaches its existing endpoint, player-facing language may say **Sentry familiarity**, **Exact familiarity** or **✓ Fully familiar** where the existing exact-Mastery helper supports it.

Do not say:

- “Slip past him mastered”;
- “Method level”;
- “all approaches mastered”;
- anything implying hidden alternatives have been discovered.

A future Method that genuinely needs its own exact ledger can already use `ActionMethod.mastery.taskId`; Slice 7 does not need that escape hatch for slip-past.

---

## 10. Persistence, reset and old saves

### Persistent truth

Across ordinary loop reset, existing architecture retains:

- Journal Knowledge `poi_hollow_west_watch`;
- broader patrol Knowledge where legitimately learned;
- quiet-footwork capability `skill_shadowstep_known`;
- exact sentry lifetime Mastery;
- broad Combat/Stealth lifetime Mastery;
- existing Skill progression;
- existing magical Aptitude and other intended persistent progression.

### Current-loop truth

Reset clears/recreates ordinary physical current-loop state, including:

- `sentry_down`;
- `sentry_slipped`;
- current sword ownership;
- mana/resources;
- active action/task;
- physical sentry completion;
- other loop-local world state.

The sentry physically returns; the protagonist does not forget the concept or capability.

### UI selection

Which Method row was selected for inspection is presentation state, not game knowledge. It need not persist across navigation, reload or loop reset.

### Old saves

Slice 7 adds no new persisted Method field, so no save migration is required.

Required old-save behavior:

- no `poi_hollow_west_watch` → slip-past hidden;
- `poi_hollow_west_watch` + capability absent/false → known but unavailable;
- capability true + no `poi_hollow_west_watch` → hidden;
- both true → available, subject to ordinary current-loop action readiness/cost;
- historical exact/broad Mastery remains usable under existing repair/clamp semantics.

Repair/default logic must **not** infer Method discovery from:

- authored Method existence;
- `topic_bandit_movements`;
- `skill_shadowstep_known`;
- Swordsmanship;
- sentry Mastery;
- previous sentry completion.

Do not “repair” an old save by granting `poi_hollow_west_watch` or a new Method-known flag.

---

## 11. UX contract

### Undiscovered

Before exact west-watch discovery, **Slip past him is absent**.

There must be no:

- Method button/row;
- locked placeholder;
- blank slot;
- “?”;
- silhouette;
- reserved gap;
- hidden denominator/count;
- “another approach” teaser generated by the Method system;
- tooltip/title naming it;
- screen-reader/accessibility-tree name for it.

The action should look complete with only legitimately known approaches.

### Discovered but unavailable

After discovery and before quiet footwork:

- show **Slip past him** contextually on **Deal with the bandit sentry**;
- show explicit **Unavailable** state;
- lock glyph/icon may supplement, not replace, text;
- render the safe lock reason as operable/readable content;
- do not rely on hover or a disabled button as the only explanation;
- do not show an executable primary action for that Method.

### Available

When discovery + quiet footwork are both true:

- show **Available** where comparison needs status;
- make the Method selectable/executable;
- make **final resulting actionable time** primary;
- show resource cost where relevant;
- show only legitimately known Method-specific consequence/risk;
- remove stale lock copy immediately.

### Multiple known Methods

When two or more known alternatives need comparison:

- use a compact contextual chooser inside the parent action;
- selection itself consumes no time/resources;
- selected state must be structural/programmatic and not color-only;
- expose **Selected** or equivalent accessible state;
- use native/ARIA checked/pressed semantics as appropriate;
- execution remains a deliberate separate action after selection.

If exactly one Method is known and available, the existing one-step Method button remains acceptable; do not create ceremony for symmetry.

### Executing/result

While a genuinely multi-Method action is active, retain both:

- parent problem identity; and
- selected Method identity.

A responsive text treatment such as **Approach: Slip past him** is sufficient. Do not force the Method into a narrow progress-bar label.

Result/activity feedback may name the chosen Method when useful, but must never enumerate undiscovered alternatives.

### Time and progression explanation

Primary decision layer:

- final time;
- resource cost;
- known consequence/risk where relevant.

Secondary layer:

- reuse the existing keyboard/touch-operable **Why this time?** disclosure for known exact Mastery, broad Mastery, Skill and other legitimate timing contributors.

Do not make the player mentally multiply progression factors.

### Learning

Slice 7 adds **no Methods section** to Learning.

Learning remains the durable home for:

- Skills;
- Mastery/Familiarity;
- exact tasks;
- broad familiarity;
- route familiarity.

Methods remain contextual solutions on the actions/problems they solve.

### Responsive/accessibility acceptance

Required acceptance remains:

- usable at **400 CSS px width**;
- usable at **1.3× in-game text scale**;
- no horizontal page overflow;
- long names/lock reasons/time/cost wrap;
- primary touch targets preserve the repository's **44 CSS px** minimum;
- keyboard-only player can inspect unavailable reasons, select a Method, open **Why this time?**, execute an available Method and identify selected state;
- no hover-only required information;
- no color-only state distinction.

---

## 12. Authoring and validation contract

Slice 7 should make the smallest reusable extension to existing `ActionMethod` authoring.

### Required model/engine/content change

Add only the generic optional:

`discoveredIf?: Condition[]`

Reuse:

- existing `Condition` vocabulary and evaluator;
- existing `requirements`;
- existing `lockedHint`;
- existing costs/grants/effects;
- existing `skillRelationship`;
- existing Mastery configuration;
- existing Story events/Journal;
- existing persistent flag grant;
- existing Action execution path.

Do not create a parallel solver object or Method registry.

### Static + editable/runtime validation

Repository/static validation and editable/runtime validation must agree.

Required rules:

1. `discoveredIf`, when present, must be a non-empty condition list; omit it for legacy behavior.
2. Every discovery condition must be a supported generic `Condition`.
3. Structured references in discovery conditions must resolve through the same reference-validation machinery as other conditions.
4. Journal topic references such as `poi_hollow_west_watch` must exist.
5. Persistent flag references used by the selected availability contract must be declared; `skill_shadowstep_known` already is.
6. Method ids remain non-blank and unique within their parent action.
7. Direct selection of an unknown, undiscovered or unavailable Method fails closed with no side effects.
8. `discoveredIf === false` suppresses `lockedHint` presentation completely.
9. `lockedHint` remains meaningful only for a real availability requirement; discovery alone is not a lock reason.
10. Malformed discovery predicates fail closed at runtime/editable-content application.
11. Reject obvious direct boolean contradictions across simultaneously evaluated discovery/availability predicates where practical; do not build a general SAT solver.
12. Existing category/exertion/persistence rules remain unchanged; Methods still do not override parent persistence semantics.

If any additional field that references a Method id is introduced during implementation, both validator lanes must validate that reference. This contract itself authorizes no such field.

### Documentation

Because `discoveredIf` changes content authoring semantics, implementation must update `CONTENT_AUTHORING.md` and any directly affected gameplay/authoring reference documentation so authored discovery versus availability remains explicit.

---

## 13. One deterministic end-to-end acceptance path

The implementation must prove all of the following using production content/state, not only manual test flag injection.

1. Enter the west-sentry context without `poi_hollow_west_watch`: **Slip past him** is absent from rendered UI, accessibility output, named locks and counts.
2. Learn Serah's quiet-footwork capability first: `skill_shadowstep_known` becomes true, but **Slip past him remains hidden** without exact west-watch Knowledge.
3. Separately reach the existing 90% **Western Watch Route** milestone: it legitimately grants `poi_hollow_west_watch` and its existing Story/Journal effects without requiring quiet footwork.
4. In an observation-first state where `poi_hollow_west_watch` is known and quiet footwork is not, **Slip past him** appears as **Unavailable** with only the approved deficiency copy.
5. Complete Serah's separate 900-second quiet-footwork lesson: no resource cost, no Swordsmanship/plateau requirement, no west-watch prerequisite, no Skill/Mastery/Journal/sentry progression beyond the persistent capability flag.
6. With both truths known, **Slip past him becomes Available/selectable**.
7. Execute it through the existing `ActionMethod` action engine; no resource is deducted; existing resolved action timing applies; completion produces the existing loop-local sentry bypass outcomes.
8. Confirm Skill/Mastery consequences: no Swordsmanship gain from slip-past; existing exact sentry familiarity applies; broad Stealth progression follows existing authored semantics.
9. Across different attempts/loops, use sword and slip-past: exact sentry familiarity is shared while Combat and Stealth broad familiarity remain distinct; no Method XP appears or resets.
10. Reset the loop: west-watch Knowledge, quiet footwork and lifetime Mastery persist; sentry physical state, resources/items and current-loop completion reset.
11. Confirm containment: quiet footwork alone creates no bypass elsewhere; discovering slip-past reveals no other hidden sentry alternative.

Both route orders are mandatory acceptance coverage:

- **quiet footwork → west-watch observation → immediately available**
- **west-watch observation → known/unavailable → quiet footwork → available**

---

## 14. Required automated tests

Agent 40 should implement the smallest coherent test set covering these contracts.

### Engine/discovery

- undiscovered Methods are neither available nor named locked;
- direct execution of undiscovered Method id fails closed;
- broader `topic_bandit_movements` alone does not reveal slip-past;
- quiet footwork alone does not reveal slip-past;
- exact discovery + missing capability yields known/unavailable;
- exact discovery + capability yields available;
- no hidden Method count/placeholder state is derivable.

### Persistence/old saves

- west-watch Journal Knowledge survives loop reset and save/load;
- quiet-footwork flag survives loop reset and save/load;
- no Method-known ledger is serialized;
- old save with neither truth remains hidden;
- old save with west-watch only becomes known/unavailable;
- capability-only old/malformed save remains hidden;
- reset clears sentry physical flags but preserves intended Knowledge/Mastery/capability.

### Capability lesson

- reachable in Bellhollow without west-watch Knowledge;
- reachable without Slice-6 Swordsmanship plateau/lesson completion;
- costs exactly 900 seconds and no resource;
- completion sets only the intended persistent capability plus ordinary Story/log effects;
- no Swordsmanship competence/ceiling/practice gain;
- no exact/broad Mastery gain from the lesson;
- no Journal/sentry Method discovery;
- lesson stops presenting as unfinished after capability is known.

### Skill/Mastery

- slip-past ignores Swordsmanship in absence of `skillRelationship`;
- slip-past grants zero Swordsmanship practice;
- current sentry Methods share `rep_task_act_fight_bandit_sentry` unless explicitly authored otherwise;
- slip-past broad family remains Stealth;
- sword/evocation broad family remains Combat under current content;
- exact completion/familiarity never reveals a hidden Method;
- no Method XP/state is created.

### Validation

- static validator rejects malformed/non-array/empty explicit `discoveredIf`;
- editable/runtime validator rejects the same cases;
- unknown structured references in `discoveredIf` are rejected in both lanes;
- undeclared/misspelled capability flags cannot silently become permanent unreachable gates;
- current content without `discoveredIf` remains valid;
- unknown/undiscovered Method selection fails closed.

### UI/E2E

- undiscovered label/hint absent visually and from accessibility output;
- discovery transition reveals only the selected Method;
- known/unavailable lock copy is rendered and safe;
- available transition removes stale lock copy;
- two or more known Methods can be compared contextually;
- selection is keyboard/touch accessible and not color-only;
- active-task presentation retains chosen Method identity;
- `Why this time?` remains operable;
- exact familiarity remains sentry/task familiarity, not Method mastery;
- Learning has no Methods catalogue/count;
- reset retains known Method visibility only through retained underlying truth;
- 400px / 1.3× layout acceptance remains green;
- existing locked-Method and Skill/Mastery E2E regressions are updated without weakening their original guarantees.

Implementation acceptance must satisfy the current `CI_CHECKS.md` Forgejo contract.

---

## 15. Dominance and tradeoff check

The accepted/merged runtime content confirms three materially different current sentry approaches.

### Sword

Resolved production base time is **13,500 seconds / 3h45m**.

It requires current-loop sword access, has no mana cost, is committed/dangerous continuous practice, and uniquely provides relevant Swordsmanship learning while the fixed sentry challenge remains informative. Exact/broad Combat familiarity and Swordsmanship can reduce execution time.

Role: earlier conceptual access and broad combat learning, paid for with very high time/danger.

### Evocation

Current base Method time is **600 seconds / 10 minutes** before existing Aptitude time compression.

It requires Evocation level 1 and **6 mana**, with persistent magical investment plus recurring loop-local resource preparation.

Role: very fast execution purchased through magic progression and mana economy.

### Slip past him

Current base Method time is **660 seconds / 11 minutes**.

It requires:

- the large up-front world-observation investment needed to reach the 90% west-watch discovery; and
- the separate **900-second / 15-minute** one-time quiet-footwork lesson.

It has no recurring resource cost and uses broad Stealth familiarity, but grants no Swordsmanship learning.

Role: knowledge/route-planning investment exchanged for a low-recurring-cost non-combat bypass.

### Verdict

No route is strictly dominant across the full progression path:

- sword is slow but earlier and uniquely educational for Swordsmanship;
- evocation is fastest after magical development but consumes mana;
- slip-past is resource-free in repeated use but demands the largest sentry-specific discovery investment plus an independent capability lesson.

Slice 7 must not destroy this tradeoff by:

- making quiet footwork generate generic bypasses;
- removing the west-watch discovery requirement;
- giving slip-past Swordsmanship progression;
- adding Method XP/speed on top of existing Mastery;
- inferring solution availability from categories/names;
- making hidden alternatives visible for comparison.

Do not rebalance this with future Slice-8 Health.

---

## 16. Slice-8 exclusions

Slice 7 explicitly does **not** pull forward:

- Health;
- damage-model overhaul;
- wounds/injury architecture;
- recovery;
- Hydration;
- Satiety;
- survival HUD/UI;
- wider danger architecture;
- new sentry combat phases designed around Health;
- new health/damage previews used to compare Methods.

Current sentry danger/timing behavior remains as implemented before Slice 8.

---

## 17. Implementation ownership and scope

This is a **cross-lane Agent-40 implementation** because the approved contract touches both gameplay/content semantics and contextual presentation.

### Lane A responsibilities

- add `ActionMethod.discoveredIf`;
- enforce discovery + availability in engine selection/execution;
- reuse generic conditions;
- author the exact slip-past discovery/requirement separation;
- author Serah's quiet-footwork lesson and Story-approved effects;
- preserve persistence/reset semantics;
- extend static and editable/runtime validation;
- add engine/content/persistence regression tests;
- update authoring documentation.

### Lane B responsibilities

- filter undiscovered Methods completely;
- present discovered/unavailable/available/selected states;
- preserve final time/cost as primary information;
- retain active selected-Method identity;
- preserve Learning boundaries;
- meet keyboard/touch/accessibility/400px requirements;
- update E2E acceptance.

Lane B must not own or duplicate discovery truth in React state. Persistent truth remains in game state/content/engine.

Agent 40 must return to the owning discipline rather than invent a different rule if implementation reality contradicts this contract.

---

## 18. Final reconciliation findings

### Story

No unresolved Story blocker.

Canonical fiction is exact west-watch observation plus independently learned quiet footwork from Serah. Neither leaks or grants the other.

### Gameplay

No unresolved Gameplay blocker.

State semantics, discovery authoring, lesson access/cost, availability, persistence, Skill/Mastery interaction, reset behavior, validation and dominance are settled.

### UX

No unresolved UX blocker.

Hidden, locked, available, selected, executing and familiar presentations are settled; Learning remains Method-free and accessibility/responsive acceptance is defined.

### Slice 6 dependency

Resolved.

The actual Slice-6 implementation was independently accepted at exact HEAD `30f5701993727382143f4bae71fa7a4a67a6a442` with zero findings and all exact-head required Forgejo checks passing. It was then merged to `main` as `0b41dabf89b8f36ed2aafd48eb3e58d0cfbc6e78`.

PR #4 was refreshed/rebased onto that merged foundation before this final contract was written.

### Historical specialist snapshots

Some specialist documents correctly preserve earlier reviewed-state notes saying Slice 6 was still open or awaiting final acceptance. Those lines are historical snapshots, not current blockers. This document records the authoritative post-acceptance/post-merge reconciliation.

### Unresolved findings

**None that block implementation.**

No implementation-critical decision remains for Agent 40.

---

## 19. Readiness gate

All final gates are satisfied:

- **Story ready:** yes.
- **Gameplay ready:** yes.
- **UX ready:** yes.
- **Actual Slice-6 implementation independently accepted:** yes, exact HEAD `30f5701993727382143f4bae71fa7a4a67a6a442`.
- **Accepted Slice-6 implementation merged and final planning branch refreshed against it:** yes.
- **Selected sentry alternative exists in current content:** yes, `method_slip_past`.
- **Discovery/persistence/prerequisite/availability semantics settled:** yes.
- **Method/Mastery and Method/Skill relationships settled:** yes.
- **UX behavior settled:** yes.
- **Authoring/validation/old-save behavior settled:** yes.
- **Deterministic end-to-end acceptance path settled:** yes.
- **Required tests settled:** yes.
- **Dominance checked without Slice-8 Health:** yes.
- **No implementation-critical decision left for Agent 40:** yes.

# SLICE 7 IMPLEMENTATION READY
