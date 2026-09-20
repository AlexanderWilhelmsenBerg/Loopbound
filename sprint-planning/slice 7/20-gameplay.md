# Slice 7 — Gameplay Mechanics & Balance handoff

**Agent:** 20 — Gameplay Mechanics & Balance  
**Scope:** Slice 7 — Method integration planning  
**Planning PR:** Forgejo PR #4 — Plan Slice 7 Method integration  
**Branch:** mcp/slice-7-readiness

## 1. Exact reviewed repository state

This final Gameplay reconciliation was written from current Forgejo state rather than remembered project state.

Final refresh before this reconciliation commit:

- current main: **31608053f88a71c405b9786932904d7c90c8f445**
- PR #4 HEAD reviewed before this reconciliation commit: **db83de91b583ac32d5bd8754ec01ae0790e13e6a**
- PR #4 exact-head Forgejo Actions run #106: **success**
- Slice-6 implementation PR #5 HEAD: **5549f1186b9ea801fd10862c692608d417c1749f**
- PR #5 exact-head Forgejo Actions run #105: **success**
- PR #5 remains open and mergeable; no independent Forgejo PR review/acceptance is recorded yet
- Slice 5 remains merged and independently accepted
- Slice-6 planning remains merged through Forgejo PR #1

The final Slice-6 implementation contains the generic content-aware Skill conditions, monotonic ceiling effect/helper, Serah reveal/demonstration/lesson content, validation and acceptance tests, documentation, and deterministic browser acceptance. It still does not modify the west-sentry Methods, the western-watch discovery, or grant `skill_shadowstep_known`. The existing Serah Swordsmanship lesson remains a distinct 1,800-second lesson that raises learning potential without granting competence, Mastery or a Method.

Cross-discipline Slice-7 handoffs reviewed from current PR #4:

- `10-story.md` — **STORY READY**, now with the production capability source resolved as Serah Rook's separate quiet-footwork lesson
- `30-ux.md` — **UX READY**

Story and UX remain aligned with the discovery/usability boundary below. Story's new source decision removes the only prior Gameplay blocker.

Reviewed gameplay/runtime sources include current `AGENTS.md`, `plan.md`, `CONTENT_AUTHORING.md`, `CI_CHECKS.md`, Slice-7 `README.md` and `00-input.md`, current `ActionMethod`/Condition/Grant definitions, persistent `setFlag` behavior, reset semantics, Hollow exploration and sentry content, current Bellhollow/Serah implementation, framework Mastery metadata, Skill-learning code, validation and relevant tests.

Slice-6 independent Agent-50 acceptance and Agent-00 Slice-7 synthesis remain project-level integration gates. They are not unresolved Gameplay design blockers.

## 2. Gameplay decision

The Slice-7 sentry vertical slice is the existing:

- action: **act_fight_bandit_sentry — Deal with the bandit sentry**
- Method: **method_slip_past — Slip past him**

Do not invent another sentry Method.

This Method is the strongest architecture proof because current content already separates three truths that Slice 7 needs to make explicit:

1. the protagonist can observe a sentry-specific opening;
2. the protagonist can know that the opening exists while lacking the movement capability to execute it;
3. the Method already executes through the normal ActionMethod path with its own time, requirements, grants and broad Mastery family.

It also proves that Method is not a Swordsmanship branch. method_slip_past has no Swordsmanship skillRelationship and explicitly uses the stealth Mastery family.

The required state sequence is:

**undiscovered → discovered but unusable → available → existing sentry familiarity / broad stealth familiarity**

The fourth state is derived from existing Mastery. Slice 7 does **not** add Method XP, Method levels, a Method skill tree, or a Method-specific persistence ledger.

---

## 3. Current sentry alternatives and why Slip past him is the proof

The current sentry action already has three materially different authored Methods.

| Method | Current base action time | Current prerequisites / cost | Progression relationship | Result profile |
| --- | ---: | --- | --- | --- |
| method_sword | 13,500 sec / 3h45m | current-loop sword; no mana cost | explicit Swordsmanship performance + practice; sentry exact familiarity; broad Combat familiarity | violent route; initially dangerous/long; broad-Skill learning source until challenge relevance becomes trivial |
| method_evocation | 600 sec / 10m before Aptitude time compression | Evocation level 1; 6 mana | no Swordsmanship relationship; sentry exact familiarity; broad Combat familiarity; Evocation Aptitude compresses time | fast magical route with persistent magic investment plus loop-local mana demand |
| method_slip_past | 660 sec / 11m | sentry-specific observation plus movement capability; no resource cost | no Swordsmanship relationship; sentry exact familiarity; explicit broad Stealth familiarity | non-combat, resource-free bypass after substantial knowledge/capability investment |

The action-level framework Mastery group is Combat. method_slip_past explicitly overrides only the broad group to stealth. None of the sentry Methods currently declares a distinct method.mastery.taskId, so their exact-task fallback is the parent action id.

