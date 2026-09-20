# Slice 6 — Gameplay Mechanics & Balance handoff

**Owner:** Agent 20 — Gameplay Mechanics & Balance  
**Mode:** instruction-readiness  
**Scope:** PR #43 / `planning/slice-6-readiness` only  
**Implementation:** none in this handoff

## 1. Reviewed exact state

This handoff was prepared after refreshing:

- `main = 7e24529b2a9e419218d2a1423d832b1bf587c8ef`;
- PR #43 HEAD at the start of this handoff: `e5ccec2883f04174da161722e2c17232a2770801`;
- `feature/slice-5-applied-skill-learning = 7e24529b2a9e419218d2a1423d832b1bf587c8ef` at both the initial and pre-write refreshes, so **no Slice-5 implementation commit was present remotely yet**;
- accepted Slice-5 planning under `sprint-planning/slice 5/`, especially `00-integration.md`, `10-story.md`, `20-gameplay.md`, and `30-ux.md`;
- current `AGENTS.md`, `plan.md`, `CONTENT_AUTHORING.md`, and `CI_CHECKS.md`;
- current Skill helper/state (`src/engine/skills.ts`, persistent `progress` shelf, `skillAtLeast` condition);
- current condition/effect/event/action primitives (`src/model/content.ts`, `src/engine/conditions.ts`, `src/engine/EventEngine.ts`);
- current Bellhollow content (`src/content/story/bellhollow.json`).

At the reviewed `main`, Slice 4 is present but Slice 5 is not yet implemented. The accepted Slice-5 planning is therefore authoritative for the intended learning formula and state shape until Agent 00/40 can re-check the actual Slice-5 implementation.

During final reconciliation, both `sprint-planning/slice 6/10-story.md` and `sprint-planning/slice 6/30-ux.md` had landed on PR #43. Story selects **Serah Rook** and a controlled demonstration after the genuine plateau; UX independently requires contextual instruction, zero immediate competence, no trainer-shop presentation, and defaults to **no Method**. Those live handoffs are reconciled in §16.

---

## 2. Inherited Slice-5 rules — unchanged

Slice 6 must preserve all of the following without reinterpretation:

- production Skill: `swordsmanship`;
- competence scale: `0..100` for normalization/validation;
- initial self-taught ceiling: `25`;
- persistent competence, current ceiling and known state;
- fractional lived-time learning;
- accepted diminishing-learning formula;
- finite `plateauSnap = 0.05` behavior;
- literal zero gain at/above the current ceiling;
- no overflow, banked XP, banked practice, delayed payout, or completion bonus;
- challenge relevance `Q` as an independent gate on broad Skill learning;
- exact task Mastery and broad Combat Mastery remain independent of Swordsmanship competence;
- higher Swordsmanship continues to affect approved relevant execution performance under the Slice-5 contract;
- exact/broad Mastery caps remain unchanged;
- challenge relevance remains allowed to reach literal zero while exact Mastery can still grow.

Slice 6 changes only the **current persistent learning ceiling** after earned instruction. It does not redesign the Slice-5 learning engine.

---

## 3. Intended mechanical loop

The first complete instruction loop is:

> **need → source → demonstration → instruction → renewed practice**

The meaningful choices are time and route allocation, not payment for competence:

1. the protagonist actually exhausts the self-taught ceiling;
2. Story reveals one believable Bellhollow instruction source through authored knowledge;
3. in a loop where the source is physically reached, the protagonist spends time demonstrating enough technique for instruction to proceed;
4. the protagonist spends additional in-loop time on the lesson;
5. lesson completion raises the persistent current Swordsmanship ceiling but grants **zero** Swordsmanship competence;
6. subsequent qualifying Slice-5 practice, in the same or later loop, resumes positive learning from the unchanged competence value.

This should feel like opening another stretch of road, not teleporting down it.

---

## 4. Lesson prerequisite — smallest meaningful gate

### 4.1 Required permanent prerequisites

The lesson may become mechanically available only when all of these are true:

1. **Swordsmanship is legitimately known** under the accepted Slice-5 recognition contract.
2. **Current Swordsmanship competence is at least `25`.**
3. **The current Swordsmanship ceiling is still below the lesson target (`50`).**
4. **Story's authored teacher/source knowledge prerequisite is true.** Story owns the exact persistent fact and its identifier.

