# Slice 6 — Final reconciliation and implementation-readiness

Owner: **Agent 00 — Planner / Game Director**  
Mode: **final cross-discipline reconciliation / implementation readiness**  
Scope: **Slice 6 — first teacher-raised Skill ceiling vertical slice**  
Planning PR: **Forgejo PR #1 — `mcp/migrate-gh-pr-43-slice-6-readiness`**

## 1. Final integration status

Story, Gameplay and UX remain mutually compatible around one vertical slice:

> **need → source → instruction → renewed practice**

The Slice-5 dependency gate is now satisfied. Slice 5 is merged into current `main`, the exact implementation HEAD was independently accepted by Agent 50, and the accepted behavior has been rechecked against current code, tests, content, persistence and Learning presentation.

This reconciliation makes three material corrections to the earlier provisional Slice-6 contract:

1. a genuine plateau must be tested against the **resolved current Skill ceiling**, not inferred from `competence >= 25` alone;
2. the generic condition evaluator must gain access to current `ContentIndex` (or an equivalent generic evaluation context) so ceiling predicates can use the authoritative Slice-5 ceiling helper instead of duplicating baseline/repair semantics;
3. the Serah **lesson must grant zero Mastery**, because merged Slice 5 automatically accrues ordinary action Mastery unless an authored action/method explicitly opts its rep gains to zero.

A fourth presentation reconciliation binds the UX wording to the actual Slice-5 seams: **“Learning potential raised” is lesson-result/presentation feedback, not a new Skill-learning-state enum or a second progression truth.**

No Story, Gameplay or UX redesign is required. The target ceiling remains `50`, Serah Rook remains the single source, no Method is added, and Slice 5 itself is not changed by this planning PR.

---

## 2. Refreshed authoritative evidence

Final reconciliation snapshot:

- current `main`: `4603a7d6fa7392b755411fbb5034d8f58a9aa22f`;
- current `main` is the merge commit for Forgejo PR #2 — **Implement Slice 5 applied Skill learning**;
- exact merged Slice-5 implementation HEAD: `0acfde0eef200f1e2b2901c8a3c5e2c3fc8ee4db`;
- Agent-50 acceptance record on Forgejo PR #2: **ACCEPTED** for that exact HEAD;
- Forgejo Actions run **#60** (internal run id 241): **success** on exact HEAD `0acfde0e…`;
- post-merge `main` Forgejo Actions run **#61** (internal run id 244): **success** on `4603a7d6…`;
- Forgejo PR #1 pre-reconciliation HEAD: `a5fc534e63c5b993d3e7162cacd797f75181a453`;
- PR #1 was open and mergeable at refresh;
- PR #1 exact-head Forgejo Actions run **#55** was successful before this reconciliation commit.

The three specialist contracts remain ready:

- `10-story.md` — **STORY READY**;
- `20-gameplay.md` — **GAMEPLAY READY**;
- `30-ux.md` — **UX READY**.

Rechecked sources include current `AGENTS.md`, `plan.md`, `CI_CHECKS.md`, `CONTENT_AUTHORING.md`, accepted Slice-5 planning, merged Slice-5 code/tests, Bellhollow content, Serah canon, generic condition/effect plumbing, persistence/reset code, content validators, Learning/Memory UI and the Skill/Mastery progression path.

The old delivery-status sentence in `plan.md` that still describes Slice 5 as awaiting acceptance is a stale roadmap snapshot. Current Forgejo state and merged code are authoritative. Updating unrelated roadmap text is outside this focused planning PR.

---

## 3. Already-settled Slice-6 design decisions

These decisions survive reconciliation unchanged.

### Teacher/source and fiction

- **Serah Rook** is the one Slice-6 Swordsmanship source.
- Serah is already canonically associated with footwork, safe weapon handling, watch/road-guard combat and keeping people alive rather than creating duelists.
- Bellhollow already has ordinary watch drills and Serah already belongs to the village fiction.
- Serah is not a trainer shop, guild progression vendor or permanent-memory NPC.
- The source becomes meaningful only after the protagonist has genuinely experienced the current self-taught Swordsmanship plateau.
- The reveal fiction remains observing Serah correct an ordinary Bellhollow watch drill and realizing: **she can see mistakes I no longer know how to see**.
- The retained source knowledge is: **Serah Rook may be able to correct my Swordsmanship.**
- Serah forgets physical interactions after reset; the protagonist keeps legitimately learned knowledge.

