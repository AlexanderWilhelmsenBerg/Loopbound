# Slice 6 — Cross-discipline integration and implementation-readiness

Owner: **Agent 00 — Planner / Game Director**  
Mode: **cross-discipline integration / implementation readiness**  
Scope: **Slice 6 — first teacher-raised Skill ceiling vertical slice**  
Planning PR: **#43 — `planning/slice-6-readiness`**

## 1. Integration status

Story, Gameplay and UX are mutually compatible and are integrated below into one implementation contract for:

> **need → source → instruction → renewed practice**

The design contract is coherent, but the implementation gate is not yet satisfied. At this integration pass, Slice 5 is still an open draft implementation PR and has not received independent Agent-50 acceptance. Because Slice 6 must bind to the **actual accepted** Slice-5 interfaces and behavior, this document is a provisional implementation contract rather than permission to start Slice-6 implementation.

### Mandatory dependency gate

Agent 40 must **not** begin Slice 6 from this document until both are true:

1. Slice-5 implementation PR #44 is complete at a stable final HEAD; and
2. Agent 50 has independently accepted that exact HEAD (or the resulting merged `main` containing it).

After that acceptance, Agent 00 must refresh this file against the accepted code. If the accepted Slice-5 implementation matches the interfaces/semantics recorded below, this contract needs only the dependency snapshot updated and the final verdict flipped. If it differs materially, reconcile the smallest affected section before implementation.

---

## 2. Refresh snapshot and evidence

Snapshot used for this integration pass:

- `main`: `7e24529b2a9e419218d2a1423d832b1bf587c8ef`
- PR #43 HEAD before this integration commit: `cfec991eaf662a7bac65d95571e8072b82787a9a`
- Slice-5 implementation PR: **#44 — Implement Slice 5 applied Skill learning**
- Slice-5 implementation branch: `feature/slice-5-applied-skill-learning`
- Slice-5 implementation HEAD at final pre-write refresh: `49ff62d6e936ac0a8532da43aa536bf36a0e3e8d`
- PR #44 state at integration: **open draft**, no independent review/acceptance recorded

All three required specialist files exist and are ready:

- `10-story.md` — **STORY READY**
- `20-gameplay.md` — **GAMEPLAY READY**
- `30-ux.md` — **UX READY**

Reconciled sources also include:

- current `AGENTS.md` and `plan.md`;
- accepted Slice-5 planning under `sprint-planning/slice 5/`;
- current PR #44 implementation, including Skill persistence/ceiling helpers and lived-practice path;
- `src/content/story/bellhollow.json`;
- `docs/story/acts/act-01-story-contract.md`;
- `docs/story/areas/act-01-gazetteer.md`;
- current condition/effect plumbing;
- current Learning/Memory UI shape.

Canon independently supports Serah Rook as the Bellhollow source: the Act-1 contract assigns her footwork, safe weapon handling and road-guard combat, and Bellhollow canon includes Serah and the watch as ordinary village life. Slice 6 therefore extends existing fiction rather than inventing a trainer institution.

### Current Slice-5 implementation reconciliation

The current implementation direction is compatible with Slice 6 and establishes the intended seam:

- `swordsmanship` has authored `selfTaughtCeiling: 25`;
- competence is persistent at `skill:<id>:competence`;
- current ceiling is persistent at `skill:<id>:ceiling`;
- recognition is persistent at `skill:<id>:known`;
- `getSkillCeiling(...)` resolves absent/invalid stored state to the authored self-taught baseline;
- `setSkillCeiling(...)` writes a validated absolute ceiling value;
- lived qualifying practice changes competence toward the current ceiling;
- practice at/above the ceiling returns zero broad-Skill gain;
- there is no overflow bank to release later;
- Mastery and Skill performance remain separate and combine only through the accepted progression-speed path;
- current content conditions expose `skillAtLeast`, but the inspected implementation does not yet expose the two Slice-6 read predicates described below;
- current effects do not yet expose a generic Skill-ceiling raise effect.