The first three together mean the protagonist has actually encountered the self-taught limit rather than merely being close to it.

### 4.2 Why actual `25` is required

Do **not** unlock the lesson merely for being near the limit. The plateau is the mechanical need that makes instruction meaningful. Requiring `25` avoids a teacher becoming an optimization purchase before the player experiences the limitation the feature exists to solve.

This is not meaningless grind added by Slice 6: `25` is the already-approved Slice-5 finite endpoint. Slice 6 adds no additional competence threshold beyond reaching that real endpoint.

### 4.3 No additional arbitrary gates

Do not additionally require:

- a higher competence than `25`;
- a number of deaths/loops;
- gold;
- exact sentry Mastery completion;
- broad Combat Mastery completion;
- a magical Aptitude level;
- a second journal topic solely to pad the chain.

Story may require the protagonist to **know of the source**, but Gameplay should not add a second hidden grind gate on top of the plateau.

### 4.4 Condition representation

Existing `skillAtLeast` is sufficient for the competence requirement.

To use the ceiling itself as permanent completion proof without adding a duplicate completion flag, Slice 6 should add one small generic read-only condition:

```text
skillCeilingBelow(skillId, value)
```

Semantics:

- valid only for a known Skill reference and finite `0 < value <= 100`;
- resolves the current ceiling through the same authoritative Skill helper used by learning;
- returns true only when resolved current ceiling `< value`;
- malformed content fails validation;
- malformed imported state is first resolved/repaired under the Skill ceiling rules, then evaluated;
- no mutation occurs.

This condition is for gating content from an existing persistent Skill fact; it is **not** a generic Skill-purchase mechanism.

If the accepted Slice-5 implementation already provides an equivalent ceiling predicate, use it instead of adding a synonym.

---

## 5. Demonstration mechanics

A demonstration is required, but it remains a normal authored Bellhollow action/Method rather than a new challenge subsystem.

### 5.1 Exact state

After Story defines the teacher and fiction, author one teacher-local demonstration action/Method with these mechanical properties:

- available only when the permanent prerequisites in §4 are met;
- current-loop completion state: one loop-local flag, e.g. a Story-approved equivalent of `swordsmanship_teacher_demo_passed`;
- **demonstration time: `300` in-loop seconds (5 minutes)**;
- **resource cost: none**;
- completion sets the loop-local demonstration flag used by the lesson action;
- the flag resets normally on loop reset.

The identifier above is a mechanical example, not authority over Story naming. Story/Agent 00 should choose the canonical content id once teacher fiction lands.

### 5.2 Success semantics

This first demonstration is deterministic once its authored prerequisites are met. It is not a random combat roll and does not add Health/failure rules ahead of Slice 8.

Success means:

> the player committed the required five minutes and completed the authored demonstration action.

No extra stat check is needed. The meaningful skill proof is already `Swordsmanship >= 25`; the demonstration is the time/interaction proof that connects that capability to this teacher in this loop.

### 5.3 Swordsmanship learning from demonstration

The demonstration itself grants **no Swordsmanship competence**.

Do not author it as a Slice-5 Swordsmanship practice source. This avoids the absurdity of requiring the player to be plateaued, then secretly treating the admission test as a new self-teaching route.

### 5.4 Mastery behavior

Existing exact/broad Mastery rules apply normally if the authored action participates in Mastery. Do not special-case Mastery off in engine code merely because this is a demonstration.

If exact Mastery accrues for the demonstration, that is familiarity with performing this exact demonstration, not Swordsmanship competence and not permission to skip the lesson.

### 5.5 Repeat behavior

- before lesson completion, demonstration may be performed once per loop;
- resetting before taking the lesson means the physical demonstration must be repeated in a later loop;
- after the persistent ceiling has reached `50` or more, the first lesson chain is complete and the demonstration should no longer be offered as a required progression action;
- repeating/rep farming must never raise the Skill ceiling or create a hidden instruction stack.

---

## 6. Lesson time and cost

### 6.1 Implementation-facing values

First Swordsmanship lesson:

```text
lesson time = 1800 in-loop seconds (30 minutes)
lesson resource cost = none
```

Combined first-time teacher commitment after arrival:

```text
demonstration 300 sec + lesson 1800 sec = 2100 sec = 35 minutes
```

### 6.2 Why no gold cost

Bellhollow currently contains paid magical instruction, but that is not sufficient reason to turn mundane instruction into another shop transaction. This vertical slice specifically needs to prove that instruction opens learning potential rather than purchasing XP.

Time is already the primary resource, and 35 minutes plus travel/source-discovery opportunity cost is enough to make the decision real without inventing an unsupported Swordsmanship economy.

### 6.3 Why 30 minutes

Ten-minute lessons already exist for magical Aptitude content in Bellhollow. The first mundane ceiling-breaking lesson should feel more consequential than a quick XP lecture without consuming a huge fraction of the 48-hour loop. Thirty minutes is therefore a **provisional playtest seed**, fixed for implementation but expected to be tunable after the vertical slice is playable.

---

## 7. Exact lesson effect

### 7.1 Old and new ceiling

```text
old baseline/current self-taught ceiling = 25
first instructed target ceiling = 50
```

`50` is a **provisional playtest seed** for the first instructed ceiling. Agent 40 must implement this value, not choose another value during coding.

### 7.2 Mutation semantic

The lesson performs a deterministic **raise-to-at-least**, not an additive increment:

```text
currentCeiling = max(validResolvedCurrentCeiling, 50)
```

Author the reusable effect concept as:

```text
raiseSkillCeilingAtLeast(skillId, value)
```

Required semantics:

- target Skill must exist;
- `value` must be finite and within the Skill scale, `0 < value <= 100`;
- effect never lowers a valid current ceiling;
- effect never changes Skill competence;
- effect never changes Skill known state;
- effect never creates Skill XP, overflow, practice credit or Mastery;
- repeating the same effect is idempotent;
- a later/future lesson with a higher approved target may use the same primitive;
- this is **not** an unrestricted additive ceiling effect and there is no `+N ceiling` stacking primitive in Slice 6.

Validation must reject unknown Skill ids and malformed target values in both repository/static and runtime/editable content lanes.

### 7.3 Exact idempotency rule

For this lesson's target `50`:

```text
if resolved ceiling < 50: set persistent current ceiling to 50
if resolved ceiling >= 50: leave state unchanged
```

No amount of replay can produce `75`, `100`, or any other stacked result from this lesson.

---

## 8. Zero immediate competence — mandatory

Lesson completion grants **zero immediate Swordsmanship competence**.

Canonical acceptance example:

```text
before lesson:
  competence = 25
  ceiling = 25

after lesson:
  competence = 25
  ceiling = 50
```

The delta to competence is exactly:

```text
0
```

No old plateaued practice is remembered or released. No prior sentry attempts, drill time at the plateau, Mastery reps, demonstration time, or lesson duration becomes retroactive Swordsmanship gain.

The lesson changes what **future qualifying practice can teach**.

---

## 9. Renewed-practice proof

After instruction, reuse the existing Slice-5 learning formula unchanged:

```text
candidate = C - (C - S) * exp(-(R * Q * I * H) / C)
clamped   = min(C, max(S, candidate))
if C - clamped <= plateauSnap:
    S_new = C
else:
    S_new = clamped
gain = S_new - S
```

with inherited values including:

```text
R = 3.5 competence / effective in-loop hour
plateauSnap = 0.05
```

### 9.1 Production acceptance source

Use the accepted production adaptive sword drill (`act_train_swordplay` / `m_drill`) as the clean post-lesson proof when it exists in Slice-5 implementation:

```text
S = 25
C = 50
Q = 1
I = 1
H > 0
```

Therefore `gain > 0` for any positive qualifying lived practice duration large enough to survive floating-point resolution.

For a concrete one-hour proof:

```text
S_new = 50 - 25 * exp(-3.5 / 50)
      ≈ 26.690

gain ≈ +1.690
```

This proves the player starts from unchanged competence `25`; instruction did not award the `+1.690`. The later hour of practice did.

### 9.2 No old-overflow payout

A deterministic regression fixture must do this:

1. reach `S = 25`, `C = 25`;
2. spend additional qualifying drill time while plateaued and verify `gain = 0`;
3. take the lesson and verify `S = 25`, `C = 50` immediately;
4. advance **no** further practice time and verify `S` remains `25`;
5. advance fresh qualifying practice and only then verify positive gain.