### Demonstration and lesson

- demonstration: approximately **5 in-game minutes**, no gold/resource cost, deterministic;
- lesson: approximately **30 in-game minutes**, no gold/resource cost, deterministic;
- intended base commitment: **35 in-game minutes** total before ordinary action-time modifiers;
- demonstration is controlled proof of the protagonist's existing form, not a fetch/kill/reputation gate;
- lesson principle remains **recover before you reach again**: balance, measure, recovery and return to guard;
- lesson grants **zero Swordsmanship competence**;
- lesson grants **zero XP**;
- lesson grants **zero Mastery**;
- lesson grants **no Method**;
- no hidden overflow is released;
- fresh suitable practice is required before competence can increase again.

### Ceiling transition

Canonical ordinary transition:

~~~text
before: competence = 25, ceiling = 25
lesson
after:  competence = 25, ceiling = 50
~~~

Target `50` remains the Slice-6 value. The semantic mutation is **raise to at least**, never additive:

~~~text
newCeiling = max(resolvedCurrentCeiling, targetCeiling)
~~~

### No Method/curriculum expansion

Slice 6 unlocks no combat Method and introduces no general curriculum tree, teacher subsystem, training marketplace or future lesson tier. Broader Method integration remains Slice 7 work.

---

## 4. Facts confirmed from merged Slice 5

This section records current code truth that Agent 40 must extend rather than duplicate.

### 4.1 Canonical Skill APIs/state

Current authoritative helpers in `src/engine/skills.ts` are:

- known state: `isSkillKnown(state, skillId)` and `setSkillKnown(state, skillId)`;
- competence: `getSkillCompetence(state, skillId)` and `setSkillCompetence(state, skillId, value)`;
- current ceiling: `getSkillCeiling(state, content, skillId)` and `setSkillCeiling(state, content, skillId, value)`;
- Learning projection: `getSkillLearningSnapshot(state, content, skillId)`.

Persistent keys are owned behind those helpers:

- `skill:<id>:known`;
- `skill:<id>:competence`;
- `skill:<id>:ceiling`.

Do not author duplicate story flags for Skill-known, competence or ceiling.

### 4.2 Baseline and persisted ceiling semantics

Swordsmanship currently has:

~~~text
selfTaughtCeiling = 25
baseRatePerEffectiveHour = 3.5
plateauSnap = 0.05
competenceMax = 100
~~~

`getSkillCeiling(...)` is authoritative:

- a valid stored ceiling between the authored baseline and `competenceMax` survives;
- missing, non-finite, below-baseline or above-max stored ceiling resolves to the authored baseline;
- the authored baseline comes from `balance.skillLearning.skills[skillId].selfTaughtCeiling`;
- competence is not clamped down merely because it is at/above the resolved ceiling.

`repairSkillProgress(...)` removes malformed Skill-owned values according to the current save rules, while `getSkillCeiling(...)` remains the final baseline-resolution rule. Slice 6 must use the resolved helper rather than reading the numeric ledger directly.

### 4.3 Malformed/legacy competence above ceiling

If competence is already above the resolved ceiling, merged Slice 5 preserves competence. `applySkillPractice(...)` returns zero broad-Skill gain with the plateau reason while `S >= C`. It never clamps competence downward.

Therefore Slice 6 must also preserve:

- `S=40, C=25` as a valid edge state;
- `S=55, C=25` as a valid edge state;
- future/imported valid ceilings above the Slice-6 target.

### 4.4 No existing safe raise-at-least operation

Merged Slice 5 provides validated **absolute** `setSkillCeiling(...)`, but no generic monotonic `raiseSkillCeilingAtLeast` helper/effect.