Those are useful implementation seams, **not acceptance evidence**. PR #44 remains in progress, so repository behavior is not yet final for Slice 6.

---

## 3. Intended player experience

Slice 6 is the first proof that a self-taught plateau is a **problem the world can answer**, not an arbitrary upgrade shop.

1. **Need** — the player genuinely reaches the Swordsmanship self-taught ceiling and sees that ordinary self-practice no longer advances broad competence.
2. **Source** — only then does Bellhollow fiction reveal that Serah Rook can see and correct faults the player can no longer diagnose alone.
3. **Instruction** — the player demonstrates their existing form; Serah identifies the missing principle and spends meaningful loop time teaching it.
4. **Renewed practice** — the lesson raises future learning potential but gives zero competence. The player must go practice again to prove that learning has resumed.

The emotional/mechanical point is: **Serah gives the player a better standard for judging practice; she does not pour competence into them.**

---

## 4. Canonical teacher/source and reveal chain

### Teacher

**Serah Rook** is the single Slice-6 teacher/source.

Her fiction remains ordinary Bellhollow watch / road-guard life. She is not presented as a trainer menu, guild progression vendor or permanent-memory NPC.

### What is hidden before the plateau

Serah may exist normally in Bellhollow before Slice 6 becomes relevant, but nothing in Learning, Journal, action hints or locked lesson UI may identify her as the Swordsmanship solution before the player has actually reached the self-taught plateau.

### Legitimate reveal

The source reveal occurs only when all of the following persistent truths are satisfied:

- Swordsmanship has been legitimately recognized as known;
- Swordsmanship competence is at least `25`;
- the resolved current Swordsmanship ceiling is still below `50`;
- the Serah source reveal has not already been retained.

The reveal fiction is the Story-owned watch-drill observation: the protagonist sees **Serah correcting an ordinary Bellhollow watch drill** and realizes that she can see mistakes the protagonist no longer knows how to see.

The retained player knowledge is:

> **Serah Rook may be able to correct my Swordsmanship.**

### Canonical content identifiers

These identifiers are the Slice-6 integration contract so Agent 40 does not need to invent parallel naming:

- retained source-known flag: `serah_swordsmanship_source_known`
- reveal event: `evt_serah_swordsmanship_source_revealed`
- reveal dialogue: `dlg_serah_swordsmanship_source_revealed`
- demonstration action: `act_demonstrate_swordsmanship_to_serah`
- demonstration method: `m_demonstrate_self_taught_form`
- loop-local demonstration flag: `serah_swordsmanship_demo_complete`
- lesson action: `act_learn_measure_and_recovery_from_serah`
- lesson method: `m_serah_measure_and_recovery_lesson`
- lesson completion event: `evt_serah_swordsmanship_lesson_complete`

The IDs are implementation bindings only. Final authored prose remains the Story/UX wording in the specialist handoffs and this integration file; do not invent additional curriculum, lore or teacher tiers around them.

---

## 5. Required read-only content conditions

Slice 6 must express its gates through normal content predicates, not engine-side teacher special cases.

### Existing predicate to reuse

- `skillAtLeast` — use the authoritative Swordsmanship competence helper; do not duplicate competence storage or infer from Mastery.

### Minimal new predicates

If the final accepted Slice-5 implementation still lacks equivalents, add these generic conditions:

1. `skillKnown`
   - fields: `skillId`
   - true only when the authoritative persistent Skill-known helper says that Skill has been recognized;
   - needed because competence alone must not leak an unrecognized Skill on migrated/edge-case saves.

2. `skillCeilingBelow`
   - fields: `skillId`, `value`
   - resolves the current ceiling through the authoritative Skill ceiling helper;
   - for this slice: `skillCeilingBelow(swordsmanship, 50)`.