That means all three currently resolve to the same exact sentry ledger:

**rep_task_act_fight_bandit_sentry**

This is acceptable and should remain unchanged in Slice 7. It represents familiarity with this exact sentry/problem: his beat, timing, position and repeated obstacle. It is not a statement that the protagonist has practiced every Method equally.

The separate broad families still distinguish execution experience:

- sword → Combat
- evocation → Combat
- slip-past → Stealth

There is therefore already enough architecture to demonstrate Method choice without adding another Mastery layer.

---

## 4. Canonical Method-state semantics

### 4.1 Undiscovered

A Method may exist in authored content while not existing in the protagonist's mental model.

For method_slip_past, undiscovered means the protagonist has **not** learned the exact western-watch observation recorded by:

**poi_hollow_west_watch**

Consequences:

- the Method is not selectable;
- the Method is not shown locked;
- the Method label is not exposed;
- lockedHint is not exposed;
- no Method slot, silhouette, “?”, denominator or count is implied;
- the hidden Method contributes nothing to any generic “other approaches” placeholder;
- direct engine selection by method id must fail closed even if another prerequisite happens to be true.

Authored existence is not protagonist Knowledge.

### 4.2 Discovered but unusable

For the selected vertical slice this state is:

- poi_hollow_west_watch is known;
- the required movement capability is not yet known.

The protagonist truth is:

> I know where and when there is an opening, but I do not know how to move through it reliably.

The Method may now be named **Slip past him**.

The existing lockedHint is valid in this state:

**a way of moving you have not been taught**

That wording is deliberately less specific than the internal flag. It must not expose the internal name skill_shadowstep_known, the name “Shadowstep”, an undiscovered trainer/source, or a hidden acquisition route.

### 4.3 Available

Available means both of these are true:

1. the sentry-specific Method has been legitimately discovered; and
2. all current authored execution requirements are satisfied.

For the Slice-7 Method the canonical availability truth is therefore:

- discovery: poi_hollow_west_watch known;
- capability: skill_shadowstep_known true.

Once both are true, method_slip_past can be selected and executed through the existing action engine.

A capability-first route remains valid: if skill_shadowstep_known becomes true before the west-watch observation, the Method stays hidden until poi_hollow_west_watch is learned, then becomes available immediately.

### 4.4 Familiar / mastered

Slice 7 does **not** introduce a fourth persistent Method-state field.

“Familiar” is projected from existing Mastery where relevant:

- exact familiarity = the existing exact sentry ledger;
- broad execution familiarity for slip-past = existing Stealth group Mastery.

The selected Method does not need its own task ledger.

Current exact familiarity is action/problem-level by default, not Method-specific. Switching sword → slip-past → evocation therefore does **not** reset exact sentry familiarity.

That sharing is truthful for this obstacle and is preferable to inventing a duplicate “Method mastery” track.

If a future Method genuinely represents an exact execution problem that should not share the parent action ledger, the current ActionMethod.mastery.taskId field already provides the generic escape hatch. Slice 7 does not need to use it for method_slip_past.

Player-facing language must therefore remain “sentry familiarity” / “exact familiarity”, never “Slip past him mastered” merely because the shared exact sentry ledger is capped.

---

## 5. Discovery primitive decision

### Decision: no new persisted Method-discovery state

Existing Knowledge already contains the required durable truth.

The canonical discovery fact is the existing persistent Journal topic:

**poi_hollow_west_watch**

It is granted by the existing 90% Hollow exploration milestone. Story and UX both independently confirm that this exact observation is the right sentry-specific conception boundary.

The broader topic_bandit_movements is not sufficient by itself because it can be granted through broader patrol-intelligence content and does not necessarily prove that the protagonist has personally inferred this exact timed bypass.

No new state such as any of the following is approved:

- method_slip_past_discovered flag;
- method:method_slip_past:known progress key;
- Method XP;
- discoveredMethods array;
- Method level/rank;
- global Method ledger.

### Required smallest generic authoring seam

Current ActionMethod has requirements plus lockedHint, but no way to say:

> this authored Method should not exist in the player's interface until a separate knowledge condition is true.

lockedHint currently opts a locked Method into presentation and therefore leaks method_slip_past before legitimate discovery.

Slice 7 needs one narrow generic ActionMethod discovery predicate:

**discoveredIf?: Condition[]**

Semantics:

- when omitted, preserve existing legacy Method behavior;
- when present and false, the Method is undiscovered: hidden, unselectable and excluded from Method counts/placeholders/fallback lock presentation;
- when present and true, normal Method requirements determine available versus unavailable;
- selection/execution must enforce discoveredIf as well as requirements; presentation filtering alone is insufficient;
- discoveredIf is authoring logic only and stores no new state.