Slice 6 therefore requires one generic content effect. Its implementation should compose the existing authoritative getter/setter; no Serah-specific engine mutation is allowed.

### 4.5 Current content conditions

Current content exposes `skillAtLeast`, backed by `getSkillCompetence(...)`.

It does **not** expose:

- Skill-known as a condition;
- current-ceiling comparison;
- “competence is at current ceiling” as a condition.

The current generic condition evaluator receives `GameState` but not `ContentIndex`. This matters because authoritative current-ceiling resolution requires content.

### 4.6 Current effects

The generic event/effect engine has no Skill-ceiling mutation effect yet. It already owns `state` and `content`, so the new effect fits the existing generic event/effect seam without a teacher service.

### 4.7 Current Learning and result presentation

Merged Slice 5 uses the existing Memory destination:

- before Skill recognition: **Mastery**;
- after recognition: **Learning**;
- Skills and Mastery/Familiarity remain separate sections;
- competence is displayed as competence;
- engine-owned Skill states are:
  - **Learning through practice**;
  - **Learning more slowly**;
  - **Near the limit of self-teaching**;
  - **Self-taught limit reached**.

The plateau supporting copy already says that new instruction or insight is required without naming a teacher.

`LoopboundGame.recordSkillEpisode(...)` already provides the correct presentation/event seam for truthful Skill-result feedback and separately distinguishes:

- real positive learning;
- self-taught plateau;
- challenge irrelevance.

Slice 6 must extend that presentation path rather than build another progression screen.

### 4.8 Current Mastery behavior on authored actions

Merged code accrues exact/broad Mastery continuously for ordinary actions unless authored gains are zero. `ActionMethod.mastery.taskRepGain` and `groupRepGain` already accept zero.

Therefore the Slice-6 lesson must explicitly author zero exact and zero broad Mastery gain (or the current canonical equivalent) so the lesson itself does not create Mastery. This is an authoring requirement, not a new Mastery subsystem.

The demonstration may retain ordinary exact-action familiarity under existing rules; it must not receive a special broad Swordsmanship/Combat shortcut. The lesson is stricter: **zero Mastery gain is acceptance-critical**.

---

## 5. Reconciliation changes required by merged Slice 5

### 5.1 Genuine plateau requires a current-ceiling predicate

The previous provisional gate:

~~~text
skillAtLeast(swordsmanship, 25)
AND skillCeilingBelow(swordsmanship, 50)
~~~

is insufficient.

Counterexample:

~~~text
competence = 25
resolved current ceiling = 30
~~~

That save is **not at its current plateau**, yet the old gate would reveal Serah as the answer.

Add the smallest generic predicate:

`skillAtCurrentCeiling(skillId)`

Semantic truth:

~~~text
known Skill/tuning must resolve
competence = getSkillCompetence(...)
ceiling = getSkillCeiling(...)
true iff competence >= ceiling
~~~

It must not use raw stored ceiling state and must fail closed for unknown/malformed Skill references.

The standard Slice-6 reveal/demo gate therefore requires:

- Swordsmanship known;
- `skillAtLeast(swordsmanship, 25)`;
- `skillAtCurrentCeiling(swordsmanship)`;
- `skillCeilingBelow(swordsmanship, 50)`.

Keeping `skillAtLeast(...,25)` makes the Slice-6 tuning boundary explicit even though the current authored baseline is also `25`.

### 5.2 Content-aware generic condition evaluation

Because `getSkillCeiling(...)` needs `ContentIndex`, the generic condition evaluator must receive current content (or an equivalent generic condition context).

Agent 40 must make the smallest coherent generic change:

- thread `ContentIndex`/condition context through `conditionMet` / `allConditionsMet` and their normal call sites;
- preserve all existing condition semantics unchanged;
- add `skillKnown`, `skillCeilingBelow` and `skillAtCurrentCeiling` in that generic evaluator;
- do **not** create Serah-specific branches in action visibility, Story events or UI.

This is a cross-lane architecture seam. Regression tests must prove pre-existing conditions still behave identically.

### 5.3 Generic ceiling effect