Both predicates require the same static and editable/runtime validation discipline as other content conditions: known Skill ID, finite legal numeric threshold, fail closed on malformed data. If accepted Slice 5 lands equivalent generic predicates under different names, **reuse those names rather than introducing aliases** and update this file during the mandatory post-acceptance refresh.

---

## 6. Demonstration contract

The demonstration is the prerequisite **after** the source is legitimately known. It proves foundation and gives Serah something concrete to correct; it is not a competence test that awards progression.

### Availability

`act_demonstrate_swordsmanship_to_serah` is available in Bellhollow only when:

- `serah_swordsmanship_source_known == true`;
- Swordsmanship is known;
- `skillAtLeast(swordsmanship, 25)`;
- `skillCeilingBelow(swordsmanship, 50)`;
- `serah_swordsmanship_demo_complete` is false in the current loop.

### Execution

- duration: **300 in-loop seconds (5 minutes)**;
- resource/gold cost: **none**;
- deterministic: **yes**;
- random failure / health check / combat check: **none**;
- completion effect: set loop-local `serah_swordsmanship_demo_complete = true`;
- Swordsmanship competence gain: **exactly zero**;
- Swordsmanship ceiling change: **zero**;
- Slice-5 Skill practice relationship: **none**;
- no hidden sentry information, Method or route knowledge is granted.

The action may receive whatever ordinary exact-action Mastery the engine applies generically, but Slice 6 must not author a broad Combat/Swordsmanship mastery shortcut or special exception for it. The prerequisite is knowledge/competence, not a Mastery score.

### Story meaning

Serah identifies the self-taught fault: the protagonist can chain actions but has not learned deliberate **recovery of balance, measure and guard**. The demonstration is small and controlled, not a fetch quest, kill requirement or equipment gate.

### Reset

The demonstration flag is physical current-loop state and resets normally. Before the permanent lesson it must be performed in the same loop as the lesson. After the ceiling has already been raised, the demonstration is no longer a required progression step.

---

## 7. Lesson contract

### Availability

`act_learn_measure_and_recovery_from_serah` is available only when:

- `serah_swordsmanship_demo_complete == true` in the current loop; and
- `skillCeilingBelow(swordsmanship, 50)` remains true.

The lesson therefore cannot be front-loaded before the genuine plateau, source reveal or demonstration.

### Pre-commit UX

Before committing time, show all of the following together:

- teacher/source: **Serah Rook**;
- lesson label corresponding to Story's **measure and recovery** instruction;
- duration: **30 minutes**;
- cost: **no resource/gold cost**;
- prerequisite state in plain language;
- exact consequence copy:

> **Raises Swordsmanship learning potential. Your current competence will not increase from the lesson alone.**

Do not use purchase/upgrade/tier-store framing and do not surface raw `25 → 50` arithmetic as the normal player-facing pitch.

### Execution

- duration: **1800 in-loop seconds (30 minutes)**;
- resource/gold cost: **none**;
- combined demonstration + lesson time: **2100 in-loop seconds (35 minutes)**;
- deterministic;
- no new Method;
- no competence grant;
- no XP grant;
- no Mastery grant beyond any ordinary engine behavior that comes from merely performing an action;
- no challenge-relevance rewrite;
- no Skill learning formula change.

The 30-minute duration and target `50` are accepted Slice-6 tuning seeds. Do not retune Slice 5 to make this lesson arrive sooner; if plateau timing later proves undesirable, that belongs to the owning Gameplay/balance pass.

### Lesson fiction

Serah teaches the principle that a movement is not finished until the protagonist is **balanced, guarded and able to choose again**. The permanent change is an external standard for self-correction: the protagonist can now see the mistake. Fixing it still requires practice.

---

## 8. Ceiling mutation, idempotency and no-overflow semantics

### Exact old/new contract

- authored self-taught baseline ceiling: **25**
- first instructed target ceiling: **50**
- lesson mutation: **raise to at least 50**, never `+25`