For method_slip_past author:

**discoveredIf**
- journalTopic poi_hollow_west_watch

**requirements**
- persistent flag skill_shadowstep_known == true

The current topic_bandit_movements requirement is redundant once the exact west-watch Knowledge is the discovery gate, because that milestone already grants both facts. For this vertical slice, remove it from Method availability rather than making a broader topic a second accidental discovery path.

This gives a clean contract:

- no west-watch topic → hidden;
- west-watch topic + no movement capability → visible, unavailable;
- west-watch topic + movement capability → available.

### Persistence and old-save behavior

Because discovery is evaluated from existing Journal Knowledge:

- no save-shape addition is needed;
- no migration is needed;
- existing Journal repair/default behavior remains authoritative;
- an old save with no poi_hollow_west_watch fails closed: Method hidden;
- an old save with poi_hollow_west_watch but no skill_shadowstep_known becomes legitimately known-but-unusable;
- a malformed save with the capability flag but no discovery topic still keeps the Method hidden;
- reset preserves the Journal topic under current persistence semantics.

This is substantially safer than introducing a duplicate Method-known ledger that could drift from the actual Story Knowledge.

---

## 6. Availability and prerequisite disclosure rules

Method usability remains authored conditions. Never infer availability from:

- Method label;
- Method id;
- action category;
- animation category;
- primaryStat;
- Skill name;
- “sword-looking” or “stealth-looking” presentation;
- Mastery group.

The generic runtime decision is:

**discovered(method) AND requirementsMet(method)**

For known-but-unavailable Methods, UI copy must be authored safe knowledge, not a serialized dependency graph.

For method_slip_past the existing lockedHint is the canonical lock reason while the movement capability is absent.

Do not auto-render:

- skill_shadowstep_known;
- raw flag/condition ids;
- “Requires Shadowstep” before that name has been fictionally learned;
- teacher/source names the protagonist does not know;
- numeric hidden gates;
- undiscovered prerequisites.

If multiple requirements exist, the Method can remain unavailable while only the currently truthful understood deficiency is shown.

A lock reason is a statement about what the protagonist understands, not a debugging dump.

---

## 7. Skill interaction

Method chooses the solution profile. Skill modifies a Method only where that Method's explicit authored `skillRelationship` says it should.

Current sentry truth:

- `method_sword` has explicit Swordsmanship performance and practice relationships;
- `method_evocation` has no Swordsmanship `skillRelationship`;
- `method_slip_past` has no Swordsmanship `skillRelationship`.

Therefore `method_slip_past` must:

- receive **no Swordsmanship speed multiplier**;
- grant **no Swordsmanship practice**;
- not become available because Swordsmanship rises;
- not become unavailable because Swordsmanship falls or plateaus;
- not inherit Swordsmanship merely because the parent action is currently classified Combat;
- not become a generic multiplier from a “Method progression” layer.

The existing `skill_shadowstep_known` name is a persistent capability flag, not a formal `SkillDef`. Slice 7 must not silently convert it into a new formal Skill, Skill XP track, curriculum tree or competence number.

If a future design promotes that capability into a real Skill, that is a separate design decision. It would still affect a Method only through explicit `skillRelationship` authoring.

### 7.1 Quiet-footwork capability lesson

Story now settles the production source: **Serah Rook teaches quiet footwork at the existing Bellhollow watch drill**.

Gameplay fixes the smallest coherent mechanical contract as follows:

- **Access:** reaching Bellhollow is sufficient to encounter the lesson in Serah's existing watch-drill context. It has no Swordsmanship competence, Swordsmanship plateau, Swordsmanship lesson, western-watch, sentry, Evocation or resource prerequisite.
- **Discovery order:** the lesson may be completed before or after `poi_hollow_west_watch`. Neither truth grants or reveals the other.
- **Time cost:** **900 in-loop seconds / 15 minutes**.
- **Resource cost:** none.
- **Category / exertion:** Train / Moderate.
- **Reward:** completion sets the existing persistent capability flag `skill_shadowstep_known = true`.
- **Persistence:** the capability is permanent through the existing persistent `state.flags` model. No new serialized field, migration or repair path is required.
- **Completion visibility:** once `skill_shadowstep_known` is true, the lesson should no longer be offered as an unfinished capability lesson. The persistent flag itself is the completion truth; no duplicate completion flag is needed.
- **Progression:** the lesson grants no Swordsmanship competence, ceiling, practice, exact Mastery, broad Mastery, magical Aptitude, sentry familiarity, Journal Knowledge or Method XP. Author its task/group Mastery gains as zero so a one-time capability lesson does not create a misleading familiarity track.
- **Content implementation:** use an ordinary Bellhollow `ActionDef`/Method plus the existing `setFlag` grant/effect path and one compact Story-approved Serah dialogue beat. No new engine progression subsystem is required.