This is the clearest proof that the raised ceiling opens future learning rather than cashing a hidden bank.

### 9.3 Same no-overflow rule at the new ceiling

When competence later reaches `50`, further qualifying practice again grants exactly zero until some future separately-approved instruction raises the ceiling. Slice 6 does not define that later lesson.

---

## 10. Persistent instruction state

### Decision: no separate permanent lesson-completed flag

The raised current ceiling is sufficient permanent mechanical proof that this lesson has already succeeded.

Do not add a duplicate persistent `lesson_completed`/`curriculum_rank` field merely to remember the same fact twice.

Derived mechanical completion is:

```text
resolved Swordsmanship ceiling >= 50
```

Story may retain its own already-legitimate permanent **source discovery/knowledge** fact because “I know this teacher/source exists” is semantically different from “this lesson already raised my ceiling.” That is not a duplicate lesson-completion flag.

If Agent 10/30 later demonstrates a concrete need for a named completed-lesson fact independent of ceiling value, Agent 00 must reconcile it explicitly. Gameplay does not currently require one.

---

## 11. Reset and replay semantics

### Same loop

After successful lesson completion:

- ceiling persists at `>= 50`;
- competence remains unchanged until later practice;
- the lesson action should no longer be progression-available because `skillCeilingBelow(swordsmanship, 50)` is false;
- the demonstration should likewise cease being required/offered for this completed chain;
- no replay can stack the lesson.

### Next loop

On reset:

Persistent:

- Swordsmanship competence;
- raised Swordsmanship ceiling;
- Swordsmanship known state;
- legitimate persistent source-discovery knowledge.

Reset normally:

- physical location;
- loop-local demonstration flag;
- other current-loop physical state.

Because the mechanical lesson is already permanent, the player does **not** need to revisit the teacher, redo the demonstration, or repeat the lesson merely to reactivate the raised ceiling.

The teacher may fictionally reset and fail to remember the prior lesson; that does not erase what the protagonist learned.

### Teacher interaction replay

If Story allows optional dialogue replay for flavor, it must not mutate the ceiling beyond the same idempotent target and must not award competence. Mechanical progression should already read as completed.

---

## 12. Old saves and repair

Preserve Slice-5 defaults exactly.

### Missing raised-ceiling state

No persisted Skill ceiling key means resolve to the authored self-taught baseline `25`. Do not infer that the lesson happened from Mastery, loop count, Bellhollow visits or historical combat.

### Malformed ceiling

Use the accepted Slice-5 repair/resolution rule:

- non-number / `NaN` / infinite → baseline `25`;
- below baseline → baseline `25`;
- above `100` → baseline `25` as malformed;
- valid `25..100` survives.

The Slice-6 effect operates on the **resolved valid ceiling**, then raises to at least `50` if applicable.

### Future save already above target

A valid imported/future ceiling `> 50` is preserved. This first lesson does nothing mechanically and must never lower it to `50`.

### Competence above old/new ceiling

Never clamp competence downward merely to fit this lesson.

Examples:

- `S = 40`, `C = 25`: lesson raises `C` to `50`, keeps `S = 40`; future practice may resume from `40` toward `50`.
- `S = 55`, `C = 25`: lesson raises `C` to `50`, keeps `S = 55`; gain remains zero because competence is still above the ceiling.
- `S = 55`, valid imported `C = 60`: lesson is already mechanically superseded and does nothing.

### Missing teacher/discovery state

Do not fabricate Story knowledge from the ceiling or competence on ordinary old saves.

However, a future/imported save with valid ceiling `>= 50` must still retain the mechanical benefit even if the teacher/source-discovery fact is absent. The lesson action is not needed to reactivate the ceiling. Missing narrative discovery may affect whether teacher-specific dialogue is shown, but must not regress Skill state.

---

## 13. Method / curriculum decision

### **No Method in Slice 6**

The ceiling raise alone is sufficient to prove the required vertical loop:

> plateau → discover source → invest in instruction → future practice becomes productive again.

Do not add a new combat Method, curriculum tree, stance, move list or Method progression system in this slice.

Reasons:

- Slice 7 explicitly owns broad Method integration;
- a Method is not necessary to prove renewed Skill learning;
- adding one here would entangle instruction readiness with alternative-solution UX and sentry method discovery;
- the lesson's conceptual teaching can be represented fictionally without introducing a mechanically selectable technique.

Existing `ActionMethod` remains the right primitive for the demonstration and lesson actions themselves; that does **not** mean the lesson unlocks a new combat Method.

---

## 14. Conditions/effects/content mapping

Use existing content architecture, not a teacher subsystem.

Expected chain:

1. Story-authored discovery/event establishes one legitimate persistent source-known fact.
2. A Bellhollow demonstration `ActionDef`/`ActionMethod` is gated by:
   - Story source-known condition;
   - Swordsmanship known state through the Slice-5 authoritative condition/helper if exposed to content;
   - `skillAtLeast(swordsmanship, 25)`;
   - `skillCeilingBelow(swordsmanship, 50)`.
3. Demonstration completion sets one loop-local flag.
4. A Bellhollow lesson `ActionDef`/`ActionMethod` requires that loop-local demonstration flag and `skillCeilingBelow(swordsmanship, 50)`.
5. Lesson completion/event applies:
   - `raiseSkillCeilingAtLeast(swordsmanship, 50)`;
   - Story/UX feedback effects only as approved by their handoffs.

Do not use `grantAptitudeXp`, generic resources, `grantMuscleMemory`, `setFlag` with a numeric pseudo-ceiling, or a new teacher service to emulate Skill instruction.

### New generic primitive required

Gameplay approves one generic mutation effect:

```text
raiseSkillCeilingAtLeast(skillId, value)
```

and one minimal read predicate if Slice 5 does not already provide an equivalent:

```text
skillCeilingBelow(skillId, value)
```

Both must use the same Skill ceiling helper/state as the learning engine.

### Validation

Repository/static and runtime/editable validation must reject:

- unknown Skill references;
- non-finite values;
- `value <= 0`;
- `value > 100`;
- malformed condition/effect shapes.

Runtime execution must fail closed for malformed content rather than mutating arbitrary progress keys.

`CONTENT_AUTHORING.md` and relevant Skill gameplay documentation must be updated when these primitives become real.

---

## 15. Balance assessment

### Time to the first plateau

Under the accepted Slice-5 formula, pure adaptive drill from `S = 0` toward `C = 25` reaches the `0.05` snap neighborhood after roughly:

```text
t ≈ (25 / 3.5) * ln(25 / 0.05)
  ≈ 44.4 effective hours
```

That is intentionally a substantial commitment relative to the fixed 48-hour loop, but competence persists across loops and normal play can mix practice sources. Slice 6 does **not** retune this inherited Slice-5 seed.

Agent 00/50 should nevertheless watch playtest pacing carefully: if ordinary players feel compelled to idle a drill for almost an entire loop solely to unlock the teacher, that is a Slice-5 tuning concern, not justification for Slice 6 to add a bypass grind or purchase.

### Cost of finding/accessing teacher

The teacher/source should require actual Bellhollow routing plus Story-authored discovery, but Gameplay adds no extra gold/resource toll. Route time matters because it competes with other loop goals.

### Lesson commitment

Once at the source, first completion costs:

```text
5 min demonstration + 30 min lesson = 35 min
```

This is large enough to be a deliberate loop choice and small enough that the player can still test renewed practice in the same loop if they planned well.

### Renewed-practice payoff

At `S = 25`, `C = 50`, adaptive drill produces about `+1.69` competence in one effective hour. The important payoff is not a one-time number; it is that practice becomes productive again and transferable performance can continue to improve under the unchanged Slice-5 rules.

### Route-planning effect

Before instruction, more plateaued self-practice has zero broad-Skill value. After discovering the teacher, a new route question exists:

> Is 35 minutes plus Bellhollow travel worth spending this loop to reopen future Swordsmanship growth, or should I pursue another objective first?

After the lesson is permanently learned, that detour is no longer mandatory. This preserves the time-loop fantasy: knowledge and instruction make later routes more efficient rather than forcing ritual replay.

### Dominant-strategy checks

- repeated lesson: no benefit;
- repeated demonstration after lesson: no progression benefit;
- gold farming: irrelevant to this lesson;
- plateau grinding before lesson: no banked payout;
- trivial sentry farming after lesson: challenge relevance still applies unchanged;
- exact Mastery farming cannot substitute for Skill instruction;
- reset cannot multiply the ceiling raise.