Semantically:

```text
resolvedCurrentCeiling = authoritative current Skill ceiling
newCeiling = max(resolvedCurrentCeiling, 50)
competenceAfter = competenceBefore
```

### Required generic effect

If final accepted Slice 5 does not already expose an equivalent, add one generic content effect:

`raiseSkillCeilingAtLeast(skillId, value)`

For this lesson:

`raiseSkillCeilingAtLeast(swordsmanship, 50)`

The effect must use the authoritative Skill ceiling helpers and must:

- never lower a valid higher ceiling;
- never add a delta;
- never change competence;
- never change Skill-known state;
- never award XP or Mastery;
- never release old plateau attempts as progress;
- be idempotent when applied repeatedly;
- reject/fail closed on unknown Skill, non-finite value, `<= 0`, or value above the global Skill competence maximum.

Do not add a Serah-specific mutation in engine code. Content chooses the Skill and threshold; the engine only supplies the generic effect.

### Critical acceptance fixtures

Canonical ordinary case:

```text
before lesson: competence 25, ceiling 25
complete lesson
immediately after: competence 25, ceiling 50
```

No fresh practice means competence remains `25`, regardless of how much old self-practice occurred at the prior plateau.

Historical/future-state behavior:

- `S=40, C=25` → lesson yields `S=40, C=50`;
- `S=55, C=25` → lesson yields `S=55, C=50`; do not clamp competence down and do not grant gain until a future ceiling exceeds competence;
- valid `C=60` → this Slice-6 lesson has no effect and is not offered as required progression;
- malformed/missing ceiling resolves through Slice-5 repair/baseline semantics before the at-least mutation.

---

## 9. Persistent lesson state, repeat behavior and reset behavior

### Mechanical completion truth

Do **not** create a second persistent “lesson purchased” progression value solely to control mechanics. A resolved Swordsmanship ceiling of at least `50` is sufficient proof that this lesson's mechanical effect has already been learned.

`serah_swordsmanship_source_known` remains a separate persistent narrative knowledge fact because source discovery and mechanical ceiling state are different truths.

### Repeat behavior

After Swordsmanship ceiling is already at least `50`:

- the progression lesson is not offered as a useful repeat action;
- applying the same ceiling-raise effect again would be a no-op anyway;
- Serah may have ordinary/revisit dialogue, but the lesson does not stack and no future curriculum tier is promised.

### Loop reset

Survives reset:

- Swordsmanship competence under existing Slice-5 semantics;
- raised current ceiling;
- Swordsmanship known-state;
- retained fact that Serah can correct this Swordsmanship plateau.

Resets normally:

- demonstration completion;
- Serah's physical memory of this loop;
- watch-drill physical state;
- any current-loop task/result presentation.

The player therefore never needs to ritualistically replay the demonstration/lesson each loop after learning it once.

---

## 10. Renewed-practice proof

Instruction is not complete as a player-facing loop until **fresh qualifying practice** produces new competence above the old plateau.

After the lesson, reuse Slice 5 unchanged:

- same `swordsmanship` Skill;
- same `act_train_swordplay` / `m_drill` adaptive practice source;
- same lived-time formula;
- same practice quality and relevance rules;
- same plateau snap;
- same performance contribution;
- same Mastery behavior.

Canonical deterministic proof from Gameplay:

```text
start fresh practice: S = 25, C = 50, Q = 1, I = 1
1 effective hour later: S ≈ 26.690
positive fresh gain: ≈ 1.690
```

Old practice performed while `S == C == 25` remains zero forever; nothing is banked.

Sentry challenge relevance remains exactly Slice 5's accepted challenge model. A weak/irrelevant challenge may still give zero broad-Skill gain after instruction; that does **not** mean the lesson failed.

---

## 11. Post-lesson Learning UI and feedback

Slice 6 extends the accepted Slice-5 Learning presentation; it does not create a trainer progression screen.