For implementation clarity, the preferred content identities are `act_learn_quiet_footwork_from_serah` with a single lesson Method such as `m_serah_quiet_footwork_lesson`. Agent 40 may follow repository naming conventions, but must preserve the contract above.

**Why 900 seconds:** current Bellhollow instruction establishes a useful local scale: ordinary tutoring interactions commonly cost 600 seconds, while Serah's advanced Swordsmanship ceiling lesson costs 1,800 seconds. Quiet footwork is a discrete persistent physical principle rather than a broad ceiling raise, so 900 seconds makes it an earned loop-budget choice without manufacturing grind. The west-watch observation already carries the much larger route/knowledge investment.

The capability remains general knowledge of controlled quiet movement, but **does not automatically generate a bypass on any other action**. Each future contextual bypass still needs an authored Method and its own legitimate discovery truth.

## 8. Mastery interaction

### Exact familiarity

Current exact-task identity resolves as:

method.mastery.taskId ?? action.taskMasteryId ?? action.id

method_slip_past has no taskId override. The sentry action has no distinct Method task override. Therefore the selected alternative truthfully uses:

**rep_task_act_fight_bandit_sentry**

This ledger is persistent and shared across the current sentry Methods.

Choosing another Method does not reset it.

That is desirable for Slice 7: repeated encounters teach the protagonist this exact obstacle even when the chosen solution changes.

### Broad familiarity

Broad Mastery remains Method-sensitive through existing authored group overrides.

- sword inherits Combat;
- evocation inherits Combat;
- slip-past explicitly uses Stealth.

So switching Methods shares exact sentry familiarity while changing which broad execution family applies.

No new broad family is needed.

### Existing legacy reps

method_slip_past also grants the existing legacy rep_stealth amount on completion. That existing compatibility/progression datum is not authorization for a third Method-specific mastery layer. Active exact/broad action progression remains the canonical task/group Mastery contract.

### Familiarity completion

The current exact hard cap remains unchanged.

Full exact sentry familiarity:

- may improve execution through the existing action timing formula;
- must not discover hidden Methods;
- must not satisfy skill_shadowstep_known;
- must not reveal an authored Method count;
- must not imply broad Stealth completion;
- must not imply “all sentry approaches mastered.”

---

## 9. Dominance and strategic tradeoffs

Slice 7 must prove genuinely different route economics, not merely three labels.

### Sword

Current investment/cost:

- first sword discovery/search is a physical route cost;
- after persistent campsite knowledge, retrieval is cheap in later loops;
- no mana cost;
- the sentry fight starts at 13,500 sec base;
- early failed combat still teaches the exact encounter and relevant Swordsmanship;
- Swordsmanship and exact/broad Combat Mastery compress execution;
- a better sword can reduce execution time further.

Strategic role:

- earliest low-concept route;
- high time/danger pressure;
- unique broad-Skill learning value while the fixed sentry challenge remains relevant;
- eventually stops being an optimal Swordsmanship teacher when challenge relevance reaches zero.

At current caps, even heavily developed sword execution remains materially slower than the mature bypass/magic alternatives on pure sentry time. That is acceptable because its early accessibility and Skill-learning value are different benefits.

### Evocation

Current investment/cost:

- requires Evocation level 1;
- current dedicated-study tuning reaches level 1 after roughly 3,333 loop seconds of uninterrupted base study before other route considerations;
- costs 6 mana per sentry use;
- current base sentry Method time is 600 sec and receives Evocation Aptitude time compression;
- mana itself requires loop-local preparation/sourcing.

Strategic role:

- persistent magical investment;
- fast sentry execution;
- recurring mana economy;
- no Swordsmanship training.

This route exchanges resources and magic development for time.

### Slip past him

Current investment/cost:

- requires the exact west-watch discovery;
- reaching 90% Hollow exploration requires nine 10% sweeps and at least three loops under the current three-sweeps-per-loop cap;
- before broad Exploration familiarity, the authored sweep-time schedule is about 11h31m of in-loop survey time in total; broad Exploration familiarity can reduce that somewhat under existing rules;
- separately requires Serah Rook's quiet-footwork lesson in Bellhollow: 900 in-loop seconds / 15 minutes, no resource cost, no Swordsmanship prerequisite and no west-watch prerequisite;
- once learned, quiet footwork persists through the existing skill_shadowstep_known flag;
- once both independent truths are present, the sentry Method costs no resource and has an 11-minute base action time;
- its broad family is Stealth rather than Combat;
- it grants no Swordsmanship practice.

Strategic role:

- very high up-front knowledge/capability investment;
- low recurring material cost;
- route-planning reward for understanding the world rather than overpowering it;
- broad Stealth familiarity can improve execution over later loops.

### Strict dominance assessment

At the sentry itself, no single route is strictly dominant across the full progression path:

- sword is much earlier/cheaper to conceptualize and uniquely provides Swordsmanship practice, but is slow;
- evocation is faster after a persistent magic investment but consumes mana;
- slip-past is resource-free on repeated sentry execution after a very large world-observation investment plus a modest one-time 15-minute Bellhollow capability lesson.

The selected Method cannot become a zero-cost **universal** bypass because it exists only on act_fight_bandit_sentry. Do not create engine logic that applies the movement capability automatically to every Combat/Stealth action.

A balance regression would occur if Slice 7:

- made skill_shadowstep_known globally grant arbitrary bypass Methods;
- inferred slip-past from Stealth category;
- removed the sentry-specific discovery gate;
- gave slip-past Swordsmanship speed as well as Stealth broad Mastery;
- added generic Method speed/XP on top of exact + broad Mastery;
- exposed a trivial global solver based on Method labels.

The resolved quiet-footwork source deliberately avoids grind-for-symmetry. The 15-minute lesson is enough to make the capability an intentional time-budget choice; the western-watch discovery remains the dominant one-time investment.

---

## 10. Reset and persistence

### Persists

Under current architecture, the following are retained:

- poi_hollow_west_watch Journal Knowledge;
- supporting topic_bandit_movements Knowledge where already earned;
- persistent movement capability once skill_shadowstep_known has a legitimate source;
- exact sentry lifetime Mastery reps;
- broad Combat / Stealth lifetime Mastery reps;
- Swordsmanship competence/known/ceiling;
- magical Aptitude;
- other intended persistent Knowledge/progression.

### Resets

The following are physical current-loop truths and reset:

- sentry_down;
- sentry_slipped;
- current-loop sword ownership;
- mana/resources;
- current active task;
- current-loop action completion state;
- the sentry's physical presence and awareness.

After reset, the protagonist remembers the bypass concept and capability but still has to execute it against the physically restored sentry.

No “Method discovered this loop” flag is needed.

Old saves must fail closed without revealing a Method they never learned.

---

## 11. Authoring contract

The Slice-7 minimum authoring contract is:

### ActionMethod

Reuse the existing ActionMethod fields:

- id / label;
- requirements;
- lockedHint;
- baseTimeCostSec;
- costs;
- grants;
- mastery;
- skillRelationship;
- category / exertion overrides.

Add only:

**discoveredIf?: Condition[]**

No new solver object, encounter strategy table or global Method registry is required.

### Selected production Method

method_slip_past should author:

- discoveredIf: journalTopic poi_hollow_west_watch;
- requirements: skill_shadowstep_known == true;
- lockedHint: existing “a way of moving you have not been taught” copy;
- existing 660-second base time;
- existing no-resource cost;
- existing Stealth broad group;
- existing loop-local sentry_slipped / sentry_down outcomes;
- no Swordsmanship relationship.

### Optional Method-specific presentation

Slice 7 does not require a new Method description, rank, XP label or codex entry.

Current label + lockedHint + resolved time/cost + existing progression explanation are sufficient for the vertical slice.

If Agent 30 needs one narrow presentation field during implementation, it must remain presentation-only and must not become progression state.

---

## 12. Validation contract

Repository validation and editable/runtime validation must agree on the new discovery authoring seam.

Required validation:

1. discoveredIf, when present, must be a non-empty condition list. An empty explicit discovery gate is an authoring error; omit the field for legacy behavior.
2. Every condition in discoveredIf must use a supported generic condition type.
3. Referenced Journal topics, Skills, resources, schools and other structured ids must exist.
4. Persistent flag conditions used by the selected Method must resolve to an authoritative declared/known flag contract. skill_shadowstep_known already exists in current flagsDefined; Slice 7 must not make a misspelled capability silently look like an unreachable design gate.
5. Method ids must be non-blank and unique within their parent action.
6. A direct runtime request for an unknown Method id must fail closed with no side effects.
7. lockedHint must continue to require a real availability requirement.
8. discoveredIf false must suppress lockedHint presentation entirely.
9. Validators should reject obvious direct contradictions where practical, such as the same boolean condition being required both true and false in a simultaneously evaluated discovery/availability contract. Do not build a SAT solver.
10. Malformed discovery predicates must fail closed at runtime/editable-content application rather than reveal the Method.
11. If implementation introduces any new field that references a Method id, both validators must check that reference. This plan itself introduces no such Method-reference field.
12. Existing category/exertion/persistence authoring rules remain unchanged; Methods still cannot override persistence semantics.

The current repository already validates many structured Condition references. Slice 7 should extend that same machinery to discoveredIf rather than creating a separate validator path.

CONTENT_AUTHORING.md must be synchronized with the new ActionMethod discovery contract if implementation adds the field.

---

## 13. Deterministic vertical-slice acceptance path

The production acceptance path is now fully specified end to end.