Add one generic content effect:

`raiseSkillCeilingAtLeast(skillId, value)`

Required semantics:

~~~text
current = getSkillCeiling(state, content, skillId)
next = max(current, value)
setSkillCeiling(state, content, skillId, next)
~~~

The effect must:

- reject/fail closed for unknown Skill;
- reject non-finite target;
- reject target `<= 0`;
- reject target above `competenceMax`;
- never reduce a valid higher ceiling;
- never add a delta;
- never alter competence;
- never alter Skill-known state;
- never award XP;
- never award Mastery;
- never release historical overflow;
- be idempotent.

A separate helper function with the same semantic name is optional if useful for reuse/tests; the **content effect** is required. Do not add an alias merely to wrap an already-equivalent operation—merged Slice 5 currently has no equivalent raise-at-least operation.

### 5.4 Lesson must suppress automatic Mastery accrual

The lesson action/method must explicitly resolve to:

~~~text
exact task Mastery gain = 0
broad group Mastery gain = 0
Skill practice relationship = absent
~~~

Use the existing Mastery authoring overrides rather than special-casing Serah in `LoopboundGame`.

The 1800-second lesson value and 300-second demonstration value are authored **base** in-loop costs. Existing resulting-time rules remain authoritative unless implementation discovers a real contradiction; do not rewrite Slice-5 timing to enforce these numbers.

### 5.5 Learning presentation binds to existing Slice-5 states

Do not add `Learning potential raised` as a fifth engine `SkillLearningState`.

For the ordinary `25/25 -> 25/50` case, the authoritative snapshot after the lesson naturally becomes **Learning through practice** because competence is below the raised ceiling.

The lesson itself must produce the explicit completion result:

> **Learning potential raised**

with normal-case support:

> **Your current Swordsmanship is unchanged. Further suitable practice can teach you again.**

That is presentation of the effect that just happened, not a new progression state.

For malformed/future edge states where competence remains at or above the new ceiling (for example `S=55, C=25 -> C=50`), do not show the false sentence that suitable practice can already teach again. The ceiling mutation still occurs safely, but the UI/result must remain truthful that competence is unchanged and still at/above current learning potential.

### 5.6 First renewed-practice acknowledgement is presentation-only

The compact acknowledgement remains:

> **Practice is teaching you again.**

It may fire only after an actual resolved positive Swordsmanship practice gain.

Merged Slice 5 exposes that truth directly through the Skill-practice result (`gain > 0`). Reuse that result seam.

If “show only once” requires state, Agent 40 may add the smallest **presentation-only acknowledgement state** needed to survive save/reset. It must never:

- gate Serah discovery;
- gate demonstration/lesson;
- alter ceiling or competence;
- alter practice relevance;
- stand in for lesson completion;
- become a curriculum/progression flag.

The exact presentation-storage mechanism belongs to implementation; the behavior does not.

### 5.7 Renewed-practice number reverified

The merged Slice-5 formula is:

~~~text
candidate = C - (C - S) * exp(-(R * Q * I * H) / C)
~~~

With live merged tuning:

~~~text
S = 25
C = 50
R = 3.5
Q = 1
I = 1
H = 1 hour
~~~

the result is:

~~~text
S_new = 26.690154502351294
gain  = +1.6901545023512945
~~~

The previous rounded planning estimate `26.690 / +1.690` was correct and is now confirmed against merged code/configuration rather than inherited provisionally.

---

## 6. Final content chain

### 6.1 Canonical identifiers

Keep the existing proposed IDs; no current naming/ownership conflict was found in the reviewed Bellhollow/current content seams:

- retained source-known flag: `serah_swordsmanship_source_known`;
- reveal event: `evt_serah_swordsmanship_source_revealed`;
- reveal dialogue: `dlg_serah_swordsmanship_source_revealed`;
- demonstration action: `act_demonstrate_swordsmanship_to_serah`;
- demonstration method: `m_demonstrate_self_taught_form`;
- loop-local demonstration flag: `serah_swordsmanship_demo_complete`;
- lesson action: `act_learn_measure_and_recovery_from_serah`;
- lesson method: `m_serah_measure_and_recovery_lesson`;
- lesson completion event: `evt_serah_swordsmanship_lesson_complete`.