### Immediately on lesson completion

Show an explicit result/confirmation:

**Status**

> **Learning potential raised**

**Supporting copy**

> **Your current Swordsmanship is unchanged. Further suitable practice can teach you again.**

This confirmation is caused by the lesson result/effect. It does not require competence to move and must not masquerade as a Skill-gain event.

### Persistent Learning state

After reset/load, the Learning row must derive its truthful capacity from authoritative competence + current ceiling. A raised ceiling persists even though Serah has forgotten the physical lesson.

Do not require a duplicate persistent lesson boolean merely to render this state. The row can distinguish `current ceiling > authored self-taught ceiling` from the original self-taught plateau while continuing to use Slice-5 competence/state wording.

### First fresh positive practice after instruction

When a qualifying Slice-5 practice episode resolves with a positive Swordsmanship gain while the current ceiling is above the authored self-taught ceiling, show the compact acknowledgement:

> **Practice is teaching you again.**

This is feedback about a real positive gain, never about lesson completion itself. It must use the actual Skill-practice result (`gain > 0`), not elapsed lesson time, Mastery gain or a guessed UI timer.

A one-time acknowledgement may use a narrow presentation acknowledgement state if the final accepted Slice-5 UI/result architecture requires it, but that state must not participate in progression gating or ceiling semantics. Agent 00 must reconcile the exact mechanism after Slice-5 acceptance rather than asking Agent 40 to invent a second progression truth.

### Challenge-irrelevant feedback

Preserve Slice-5 wording/meaning for a source that is no longer challenging enough. Do not tell the player the lesson failed and do not silently convert irrelevant practice into learning.

### Responsive/accessibility acceptance

Preserve Agent-30 requirements:

- usable at 400 CSS px width at 1.3× browser zoom;
- no horizontal scrolling for the lesson/Learning state;
- keyboard reachable actions;
- touch targets remain usable;
- meaning does not rely on color or hover alone.

---

## 12. Method and curriculum decision

**Slice 6 unlocks no new Method.**

That decision is final for this slice.

- the demonstration and lesson are ordinary authored actions/methods used to represent the interaction;
- they do not become combat Methods;
- Serah does not unlock a new sentry bypass, attack form or route;
- no generic teacher curriculum tree, lesson tier framework or training shop is introduced;
- wider Method integration remains later work.

This protects the architecture boundary:

- **Skill** = broad transferable competence;
- **Mastery** = exact-task/local execution familiarity;
- **Method** = distinct way to perform an action;
- **instruction** in this slice = raises the Skill learning ceiling only.

---

## 13. Story and UX wording contract

### Story-owned truths

Implementation must preserve these exact meanings:

- Serah Rook is the teacher;
- reveal comes from observing her correct the watch only after the genuine plateau;
- she diagnoses measure/recovery/guard, not a secret technique;
- protagonist conclusion after instruction is effectively: **I can see the mistake now. Fixing it is going to take practice.**
- Serah forgets across loop reset; protagonist retains the learning;
- no Vane, catastrophe, tower, bandit or hidden-sentry reveal is coupled to the lesson.

### UX-owned player-facing copy

Use these strings for the core progression communication unless Agent 10/30 explicitly revise them on PR #43 before implementation:

- pre-lesson consequence: **Raises Swordsmanship learning potential. Your current competence will not increase from the lesson alone.**
- completion status: **Learning potential raised**
- completion support: **Your current Swordsmanship is unchanged. Further suitable practice can teach you again.**
- first real renewed gain: **Practice is teaching you again.**

Keep Slice-5 plateau wording intact:

- **Self-taught limit reached**
- supporting meaning: self-practice cannot currently improve broader Swordsmanship; new instruction or insight is required.

Do not expose Serah's name in that generic plateau text before the authored source reveal.

---

## 14. Validation and authoring contract

Slice-6 implementation requires both existing content-validation lanes to understand the new generic primitives.