---

## 16. Cross-discipline status / unresolved dependencies for Agent 00

### Story — reconciled

The landed `10-story.md` selects **Serah Rook** as the teacher/source and matches the mechanical chain cleanly:

- source significance is learned only **after** the genuine self-taught plateau by observing Serah correct an ordinary Bellhollow watch drill;
- Serah's ordinary fiction is watch/road-guard work, not a trainer-menu role;
- the protagonist must show the self-taught form they have actually practiced;
- Serah diagnoses overreach/recovery/measure and teaches recovery to guard as an external standard for self-correction;
- the lesson changes what the protagonist can notice during future practice rather than granting finished competence;
- Story independently chooses **no new Method** in Slice 6;
- Serah resets with the world, while the protagonist retains the learned principle and does not need to retake the permanent lesson.

Gameplay therefore binds its previously generic source prerequisite to the Story-authored retained fact that, after the watch-drill observation, **Serah Rook may be able to correct the protagonist's Swordsmanship**. Story still owns the exact content id/flag/topic representation. That discovery fact remains semantically separate from lesson completion.

No Story/Gameplay mismatch remains. The `25` plateau gate is consistent with Story's explicit requirement that Serah become a progression source only after the genuine self-taught limit is known. The required controlled demonstration is also directly supported by Story's fiction.

### UX — reconciled

The landed `30-ux.md` also matches the Gameplay contract:

- teacher/source significance is contextual and must not leak before the authored reveal;
- the demonstration and lesson must expose their time/cost before commitment;
- lesson completion must say **learning potential is raised** while current competence is unchanged;
- no positive Swordsmanship competence delta may be shown for the lesson;
- the first later positive practice gain closes the loop with a compact renewed-learning acknowledgement;
- challenge-irrelevant post-lesson practice remains truthfully zero-gain under Slice-5 rules;
- repeating the lesson must not look useful or stackable;
- no global teacher/training/curriculum UI is introduced;
- UX independently defaults to **no Method** in Slice 6.

Gameplay's internal target ceiling is `50`, but UX is correct that the normal player-facing surface should communicate the semantic outcome rather than expose a raw `25 → 50` purchase-style transaction. Exact ceiling values remain appropriate for engine tests/admin diagnostics.

No UX/Gameplay mismatch remains. Agent 00 only needs to bind the final Story ids/copy and the concrete Slice-5 result/state APIs after that implementation exists.

### Slice-5 implementation

The remote Slice-5 implementation branch still matched `main` at the last refresh available while authoring this handoff. Agent 00 and Agent 40 must re-check its actual accepted implementation before Slice-6 implementation begins, especially:

- exact Skill ceiling helper/key;
- known-state representation/condition support;
- practice relationship shape on `ActionMethod`;
- authored adaptive drill ids;
- validation schema;
- learning formula implementation and snap behavior.

If Slice 5 implements equivalent generic helpers under different names, extend those rather than creating parallel primitives.

---

## 17. Required deterministic acceptance tests

Agent 40 must add/update tests so Agent 50 can independently verify all of the following.

### Prerequisites / availability

1. source unknown + plateau reached → teacher lesson chain unavailable;
2. source known + competence below `25` → demonstration unavailable;
3. source known + competence `25` + ceiling `25` → demonstration available;
4. ceiling already `>= 50` → first lesson progression chain unavailable/completed;
5. exact/broad Mastery values alone never satisfy the Skill prerequisite.

### Demonstration

6. demonstration consumes exactly `300` in-loop seconds before existing Mastery speed effects, using the normal resulting-time pipeline if Mastery applies;
7. demonstration costs no resource;
8. successful completion sets only the approved loop-local demonstration state plus normal independent Mastery effects;
9. demonstration itself grants zero Swordsmanship competence;
10. demonstration cannot be repeated for progression multiple times in the same loop;
11. reset before lesson clears the demonstration state and requires a new physical demonstration.

### Lesson