1. **Method hidden**  
   Enter the sentry context without `poi_hollow_west_watch`. **Slip past him** is absent from available Methods, named locks, accessibility output and any Method denominator.

2. **Capability-first route remains hidden**  
   Reach Bellhollow and complete Serah's 900-second quiet-footwork lesson first. The ordinary persistent grant sets `skill_shadowstep_known = true`. Return to the sentry without western-watch Knowledge: **Slip past him remains hidden**.

3. **Independent discovery event**  
   In another fixture/path, progress Hollow exploration to the existing 90% **Western Watch Route** milestone. It grants `poi_hollow_west_watch` and the existing supporting patrol Knowledge/dialogue without granting quiet footwork.

4. **Known but unusable**  
   With west-watch Knowledge present and `skill_shadowstep_known` still false, **Slip past him** becomes legitimately known but unavailable and displays only the Story-approved deficiency: **a way of moving you have not been taught**.

5. **Quiet-footwork lesson**  
   Reach Bellhollow and complete Serah's separate quiet-footwork lesson:
   - 900 in-loop seconds;
   - no resource cost;
   - no Swordsmanship/plateau prerequisite;
   - no sentry/west-watch prerequisite;
   - no Swordsmanship competence, ceiling or practice gain;
   - no exact/broad Mastery gain;
   - persistent grant `skill_shadowstep_known = true`;
   - Story-approved dialogue describes controlled foot placement/balance only and reveals no sentry solution.

6. **Available**  
   With both exact west-watch Knowledge and quiet-footwork capability true, **Slip past him** becomes selectable.

7. **Existing engine execution**  
   Select `method_slip_past` through `act_fight_bandit_sentry`. It runs through the ordinary `ActionMethod` execution path, pays no resource cost, uses the existing resolved action timing, and on completion applies the existing loop-local `sentry_slipped` / `sentry_down` results.

8. **Correct progression consequences**  
   Existing sentry exact familiarity may progress under normal action rules; broad Stealth familiarity progresses under the authored stealth group. Swordsmanship competence does not change because this Method has no `skillRelationship`. The one-time quiet-footwork lesson itself grants neither exact nor broad Mastery.

9. **Alternate Method switching**  
   On a suitable fixture/loop, select sword and slip-past in different attempts. Exact sentry familiarity is shared; Combat and Stealth broad familiarity remain separate; switching does not create/reset Method XP.

10. **Reset**  
    Reset the loop. West-watch Knowledge, quiet-footwork capability and lifetime Mastery persist. `sentry_down`, `sentry_slipped`, resources/items and physical completion reset. Serah's quiet-footwork lesson remains learned because the persistent flag survives.

11. **No hidden leak / no global solver**  
    Quiet footwork alone reveals no sentry Method. Western-watch Knowledge reveals only the contextual slip-past Method. No additional sentry alternative or bypass on another obstacle appears merely because the capability flag is true.

Both route orders are required acceptance cases:

- **quiet footwork → west-watch observation → Method appears immediately available**
- **west-watch observation → known/unavailable Method → quiet footwork → Method becomes available**

No test-only manual flag flip is needed to prove the production slice.

## 14. Required tests

### Discovery / no leakage

- before poi_hollow_west_watch, method_slip_past is not returned as available or named locked;
- before discovery, its label/hint is absent from rendered and accessibility-visible output;
- hidden Methods do not contribute to a count, reserved slot or generic “another approach” placeholder;
- topic_bandit_movements by itself does not reveal the Method;
- skill_shadowstep_known by itself does not reveal the Method;
- discovery + capability false reveals exactly the selected Method lock;
- discovering slip-past does not reveal method_evocation or another hidden Method.

### Discovery persistence

- western-watch discovery survives voluntary/death reset through existing Journal persistence;
- save/load preserves it;
- no new Method ledger/key is written;
- old save without the topic keeps the Method hidden;
- old save with the topic but no capability produces known-but-unusable;
- old/malformed save with capability but no topic remains hidden.

### Known-but-unusable / truthful reason

- discoveredIf true plus capability false makes the Method known but unselectable;
- direct performAction with the Method id fails;
- locked copy contains the approved movement deficiency;
- lock copy does not expose skill_shadowstep_known, “Shadowstep”, future source/NPC/location or hidden numeric prerequisites.

### Availability / execution

- discoveredIf true plus capability true makes the Method selectable;
- direct engine execution follows the existing ActionMethod path;
- current base timing remains 660 sec before existing progression modifiers;
- no resource is deducted;
- sentry_slipped and sentry_down are set only as current-loop physical results;
- existing Story event boundaries still behave correctly for a slipped rather than defeated sentry.

### Skill and quiet-footwork interaction