### Static/source content validation

Validate:

- `skillKnown.skillId` exists;
- `skillCeilingBelow.skillId` exists;
- `skillCeilingBelow.value` is finite, `> 0`, and `<= competenceMax`;
- `raiseSkillCeilingAtLeast.skillId` exists;
- `raiseSkillCeilingAtLeast.value` is finite, `> 0`, and `<= competenceMax`;
- Bellhollow lesson/action references resolve;
- source/reveal/dialogue/action IDs are unique and resolvable;
- loop-local versus persistent flags use the intended condition/effect types.

### Editable/runtime validation

Mirror the same contracts for editable content/runtime ingestion. Malformed ceiling effects/predicates must fail closed and must never mutate arbitrary `persistent.progress` keys.

### Documentation

If these primitives are new after the final Slice-5 acceptance refresh, update `CONTENT_AUTHORING.md` with:

- `skillKnown`;
- `skillCeilingBelow`;
- `raiseSkillCeilingAtLeast`;
- the distinction between a persistent Skill ceiling and current-loop teacher/demo state;
- the rule that ceiling instruction does not grant competence or release overflow.

Do not document Serah as a hard-coded engine concept; Serah is content using generic primitives.

---

## 15. Required tests

Agent 40 must cover the integrated contract at the smallest appropriate levels. Agent 50 must independently accept the finished slice beyond merely seeing green CI.

### Reveal and secrecy

1. plateau wording never names Serah before the source reveal;
2. source reveal cannot fire before Swordsmanship is known;
3. source reveal cannot fire before actual competence `25`;
4. source reveal cannot fire when current ceiling is already `>= 50`;
5. source reveal fires legitimately in Bellhollow after the real plateau and persists its source-known fact;
6. reset does not make Bellhollow/Serah remember the prior physical interaction.

### Demonstration

7. demonstration requires source-known + known Skill + competence `>=25` + ceiling `<50`;
8. demonstration costs exactly 300 loop seconds and zero resources;
9. demonstration grants zero Swordsmanship competence and zero ceiling change;
10. demonstration sets only the intended loop-local prerequisite state;
11. demonstration resets on loop reset;
12. no sentry/tower/Method knowledge is granted.

### Lesson / ceiling

13. lesson requires demonstration this loop and ceiling `<50`;
14. lesson costs exactly 1800 loop seconds and zero resources;
15. canonical `S25/C25` becomes `S25/C50`;
16. lesson competence delta is exactly zero;
17. repeated `raiseSkillCeilingAtLeast(...,50)` is idempotent;
18. valid ceiling above `50` is never lowered;
19. competence above old/new ceiling is never clamped;
20. malformed/missing ceiling follows accepted Slice-5 resolution/repair before mutation;
21. no additive `+25` behavior exists.

### No overflow / renewed practice

22. any amount of pre-lesson plateau practice remains zero gain;
23. lesson completion alone releases no stored competence;
24. fresh adaptive drill after lesson produces positive gain;
25. canonical one-hour fresh-practice fixture from `S25/C50/Q1/I1` resolves approximately `S26.690` within deterministic tolerance;
26. reaching `C50` later again gives literal zero further broad-Skill gain;
27. fixed sentry relevance and `Q=0` behavior remain unchanged from Slice 5;
28. Mastery can still behave independently while Skill is plateaued/irrelevant.

### Persistence / repeat

29. `C50` survives save/load;
30. `C50` survives loop reset;
31. source-known fact survives loop reset;
32. demo flag does not survive reset;
33. no replay of the lesson is required to reactivate the ceiling;
34. completed lesson is not presented as a repeatable progression purchase;
35. missing source-known narrative state cannot erase an already-valid raised ceiling.

### UI / wording / accessibility