### 6.2 Source reveal

Before reveal, Serah may exist as an ordinary Bellhollow person, but no interface may identify her as the Swordsmanship progression source.

The reveal uses existing content/event grammar in Bellhollow and requires:

- `skillKnown(swordsmanship)`;
- `skillAtLeast(swordsmanship, 25)`;
- `skillAtCurrentCeiling(swordsmanship)`;
- `skillCeilingBelow(swordsmanship, 50)`;
- persistent source-known flag still false.

The event:

- shows the Story-owned watch-drill observation/dialogue;
- sets `serah_swordsmanship_source_known = true` as retained narrative knowledge;
- grants no competence, ceiling, Mastery, Method or hidden sentry knowledge.

No new event-trigger type is required merely for Slice 6; use the smallest existing Bellhollow/location/action trigger that truthfully presents the observation.

### 6.3 Demonstration

`act_demonstrate_swordsmanship_to_serah / m_demonstrate_self_taught_form` is available only when:

- source-known flag is true;
- Swordsmanship is known;
- `skillAtLeast(swordsmanship, 25)`;
- `skillAtCurrentCeiling(swordsmanship)`;
- `skillCeilingBelow(swordsmanship, 50)`;
- `serah_swordsmanship_demo_complete` is false this loop.

Execution:

- authored base duration: `300` in-loop seconds;
- no resource/gold cost;
- deterministic;
- no Skill-practice relationship;
- zero Swordsmanship competence gain;
- zero ceiling change;
- completion sets only the approved loop-local demonstration fact plus normal independent action-presentation/Mastery behavior;
- no new Method, sentry information, route knowledge or reputation gate.

The demonstration flag resets with `loop.worldState`.

### 6.4 Lesson

`act_learn_measure_and_recovery_from_serah / m_serah_measure_and_recovery_lesson` requires:

- `serah_swordsmanship_demo_complete == true` in the current loop;
- `skillCeilingBelow(swordsmanship, 50)`.

Pre-commit presentation shows:

- Serah Rook;
- measure/recovery lesson framing;
- approximately 30 minutes / current resulting time;
- zero gold/resource cost;
- prerequisites in plain language;
- exact consequence:

> **Raises Swordsmanship learning potential. Your current competence will not increase from the lesson alone.**

Execution:

- authored base duration: `1800` in-loop seconds;
- zero resource/gold cost;
- no Skill-practice relationship;
- zero exact Mastery gain;
- zero broad Mastery gain;
- no XP;
- no Method;
- completion applies `raiseSkillCeilingAtLeast(swordsmanship, 50)`;
- competence remains bit-for-bit unchanged;
- no historical overflow is applied.

The lesson-completion event may also own the approved dialogue/activity feedback, but the mechanical progression truth is the raised ceiling, not an extra “lesson purchased” flag.

---

## 7. Persistence and reset contract

### Permanent truths

After successful instruction:

- Swordsmanship competence persists under existing Slice-5 semantics;
- Swordsmanship current ceiling persists;
- Swordsmanship known state persists;
- source-known narrative fact persists.

### Loop-local truths

These reset normally:

- demonstration completion;
- Serah's physical memory of the current loop;
- watch-drill physical state;
- active task/result state.

### Mechanical completion

A resolved current Swordsmanship ceiling `>= 50` is sufficient mechanical proof that the first Serah lesson's ceiling effect is already learned.

Do **not** create a second permanent lesson-completed progression flag.

After `C >= 50`:

- the progression lesson is not offered as a useful purchase;
- the same effect is a no-op if invoked defensively;
- demonstration is no longer required for this progression chain;
- no replay is required after reset.

Missing source-known narrative state on an imported/future save must not erase or reduce an already-valid raised ceiling.

---

## 8. Required edge-case behavior