- high Swordsmanship does not change slip-past time when no explicit skillRelationship exists;
- executing slip-past grants zero Swordsmanship practice;
- plateau/teacher ceiling state does not reveal or unlock the Method;
- completing the Slice-6 **measure and recovery** lesson does not set skill_shadowstep_known or discovery truth;
- completing the Slice-7 **quiet footwork** lesson sets skill_shadowstep_known but does not change Swordsmanship competence, ceiling, practice or Skill-known state;
- quiet footwork has no Swordsmanship plateau/competence prerequisite;
- method_sword remains the only current sentry Method with an explicit Swordsmanship relationship.

### Mastery interaction

- all current sentry Methods resolve to rep_task_act_fight_bandit_sentry unless an authored taskId says otherwise;
- exact sentry reps earned via one Method are visible when evaluating another Method;
- switching Methods does not reset exact reps;
- slip-past uses broad Stealth while sword/evocation use broad Combat under current metadata;
- exact familiarity may cap independently of broad familiarity;
- no “Method mastered” flag/progress key is created;
- exact completion does not reveal undiscovered Methods.

### Quiet-footwork source / reset / persistence

- Serah's quiet-footwork lesson is reachable in Bellhollow without west-watch Knowledge and without Swordsmanship plateau/lesson completion;
- the lesson costs 900 seconds and no resource;
- lesson completion sets skill_shadowstep_known through the ordinary persistent flag path;
- lesson completion grants no exact/broad Mastery, Swordsmanship progress, Journal topic or sentry state;
- after skill_shadowstep_known is true, the unfinished lesson is no longer offered;
- reset clears sentry_down and sentry_slipped;
- reset preserves west-watch Knowledge;
- reset preserves quiet footwork through skill_shadowstep_known;
- reset preserves exact/broad lifetime Mastery and existing Skill/Aptitude progression;
- no replay of either discovery scene is mechanically required to remember the Method/capability.

### Validation

- repository validation rejects malformed/non-array/empty discoveredIf;
- editable/runtime validation rejects the same malformed authoring;
- unknown journal/structured references in discoveredIf are rejected in both lanes;
- invalid capability flag references cannot silently become permanent unreachable gates;
- duplicate/blank Method ids are rejected;
- unknown Method selection fails closed;
- obvious contradictory boolean discovery/requirement definitions are rejected where practical;
- current existing content remains valid when discoveredIf is omitted.

### UI/E2E support required by Gameplay truth

- no hidden Method name/count before discovery;
- discovered lock shown only after discovery;
- lock reason remains rendered rather than hover-only;
- available transition removes stale lock copy;
- selecting/executing a Method retains chosen identity;
- current exact-familiarity presentation remains sentry/task familiarity, not Method XP;
- existing synthetic locked-method E2E is updated so discoveredIf governs disclosure when authored.

### Scope/regression

- no Method XP/state unless separately approved;
- no global Methods screen;
- no generic solver engine;
- no new Health/damage/wound dependency;
- no Slice-8 Health state is required for execution, lock copy or result;
- existing Slice-5/Slice-6 Skill tests remain green;
- existing Mastery caps and timing formulas remain unchanged.

Required repository validation at implementation acceptance remains the current CI contract, including typecheck, lint, validate:content, unit tests, E2E and build as applicable.

---

## 15. Cross-discipline reconciliation

### Story

Story and Gameplay agree on:

- selected Method: method_slip_past;
- canonical discovery: poi_hollow_west_watch;
- broader topic_bandit_movements is insufficient by itself;
- Method can be known while unusable;
- existing lockedHint is valid only after discovery;
- capability-first does not reveal the sentry-specific Method;
- Serah Rook's separate Bellhollow quiet-footwork lesson is the authoritative production source of skill_shadowstep_known;
- the quiet-footwork lesson is independent of the Slice-6 Swordsmanship lesson and reveals no west-sentry knowledge;
- no Method codex or new Journal topic is required;
- shared exact sentry familiarity is acceptable;
- hidden Methods/counts must not leak.

Gameplay sets that lesson at 900 in-loop seconds, no resource cost and no Mastery/Skill progress. This is consistent with Story's requirement for a compact physical lesson and leaves the much larger western-watch observation as the primary investment.

No Story contradiction or unresolved Story dependency remains.

### UX

UX and Gameplay agree on:

- undiscovered means no slot/count/name/hint at all;
- discovery and usability must be separate engine truths;
- known-but-unavailable is a legitimate state;
- final time/cost is the primary player decision value;
- existing Why this time? can explain Skill/Mastery secondarily;
- no Method XP/rank/dashboard;
- exact sentry familiarity must not be relabeled “Method mastered”;
- multiple legitimately known Methods remain contextual to the action;
- no Slice-8 Health UI/dependency.

No UX contradiction found.

UX did not pre-decide the technical field name. Gameplay settles the minimum mechanics representation as ActionMethod.discoveredIf using existing Condition truth.

### Slice 6