36. lesson pre-commit shows teacher, duration, zero cost, prerequisite and zero-immediate-competence consequence before commitment;
37. completion shows `Learning potential raised` and unchanged-competence support copy;
38. first actual positive post-lesson practice can show `Practice is teaching you again.` only on real gain;
39. challenge-irrelevant feedback remains distinct from plateau/instruction failure;
40. no Method/curriculum UI appears;
41. Learning/lesson flow remains usable at 400 CSS px and 1.3× zoom without horizontal scrolling;
42. keyboard/touch/non-color cues remain usable.

### Regression

43. all accepted Slice-5 Skill formula tests stay unchanged and green;
44. existing Mastery caps and action timing remain unchanged except for the already-accepted Slice-5 Skill contribution;
45. saves without Slice-6 state preserve Slice-5 baseline ceiling `25`;
46. unrelated Skills/actions receive no instruction behavior through naming/category inference.

Required repository validation after implementation:

```text
npm run typecheck
npm run lint
npm run validate:content
npm test
npm run test:e2e
npm run build
```

Passing those checks is necessary, not sufficient. Agent 50 must also verify the intended player experience: the world answers a real plateau, instruction costs meaningful loop time, competence does not jump, and fresh practice is visibly necessary afterward.

---

## 16. Cross-discipline reconciliation matrix

| Question | Integrated decision |
| --- | --- |
| Teacher/source | **Serah Rook**, Bellhollow watch / road-guard combat source |
| Legitimate reveal | only after recognized Swordsmanship reaches its actual self-taught plateau; observe Serah correcting the watch |
| Persistent source knowledge | `serah_swordsmanship_source_known` |
| Prerequisite | source known + Swordsmanship known + competence `>=25` + ceiling `<50`; then same-loop controlled demonstration |
| Demonstration | 5 minutes, no resource cost, loop-local completion, zero Skill gain |
| Lesson content | measure, recovery, returning to guard as a standard for self-correction |
| Lesson duration/cost | 30 minutes, no resources/gold |
| Old/new ceiling | authored self-taught `25`; instruction raises to **at least `50`** |
| Mutation | idempotent max/current-at-least effect; never additive |
| Immediate competence | exactly zero |
| Old overflow | none; never banked/released |
| Persistent lesson state | authoritative raised Skill ceiling; source-known fact is separate narrative knowledge |
| Repeat behavior | no useful repeat progression lesson; same effect is a no-op; no stacking |
| Reset | raised ceiling/source knowledge persist; Serah/demo physical state resets |
| Renewed-practice proof | fresh accepted Slice-5 drill must produce real positive gain after lesson |
| Method/curriculum | **none in Slice 6** |
| Learning UI | `Learning potential raised`; competence unchanged; fresh-practice acknowledgement only on actual gain |
| Formula/challenge relevance | unchanged from accepted Slice 5 |

No Story/Gameplay/UX contradiction remains.

---

## 17. Readiness gate and smallest repair

### Discipline gates

- Story: **ready**
- Gameplay: **ready**
- UX: **ready**
- Cross-discipline design integration: **ready**
- Actual accepted Slice-5 implementation checked: **not satisfied**

### Blocking owner and smallest repair

**Primary owner: Agent 40 — Slice-5 Implementation Owner**

Finish PR #44 against the accepted Slice-5 contract and leave one stable final implementation HEAD with its required validations green. Do not modify Slice-6 planning while doing so.

**Acceptance owner: Agent 50 — Code Reviewer / Acceptance**

Independently review and accept that exact Slice-5 implementation HEAD, including the actual Learning UI, persistence/ceiling behavior, no-overflow semantics, validation lanes and required tests.

**Then: Agent 00**

Refresh `main`, PR #43 and the exact accepted Slice-5 HEAD; reconcile this document only where the accepted implementation differs; otherwise update the dependency snapshot and final readiness verdict. No specialist rewrite is currently required.

Until that sequence is complete, Agent 40 must not treat PR #43 as authorization to implement Slice 6.

**SLICE 6 IMPLEMENTATION NOT READY**
