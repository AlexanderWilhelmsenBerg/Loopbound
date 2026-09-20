# Slice 7 — Gameplay Mechanics & Balance handoff

**Agent:** 20 — Gameplay Mechanics & Balance  
**Scope:** Slice 7 — Method integration planning  
**Planning PR:** Forgejo PR #4 — Plan Slice 7 Method integration  
**Branch:** mcp/slice-7-readiness

## 1. Exact reviewed repository state

This handoff was written from current Forgejo state rather than remembered project state.

Final mandatory refresh immediately before this handoff:

- current main: **31608053f88a71c405b9786932904d7c90c8f445**
- PR #4 HEAD reviewed before this handoff commit: **d82f92a06c3557104eab3612c472b5f7410dd71d**
- Slice-6 implementation PR #5 HEAD: **09ca4a0302114932a7c75a0ddba62f66225f40a7**
- PR #5 remains open, mergeable, actively changing, and **not independently accepted**
- exact-head PR #5 Forgejo Actions run #94 was **waiting** at the final refresh; the previous completed exact-head run in the active implementation sequence had failed before further fixes landed
- Slice 5 remains merged and independently accepted
- Slice-6 planning remains merged through Forgejo PR #1

The final refresh of PR #5 shows that Slice 6 now contains real implementation work, not only documentation synchronization. It has added the generic content-aware Skill conditions, monotonic ceiling effect/helper, Serah reveal/demonstration/lesson content, validation and acceptance tests, plus follow-up compatibility fixes. The reviewed Slice-6 delta still does not modify the west-sentry Methods, the western-watch discovery, or skill_shadowstep_known, and Serah still grants no Method or hidden sentry knowledge.

Cross-discipline Slice-7 handoffs reviewed from current PR #4:

- 10-story.md — **STORY READY**
- 30-ux.md — **UX READY**

Both independently select the same vertical slice and the same discovery boundary described below. There is no Story/UX contradiction with this Gameplay contract.

Reviewed gameplay/runtime sources include current AGENTS.md, plan.md, CONTENT_AUTHORING.md, Slice-7 README.md and 00-input.md, current ActionMethod/Condition definitions, Game method filtering and execution, World Method presentation, Hollow exploration, current sentry content, framework Mastery metadata, Skill-learning code, persistence/reset/serialization repair, repository validation, editable/runtime validation and relevant tests.

Slice 6 must still be refreshed by Agent 00 against its eventual independently accepted exact HEAD before Slice 7 is declared implementation-ready.

---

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

Method chooses the solution profile. Skill modifies a Method only where that Method's explicit authored skillRelationship says it should.

Current sentry truth:

- method_sword has explicit Swordsmanship performance and practice relationships;
- method_evocation has no Swordsmanship skillRelationship;
- method_slip_past has no Swordsmanship skillRelationship.

Therefore method_slip_past must:

- receive **no Swordsmanship speed multiplier**;
- grant **no Swordsmanship practice**;
- not become available because Swordsmanship rises;
- not become unavailable because Swordsmanship falls or plateaus;
- not inherit Swordsmanship merely because the parent action is currently classified Combat;
- not become a generic multiplier from a “Method progression” layer.

The existing skill_shadowstep_known name is a persistent capability flag, not a formal SkillDef. Slice 7 must not silently convert it into a new formal Skill, Skill XP track, curriculum tree or competence number.

If a future design promotes that capability into a real Skill, that is a separate design decision. It would still affect a Method only through explicit skillRelationship authoring.

---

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
- additionally requires the separate movement capability represented by skill_shadowstep_known;
- once available, the sentry Method costs no resource and has an 11-minute base action time;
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
- slip-past is resource-free after discovery/capability investment but requires extremely substantial world understanding and its own capability source.

The selected Method cannot become a zero-cost **universal** bypass because it exists only on act_fight_bandit_sentry. Do not create engine logic that applies the movement capability automatically to every Combat/Stealth action.

A balance regression would occur if Slice 7:

- made skill_shadowstep_known globally grant arbitrary bypass Methods;
- inferred slip-past from Stealth category;
- removed the sentry-specific discovery gate;
- gave slip-past Swordsmanship speed as well as Stealth broad Mastery;
- added generic Method speed/XP on top of exact + broad Mastery;
- exposed a trivial global solver based on Method labels.

The unresolved acquisition source for skill_shadowstep_known should not add grind merely for symmetry. The western-watch discovery is already a major one-time investment. What matters is that the capability is learned legitimately and independently, not that it receives an arbitrary extra price.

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

The production acceptance path is:

1. **Method hidden**  
   Enter the sentry context without poi_hollow_west_watch. Slip past him is absent from available Methods, named locks, accessibility output and any Method denominator.

2. **Discovery event**  
   Progress Hollow exploration to the existing 90% Western Watch Route milestone. It grants poi_hollow_west_watch and the existing supporting patrol Knowledge/dialogue.

3. **Method legitimately visible**  
   The protagonist can now conceive Slip past him. The Method appears contextually on Deal with the bandit sentry.

4. **Known but unusable**  
   skill_shadowstep_known is still false. The Method is unavailable and displays only the Story-approved deficiency: a way of moving you have not been taught.

5. **Prerequisite met**  
   Complete the eventual Story-approved production acquisition source for the movement capability. That source must set the existing persistent capability truth using current generic content/event mechanisms, must not itself reveal the sentry Method, and must not create Method XP/state.

6. **Available**  
   With both exact west-watch Knowledge and movement capability true, Slip past him becomes selectable.