The final mandatory refresh reviewed PR #5 exact HEAD **5549f1186b9ea801fd10862c692608d417c1749f**.

At that exact reviewed point:

- PR #5 remains open and mergeable;
- exact-head Forgejo Actions run #105 is successful;
- no independent Forgejo PR review/acceptance is recorded yet;
- Serah's Slice-6 action chain remains Swordsmanship-specific;
- the 300-second demonstration is loop-local;
- the 1,800-second measure/recovery lesson raises only the Swordsmanship learning ceiling and grants no competence, Mastery or Method;
- Slice 6 still does not grant skill_shadowstep_known;
- no west-sentry Method/discovery/capability content is modified by Slice 6;
- the generic content-aware condition plumbing remains compatible with the proposed discoveredIf evaluator and should be reused rather than duplicated.

The new quiet-footwork lesson is therefore additive content in Serah's already-established Bellhollow role, not a rewrite of Slice 6.

Agent 00 must still refresh against the eventual independently accepted/merged Slice-6 result before declaring the integrated Slice-7 plan implementation-ready.

---

## 16. Explicit exclusions

Slice 7 Gameplay does not authorize:

- a global Methods screen;
- Method XP;
- Method levels/ranks;
- a Method skill tree;
- a discoveredMethods persistence ledger;
- Method-specific duplicate Mastery for slip-past;
- a generic encounter solver;
- label/id/category/animation inference;
- automatic Swordsmanship on every sword-looking Method;
- automatic Stealth capability on every stealth-looking Method;
- a Shadowstep formal Skill;
- a Shadowstep trainer/guild invented by Gameplay;
- a broad curriculum system;
- a new sentry encounter;
- new sentry phases;
- Health/damage/wound mechanics;
- Hydration/Satiety;
- a hidden Method denominator;
- recommended/best Method scoring;
- changing the fixed loop duration;
- redesigning Slice-6 teacher mechanics.

---

## 17. Remaining integration dependencies

### Gameplay blocker: resolved

The prior blocker — no production source for `skill_shadowstep_known` — is resolved.

Authoritative source:

**Serah Rook's separate quiet-footwork lesson at the Bellhollow watch drill**

Gameplay contract:

- available by reaching Bellhollow, independent of Swordsmanship and west-watch discovery;
- 900 in-loop seconds / 15 minutes;
- no resource cost;
- Train / Moderate;
- one-time persistent capability grant using `skill_shadowstep_known`;
- zero Skill practice/ceiling change;
- zero exact/broad Mastery gain;
- zero sentry Knowledge/Method discovery;
- no global stealth-solver semantics.

No additional Gameplay decision is left for Agent 40 to invent.

### Project-level integration gate: Slice-6 independent acceptance

PR #5 is green at exact HEAD `5549f1186b9ea801fd10862c692608d417c1749f`, but independent Agent-50 acceptance is not recorded in Forgejo at this refresh.

That does not block the **Gameplay design verdict**, but Agent 00 must reconcile against the final accepted/merged Slice-6 result before overall Slice-7 implementation readiness.

### Project-level integration gate: Agent-00 synthesis

Agent 00 must bind Story, Gameplay and UX in `00-integration.md` and carry forward the exact quiet-footwork cost/access/persistence contract, `discoveredIf` semantics, validation requirements and deterministic acceptance routes.

These are integration gates, not unresolved Gameplay mechanics.

## 18. Gameplay readiness verdict

The selected Method, Method-state model, discovery representation, quiet-footwork acquisition source, access/cost tuning, persistence, availability rules, Skill/Mastery interaction, reset behavior, validation contract, dominance analysis and deterministic production acceptance path are now all settled.

The prior end-to-end blocker is gone:

- Serah Rook provides the production quiet-footwork lesson;
- the lesson costs 900 seconds and no resources;
- it persists through the existing skill_shadowstep_known flag;
- it is mechanically independent of Swordsmanship and the west-watch observation;
- both acquisition orders are valid;
- neither truth leaks the other;
- the combined truths make method_slip_past executable through the existing ActionMethod path.

Slice-6 independent acceptance and Agent-00 synthesis remain project-level gates, but there is no remaining Gameplay decision that Agent 40 would need to invent.

**GAMEPLAY READY**



The Method-state model, discovery representation, availability rules, Skill/Mastery interaction, reset behavior, validation contract, dominance analysis and selected sentry Method are settled.

However, the canonical Slice-7 goal is to prove one sentry alternative **end to end in production**.

At the final reviewed repository state, that proof is impossible because the required persistent movement capability has no acquisition source. A fixture that manually flips skill_shadowstep_known would test engine plumbing but would not satisfy the game-development acceptance contract.

Gameplay therefore remains blocked until Agent 00 obtains one legitimate Story-reviewed acquisition source for that existing capability and reconciles its cost/availability with this contract.

**GAMEPLAY NOT READY**