| State / action | Required outcome |
| --- | --- |
| `S25 / C25` lesson | `S25 / C50` |
| repeat same lesson/effect | idempotent; remains at least `C50`, no competence/Mastery gain |
| reset after lesson | raised ceiling/source knowledge persist; demo state resets; no lesson replay required |
| reset before lesson | source knowledge persists; demo resets and must be redone in the lesson loop |
| already `C50` | progression lesson not needed/offered; effect is no-op |
| valid `C > 50` | preserve higher ceiling exactly |
| `S < 25 / C25` | no legitimate source reveal/demo progression |
| `S25 / C30` | **not** a genuine current plateau; no reveal until `S >= C` |
| `S40 / C25` | at-current-ceiling edge is valid; lesson effect yields `S40 / C50` |
| `S55 / C25` | effect yields `S55 / C50`; competence is never clamped; fresh practice still gives zero while `S >= C` |
| malformed/missing ceiling | resolve through `getSkillCeiling(...)` baseline semantics before at-least mutation |
| malformed competence | authoritative competence helper fails closed; cannot accidentally satisfy normal discovery gates |
| unknown Skill ID | predicate/effect fails closed; no arbitrary persistent key mutation |
| invalid target ceiling | non-finite, `<=0` or `> competenceMax` rejected; no mutation |
| lesson attempts to lower ceiling | impossible through at-least semantics |
| lesson completion | competence unchanged; Mastery unchanged; no XP; no overflow |
| fresh adaptive drill after normal lesson | positive Skill gain under unchanged Slice-5 formula |
| challenge-irrelevant sentry after lesson | remains zero broad-Skill gain for challenge reason; lesson is not blamed |
| unrelated Methods/actions | unchanged; no name/category inference |
| source undiscovered | no Serah-as-teacher, curriculum or next-ceiling leak |

The `S55/C25` case is deliberately safe rather than magically repaired: target `50` does not become `56` just to create headroom. That would silently invent a new progression rule.

---

## 9. Agent-40 implementation requirements

Agent 40 owns the smallest coherent cross-lane implementation after this planning contract is accepted.

### Engine/model

- extend generic conditions with `skillKnown`, `skillCeilingBelow` and `skillAtCurrentCeiling`;
- make generic condition evaluation content-aware without changing existing condition truth;
- add generic `raiseSkillCeilingAtLeast` effect semantics using authoritative Slice-5 ceiling helpers;
- preserve competence/known/Mastery/no-overflow semantics;
- keep story/content rules out of React;
- keep Serah-specific rules in content, not engine branches.

### Content

- author only the Serah reveal, demonstration and lesson chain required here;
- use the canonical IDs above;
- use persistent `setFlag` for source knowledge and loop-local `setLoopFlag` for demonstration;
- author the lesson with zero Mastery rep gains and no Skill-practice relationship;
- do not broaden Bellhollow.

### UI/presentation

- extend existing World/activity/Learning presentation rather than create a teacher screen;
- preserve current Slice-5 Skill-state vocabulary;
- show approved pre-commit and completion copy;
- show **Practice is teaching you again.** only on a real positive post-lesson practice result;
- keep plateau and challenge-irrelevance explanations separate;
- avoid premature Serah/curriculum/target-ceiling disclosure.

### Persistence

- no save-format field is required for lesson completion beyond current Skill ceiling;
- source-known remains separate narrative retained knowledge;
- any one-time renewed-practice acknowledgement marker is presentation-only and cannot participate in progression decisions;
- existing saves and repair semantics remain valid.

### Documentation

Implementation of the new generic condition/effect primitives must synchronize at least:

- `CONTENT_AUTHORING.md`;
- relevant Skill/gameplay documentation;
- current development-status documentation where repository convention requires it.

Do not hard-code Serah into authoring documentation for generic engine primitives.

---

## 10. Agent-50 validation contract

Agent 50 must independently review the exact implementation HEAD. Green CI is necessary but not sufficient.

### Discovery / secrecy