7. **Existing engine execution**  
   Select method_slip_past through act_fight_bandit_sentry. It runs through the ordinary ActionMethod execution path, pays no resource cost, uses the existing resolved action timing, and on completion applies the existing loop-local sentry_slipped / sentry_down results.

8. **Correct progression consequences**  
   Existing sentry exact familiarity may progress under the normal action rules; broad Stealth familiarity progresses under the authored stealth group. Swordsmanship competence does not change because this Method has no skillRelationship.

9. **Alternate Method switching**  
   On a suitable fixture/loop, select sword and slip-past in different attempts. Exact sentry familiarity is shared; Combat and Stealth broad familiarity remain separate; switching does not create/reset Method XP.

10. **Reset**  
    Reset the loop. West-watch Knowledge, legitimate movement capability and lifetime Mastery persist. sentry_down, sentry_slipped, resources/items and physical completion reset.

11. **No hidden leak**  
    With Evocation still below its own legitimate availability and no other discovery truth earned, no additional sentry alternative appears merely because slip-past was discovered/executed.

### Current blocker in this path

Step 5 does not currently exist in production content.

skill_shadowstep_known is declared and consumed but never granted.

Agent 40 must **not** satisfy the acceptance path by setting the flag in a test-only fixture and calling the slice complete.

Agent 00 must first obtain/approve one legitimate Story-reviewed capability acquisition source. The source can remain very small, but it must exist in production content so the chosen Method is genuinely provable end to end.

---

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

### Skill interaction

- high Swordsmanship does not change slip-past time when no explicit skillRelationship exists;
- executing slip-past grants zero Swordsmanship practice;
- plateau/teacher ceiling state does not reveal or unlock the Method;
- Serah Slice-6 completion does not set the movement capability or discovery truth;
- method_sword remains the only current sentry Method with an explicit Swordsmanship relationship.

### Mastery interaction

- all current sentry Methods resolve to rep_task_act_fight_bandit_sentry unless an authored taskId says otherwise;
- exact sentry reps earned via one Method are visible when evaluating another Method;
- switching Methods does not reset exact reps;
- slip-past uses broad Stealth while sword/evocation use broad Combat under current metadata;
- exact familiarity may cap independently of broad familiarity;
- no “Method mastered” flag/progress key is created;
- exact completion does not reveal undiscovered Methods.

### Reset / persistence

- reset clears sentry_down and sentry_slipped;
- reset preserves west-watch Knowledge;
- reset preserves the legitimate movement capability once acquired;
- reset preserves exact/broad lifetime Mastery and existing Skill/Aptitude progression;
- no replay of the discovery scene is mechanically required to remember the Method.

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
- method can be known while unusable;
- existing lockedHint is valid only after discovery;
- capability-first does not reveal the sentry-specific Method;
- Serah/Swordsmanship remains orthogonal;
- no Method codex or new Journal topic is required;
- shared exact sentry familiarity is acceptable;
- hidden Methods/counts must not leak.

No Story contradiction found.

Story also confirms the remaining production blocker: skill_shadowstep_known has no acquisition source.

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

The final mandatory refresh reviewed active PR #5 HEAD 09ca4a0302114932a7c75a0ddba62f66225f40a7.

At that exact reviewed point:

- PR #5 remains open and unaccepted;
- its latest workflow run was waiting;
- Serah remains Swordsmanship-only;
- Slice 6 still grants no Method;
- no west-sentry Method/discovery/capability file is modified by the reviewed delta;
- the new content-aware generic condition plumbing is compatible with the proposed discoveredIf evaluator and should be reused rather than duplicated.

Agent 00 must refresh again against the eventual accepted Slice-6 exact HEAD before final implementation readiness.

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

## 17. Unresolved dependencies

### Blocking: movement capability acquisition source

Current production content cannot complete the selected Method end to end because skill_shadowstep_known is never granted.

This is not a reason to add Method state. The capability flag is already sufficient mechanically.

What is missing is one legitimate production source.

Agent 00 must obtain a Story-reviewed source before handing Slice 7 to Agent 40. The source must:

- teach/acquire the movement capability independently of this sentry;
- use ordinary generic content/effect plumbing;
- persist as intended capability knowledge;
- not reveal the west-sentry Method automatically;
- not create Method XP/levels;
- not create a second encounter solver;
- not expose an undiscovered teacher/source through lock copy.

Because the 90% west-watch discovery is already a major one-time investment, Gameplay does not require an arbitrary additional grind floor merely to “pay” for the bypass. Source cost can be tuned after Story selects a believable interaction, but it must not be a globally free rule such as “all Stealth actions grant Shadowstep.”

### Integration gate: Slice-6 acceptance

PR #5 is still active. Agent 00 must reconcile this handoff against the final independently accepted Slice-6 implementation.

### Integration gate: Agent-00 synthesis

Agent 00 must bind Story, Gameplay and UX into 00-integration.md. In particular it must carry the capability-source blocker forward rather than letting Agent 40 fabricate a source during implementation.

---

## 18. Gameplay readiness verdict

The Method-state model, discovery representation, availability rules, Skill/Mastery interaction, reset behavior, validation contract, dominance analysis and selected sentry Method are settled.

However, the canonical Slice-7 goal is to prove one sentry alternative **end to end in production**.

At the final reviewed repository state, that proof is impossible because the required persistent movement capability has no acquisition source. A fixture that manually flips skill_shadowstep_known would test engine plumbing but would not satisfy the game-development acceptance contract.

Gameplay therefore remains blocked until Agent 00 obtains one legitimate Story-reviewed acquisition source for that existing capability and reconciles its cost/availability with this contract.

**GAMEPLAY NOT READY**