12. lesson is unavailable until the current-loop demonstration prerequisite is met;
13. lesson consumes exactly `1800` base in-loop seconds under the approved action-time semantics;
14. lesson costs no resource;
15. lesson at `S = 25`, `C = 25` produces exactly `S = 25`, `C = 50`;
16. competence delta from lesson is exactly zero;
17. lesson does not mutate exact Mastery, broad Combat Mastery, Aptitude or resources except normal action-time/mastery behavior explicitly authored for the lesson action itself;
18. same-loop replay cannot increase ceiling above `50`;
19. next-loop replay cannot increase ceiling above `50`;
20. a save already at `C = 50` remains `50`;
21. a valid save at `C = 60` remains `60`;
22. lesson never lowers a ceiling;
23. no infinite/additive stacking exists.

### Renewed practice / no overflow

24. plateau practice before instruction remains zero gain;
25. completing the lesson releases no competence without fresh practice;
26. fresh qualifying adaptive drill after the lesson yields positive gain using the unchanged Slice-5 formula;
27. canonical one-hour fixture from `S = 25`, `C = 50`, `Q = I = 1` resolves approximately `S = 26.690` within deterministic numeric tolerance;
28. growth starts from the unchanged old competence, not from a hidden overflow pool;
29. reaching the new ceiling again produces literal zero further broad-Skill gain;
30. the accepted plateau snap remains unchanged.

### Challenge relevance / Mastery independence

31. sentry challenge relevance still reduces/zeros broad Skill gain exactly as Slice 5 specifies after the ceiling raise;
32. `Q = 0` still gives zero Swordsmanship gain even with `C = 50`;
33. exact Mastery may still grow while `Q = 0`;
34. exact Mastery may still grow while Swordsmanship is plateaued at the new ceiling;
35. Skill may grow on a relevant source while exact Mastery is complete;
36. Slice-5 Mastery caps and Skill-performance stacking formulas remain unchanged.

### Persistence / reset / serialization

37. raised ceiling survives save/load;
38. raised ceiling survives loop reset;
39. competence survives unchanged according to existing persistence;
40. loop-local demonstration state does not survive reset;
41. no lesson replay is required to reactivate the raised ceiling;
42. serialization round-trip preserves valid `C = 50` and fractional competence;
43. missing ceiling resolves to Slice-5 baseline `25`;
44. malformed ceiling resolves/repairs under Slice-5 rules before lesson mutation;
45. valid future ceiling above `50` is preserved;
46. competence above old/new ceiling is never clamped down;
47. missing teacher/discovery state does not erase an already-valid raised ceiling.

### Validation / content integrity

48. unknown Skill in `raiseSkillCeilingAtLeast` fails static validation;
49. unknown Skill in `skillCeilingBelow` fails static validation;
50. equivalent runtime/editable validation rejects both;
51. non-finite, `<= 0`, and `> 100` values are rejected;
52. malformed runtime effect fails closed without arbitrary progress mutation;
53. no category/id/animation inference creates instruction effects;
54. Slice-5 learning formula tests remain unchanged and green.

Required repository checks remain:

```text
npm run typecheck
npm run lint
npm run validate:content
npm test
npm run test:e2e
npm run build
```

Passing checks are necessary but Agent 50 must additionally verify the player experience: instruction opens future learning, does not award a competence chunk, does not demand ritual replay, and creates a meaningful time-route decision.

---

## 18. Gameplay acceptance statement

The Gameplay contract itself is settled:

- actual plateau `25` is the competence gate;
- one Story-authored source-known prerequisite is required;
- deterministic 5-minute current-loop demonstration;
- deterministic 30-minute lesson;
- no gold/resource cost;
- no Method unlock in Slice 6;
- first instructed target ceiling is `50` (provisional tuning seed);
- mutation is idempotent raise-to-at-least;
- competence changes by exactly zero on lesson completion;
- fresh qualifying practice is required afterward;
- the raised ceiling itself is sufficient permanent mechanical completion state;
- physical demonstration state resets normally;
- no replay is required after permanent instruction;
- challenge relevance and all Slice-5 learning/Mastery formulas remain unchanged.

Story and UX are now reconciled with no identified cross-discipline mismatch. The remaining integration dependency is the **actual Slice-5 implementation**, which still had not appeared on the remote implementation branch at the mandatory final refresh. Agent 00 must bind this contract to that accepted code before declaring the integrated Slice 6 implementation-ready.

**GAMEPLAY READY**