1. source remains undisclosed before legitimate discovery;
2. Swordsmanship must be known;
3. competence below `25` cannot reveal the source;
4. `S25/C30` proves that “competence 25” is not sufficient without current-ceiling plateau;
5. genuine current plateau gates source discovery correctly;
6. source reveal becomes retained knowledge;
7. source reveal survives reset;
8. no premature teacher/curriculum/target-ceiling leakage appears in Learning, Journal, map hints or locked actions.

### Demonstration

9. demonstration requires source-known + known Skill + actual current plateau + ceiling below target;
10. demonstration uses `300` authored base seconds and zero resource cost;
11. demonstration grants zero Swordsmanship competence;
12. demonstration does not change the ceiling;
13. demonstration is not a Skill-practice source;
14. demo state is loop-local;
15. reset before lesson clears demo state;
16. unrelated Methods remain unaffected.

### Lesson / ceiling

17. lesson requires current-loop demo where intended;
18. lesson uses `1800` authored base seconds and zero resource cost;
19. normal `S25/C25` becomes exactly `S25/C50`;
20. lesson competence delta is exactly zero;
21. lesson exact Mastery delta is exactly zero;
22. lesson broad Mastery delta is exactly zero;
23. lesson grants no Aptitude/XP/Method;
24. repeated effect is idempotent;
25. valid higher ceiling is preserved;
26. `S40/C25 -> S40/C50`;
27. `S55/C25 -> S55/C50` without clamping competence;
28. invalid/unknown targets fail closed;
29. lesson can never lower a ceiling.

### No overflow / renewed practice

30. plateau practice before instruction stays zero permanently;
31. lesson completion alone releases no competence;
32. fresh adaptive drill after normal lesson produces positive gain;
33. the one-hour `S25/C50/Q1/I1` fixture resolves to approximately `26.6901545`;
34. first renewed-practice acknowledgement occurs only after actual positive gain;
35. no acknowledgement fires on lesson completion alone;
36. challenge-irrelevant practice after lesson remains identified as challenge-irrelevant;
37. reaching the new ceiling again returns literal zero broad-Skill gain.

### Persistence / malformed state

38. raised ceiling survives save/load;
39. raised ceiling survives reset;
40. source-known fact survives reset;
41. demo flag does not survive reset;
42. no lesson replay is required after reset;
43. missing/below-baseline/malformed ceiling follows merged Slice-5 resolution semantics;
44. malformed competence cannot fabricate source eligibility;
45. missing source-known narrative fact cannot erase a valid raised ceiling;
46. valid imported ceiling above `50` is preserved.

### Validation / generic architecture

47. repository/static validation understands all three new Skill predicates and the new effect;
48. editable/runtime validation mirrors those rules;
49. unknown Skill references are rejected;
50. non-finite/`<=0`/above-max thresholds are rejected where applicable;
51. malformed runtime predicates/effects fail closed;
52. existing condition types retain their previous behavior after threading content context;
53. no Serah-specific engine condition/effect exists;
54. content references/dialogues/actions/flags resolve and IDs remain unique.

### Learning UI / accessibility

55. normal lesson completion shows **Learning potential raised** and unchanged-competence meaning;
56. standard post-lesson Learning state remains derived from authoritative competence + ceiling;
57. the `S55/C50` edge does not falsely claim that practice can already teach again;
58. plateau, challenge irrelevance and ordinary zero/no-practice outcomes remain distinct;
59. Learning/lesson flow works around 400 CSS px at 1.3× text scale without horizontal overflow;
60. keyboard/touch behavior remains usable;
61. meaning does not depend on color or hover alone;
62. no parallel progression screen appears.

### Slice-5 regressions

63. accepted Slice-5 learning formula tests stay green;
64. recognition behavior stays unchanged;
65. exact/broad Mastery and Skill remain independent;
66. Skill performance stacking/caps remain unchanged;
67. sentry challenge relevance stays unchanged;
68. unrelated actions/Methods receive no inferred Skill or instruction behavior.

---

## 11. Current CI contract for implementation acceptance

`CI_CHECKS.md` now makes Forgejo Actions the sole CI authority.

For the exact implementation PR HEAD, required core evidence is:

- **Core / static and content**
  - `npm run validate:content`
  - `npm run typecheck`
  - `npm run lint`
  - `npm run format:check`
  - `npm run build:web`
- **Core / tests**
  - `npm run test:content`
  - `npm test`
- **Browser / Playwright smoke**
  - `npm run test:e2e`
- **Security / production npm audit**
  - `npm audit --omit=dev --audit-level=high`

If implementation touches `src-tauri/**` or the platform workflow, the conditional **Desktop / Tauri cargo check** must also pass. Slice 6 should not need platform work.

Historical GitHub statuses are not acceptance evidence.

---

## 12. Explicit out of scope

Do not add or pull forward:

- a second teacher;
- a second mundane Skill;
- a teacher-selection UI;
- trainer/store semantics;
- a generic curriculum tree or lesson tier system;
- any new combat Method;
- broader Slice-7 Method integration;
- Health/Hydration/Satiety/Survival work;
- wider Bellhollow expansion;
- new sentry phases/knowledge;
- tower/Vane/catastrophe work;
- a generic XP purchase path;
- changes to Slice-5 learning formula, recognition, challenge relevance, Mastery caps or performance stacking;
- retroactive conversion of historical Mastery into Skill competence;
- a new persistent “lesson purchased” progression flag.

---

## 13. Final reconciliation matrix

| Question | Final integrated decision |
| --- | --- |
| Teacher/source | **Serah Rook** |
| Legitimate reveal | recognized Swordsmanship at the **resolved current ceiling**, with Slice-6 minimum competence 25 and ceiling below 50 |
| Persistent source knowledge | `serah_swordsmanship_source_known` |
| New read predicates | `skillKnown`, `skillCeilingBelow`, `skillAtCurrentCeiling` |
| Condition architecture | generic evaluator becomes content-aware; no teacher special case |
| Demonstration | 5-minute base, no resources, loop-local completion, zero Skill gain |
| Lesson | 30-minute base, no resources, measure/recovery correction |
| Lesson Mastery | **zero exact and zero broad Mastery gain** |
| Ceiling mutation | generic idempotent raise-to-at-least `50` |
| Immediate competence | exactly unchanged |
| Old overflow | none |
| Mechanical completion truth | resolved Skill ceiling `>=50` |
| Reset | ceiling/source knowledge persist; demo/Serah physical state reset |
| Method/curriculum | none in Slice 6 |
| Completion feedback | **Learning potential raised**; presentation, not a new Skill state |
| Renewed-practice acknowledgement | only after real positive Skill gain; presentation-only |
| Confirmed 1h drill result | `25 -> 26.6901545` at `C50/Q1/I1` |
| Challenge relevance | unchanged from Slice 5 |
| Slice-5 formulas/caps | unchanged |

---

## 14. Final readiness gate

Satisfied:

- Slice 5 is merged;
- Agent 50 independently accepted exact implementation HEAD `0acfde0eef200f1e2b2901c8a3c5e2c3fc8ee4db`;
- current `main` contains that accepted implementation via merge commit `4603a7d6fa7392b755411fbb5034d8f58a9aa22f`;
- exact-head Slice-5 Forgejo Actions run #60 passed;
- post-merge `main` run #61 passed;
- Story, Gameplay and UX specialist contracts remain compatible;
- current Skill persistence, helpers, practice math, recognition, condition/effect seams, Mastery behavior, validation paths and Learning presentation have been verified;
- the only architecture gaps are now explicitly specified as generic Slice-6 implementation work;
- no unresolved design contradiction remains;
- Agent 40 does not need to invent Story, Gameplay, UX, persistence or progression rules.

Implementation ownership is **Agent 40**, with the normal cross-lane engine/content/UI discipline required by `AGENTS.md`. Agent 50 remains the independent implementation acceptance owner.

This planning contract is implementation-ready. PR #1 remains unmerged for human review; implementation should begin from the authoritative mainline after this planning contract is accepted/merged, not by modifying Slice 5 or by treating this planning branch as product code.

**SLICE 6 IMPLEMENTATION READY**
