# Slice 5 — Story / knowledge-reveal readiness

**Owner:** Agent 10 — Story & Worldbuilding  
**Scope:** Slice-5 planning only; no source/content implementation  
**Planning PR:** #41 (`planning/slice-5-readiness`)

## Verdict

**Accept Gameplay recognition rule A.**

The protagonist may legitimately recognize **Swordsmanship** as a broad transferable mundane Skill after the first **resolved qualifying Swordsmanship practice episode** that has actually credited positive broad competence.

That recognition is believable in current Act-1 fiction without a teacher, new NPC, new location, curriculum, lesson scene, quest, or extra dialogue. Current content already establishes self-directed sword practice, repeated lived combat, retained bodily learning across deaths, and the distinction between learning one opponent and becoming generally steadier with a blade.

No new narrative content is required for Slice 5.

---

# 1. Exact reviewed repository state

This Story handoff was finalized against:

- current `main`: `542df1b2d5560131a210564fbf4a4fb13ee3d09c`;
- reviewed PR #41 HEAD before this Story commit: `f12a64641af5849a7a664d596c3821bf23ad3a9b`;
- latest reviewed Slice-4 implementation PR #42 HEAD: `4191c70e78341fc20676901f87eff8812b8070de`;
- PR #42 still open on `feature/slice-4-general-skill-foundation`;
- PR #41 still open on `planning/slice-5-readiness`.

The following were read/reviewed as authoritative context where applicable:

- `AGENTS.md`;
- `.claude/agents/storyboard.md`;
- `CI_CHECKS.md`;
- `CONTENT_AUTHORING.md`;
- `plan.md`, especially Slice 5 / Slice 6 boundaries;
- `docs/gameplay/skill.md`;
- `docs/story/acts/act-01-story-contract.md`;
- `docs/story/acts/act-01-the-hollow.md`;
- `docs/story/areas/act-01-gazetteer.md`;
- `docs/story/acts/mechanics-story-hooks.md`;
- current Hollow, sentry, drill and Journal content;
- current Slice-4 Skill implementation state;
- `sprint-planning/slice 5/README.md`;
- `sprint-planning/slice 5/00-input.md`;
- `sprint-planning/slice 5/20-gameplay.md`;
- `sprint-planning/slice 5/30-ux.md`.

Repository state outranks this handoff if it changes before integration or implementation.

---

# 2. Canonical Swordsmanship recognition event

## Decision: accept Gameplay's recognition event

The canonical Story recognition event is:

> **The first resolved qualifying Swordsmanship practice episode whose lived practice has actually produced positive broad Swordsmanship competence.**

A qualifying resolution may be:

- successful completion of the deliberate sword drill after positive learning; or
- a truthful terminal outcome of qualifying sentry sword practice, including fatal failure after meaningful lived sword exchange and positive competence gain.

A **voluntary cancellation is not a Story recognition event**, even though competence mechanically earned during elapsed qualifying practice may remain persistent.

This distinction is important. Competence can begin forming before the protagonist has had a clean moment to conceptualize what changed. Resolution provides the believable reflective boundary: the protagonist finishes, survives, wins, or dies after a meaningful attempt and can recognize that the lesson was not merely “that one movement worked against that one obstacle.”

## Why this is fictionally sufficient

No instructor is needed for the first broad recognition because the protagonist is not discovering secret fencing doctrine. They are recognizing a mundane pattern in their own repeated experience:

- balance matters beyond one opponent;
- distance changes what openings are safe;
- guard and recovery affect the next exchange;
- timing can be carried from drill to fight and fight to later fight;
- weapon handling becomes less clumsy;
- openings can be read rather than merely memorized;
- repeated mistakes can be corrected in a way that remains useful outside the exact original problem.

That is enough to support the thought:

> “I am not only learning this sentry. I am becoming better with a sword.”

The game does not need to literalize that sentence in dialogue for the knowledge state to be legitimate.

## What does not count

None of the following independently reveals Swordsmanship:

- finding or owning a sword;
- equipping/holding a sword;
- an authored `SkillDef` existing in content;
- old exact Mastery;
- old Combat-group Mastery;
- previous sentry victories in an old save;
- loop count;
- dying without meaningful sword practice;
- merely starting an action;
- a tiny cancelled practice fragment with no resolved episode.

Historical Mastery must not be reinterpreted retroactively as formal Swordsmanship knowledge.

---

# 3. Is the name “Swordsmanship” legitimate without instruction?

**Yes.**

`Swordsmanship` is narratively legitimate as the production/player-facing name without an NPC explicitly teaching the word.

This setting already assumes ordinary cultural familiarity with swords, guards, bandits, training and weapon use. The protagonist does not need specialist lore to understand that “fighting effectively with swords” is a recognizable mundane area of competence.

The label should be understood as a clean system/player-facing name for an ordinary concept, not as a newly discovered technical school, secret tradition or formal curriculum.

In-world, the protagonist may think about the same concept in plainer terms such as:

- getting better with a sword;
- sword work;
- handling a blade;
- learning how to fight with it.

No production rename is required. No exposition is required to justify `Swordsmanship`.

---

# 4. Practice versus exact familiarity

Story must preserve the difference between:

> “I know this sentry.”

and:

> “I am becoming better with a sword generally.”

The west sentry remains a concrete repeated opponent/problem. Exact Mastery may represent familiarity with that opponent's recurring situation, route, timing and execution problem.

Broad Swordsmanship is justified only by transferable lessons that survive outside that exact encounter, such as:

- timing;
- balance;
- distance;
- guard;
- recovery;
- reading openings;
- weapon handling.

These concepts are intentionally generic. Slice 5 must not reveal:

- hidden sentry attack phases;
- unseen attack tells;
- undiscovered Method alternatives;
- internal challenge values;
- exact encounter scripts the protagonist has not observed.

Swordsmanship recognition means “some of what I learned here applies elsewhere,” not “I now understand every hidden property of this fight.”

---

# 5. Deliberate drill fiction — `act_train_swordplay / m_drill`

## What the protagonist is doing

The current shipped action is already sufficient:

> `Drill with the scavenged sword`  
> `Forms against a pine tree. The tree is winning, but less every loop.`

Fictionally, the protagonist is using a fixed, safe target to repeat basic self-directed movement with the scavenged sword: stance, cuts, recovery, distance, control and transitions between movements.

This is not formal instruction and does not imply hidden remembered curriculum. It is trial, observation and correction.

## Why self-directed drill can improve transferable technique

A teacher is not required to discover elementary physical truths through repeated embodied practice. Across loops, the protagonist can notice:

- when balance breaks;
- when a swing overcommits;
- how far the blade actually reaches;
- how quickly a guard can be recovered;
- which movements leave them exposed or unstable;
- which adjustments consistently produce cleaner handling.

Those lessons transfer because they concern the protagonist's relationship with the weapon, not the pine tree's “behavior.”

## Why the drill eventually plateaus

Self-correction has limits. Repetition can remove obvious inefficiencies and stabilize basic technique, but eventually the protagonist runs out of new errors they can identify and solve with the information available to them.

That supports a self-taught plateau without implying formal teaching has already been found.

## Existing text decision

**No wording change is required.**

The current line, “The tree is winning, but less every loop,” already supports:

- self-directed practice;
- retained improvement across loops;
- a little humor without making the tree an instructor;
- increasing competence without claiming formal schooling.

Do not add hidden teacher/instruction language to the drill in Slice 5.

---

# 6. Sentry learning fiction — `act_fight_bandit_sentry / method_sword`

The sentry sword Method is a valid second source of broad Swordsmanship learning.

The current encounter already establishes that the sentry is materially more capable with a blade and that the protagonist repeatedly confronts the same dangerous problem. Live exchanges therefore give feedback a pine-tree drill cannot:

- timing under pressure;
- maintaining balance while reacting;
- judging real distance against a moving opponent;
- recovering after an attack while threatened;
- recognizing when an opening is real enough to act on;
- controlling a weapon when fear and consequence matter.

The sentry does not need to explain anything. He teaches only in the ordinary sense that a difficult opponent exposes mistakes.

This is strongly aligned with Loopbound's central fantasy: **every death teaches the player something**—provided the protagonist actually lived enough of the relevant experience for there to be something to retain.

---

# 7. Failure and death learning boundary

A fatal sentry outcome may count as the resolved Swordsmanship recognition event **if and only if** the protagonist had meaningful lived sword practice during that attempt and positive broad competence was actually credited.

The fiction is:

1. the protagonist enters a real sword exchange;
2. they attempt timing, guard, distance and response under pressure;
3. some of those movements teach broad technique;
4. the attempt ends fatally;
5. the body resets, but the learned understanding remains.

Death is the terminal punctuation, not the source of the lesson.

Therefore:

- **meaningful sword exchange + death** may teach;
- **death without meaningful qualifying sword practice** teaches no extra Swordsmanship;
- there is no “death bonus”;
- deliberately farming fast deaths must not become narratively special.

The current post-sentry text is compatible with this model:

> “The sentry drops. Your hands are steady. When did your hands get steady?”

and:

> “Whatever is carrying your skill across the deaths — it isn't muscle. But it lives in the muscle all the same.”

Those lines occur after a resolved successful sentry outcome and already support retained embodied learning. They do not require changing the recognition rule for fatal failures; a fatal resolution simply lacks that success dialogue and may use normal Skill feedback instead.

---

# 8. Self-taught plateau knowledge boundary

Once self-practice stops producing broader Swordsmanship growth, the protagonist can truthfully conclude:

> **“I have learned as far as I can by myself for now.”**

That is legitimate knowledge because it is an inference from repeated experience: practice that previously produced new broad understanding no longer does.

The protagonist may also understand the abstract limitation:

> **new instruction or insight is needed to learn further.**

This wording is Story-safe before any teacher is discovered.

It means only:

- the protagonist's current self-directed approach is no longer generating new broad technique;
- additional understanding would require information, correction, perspective or experience they do not currently possess.

It does **not** mean the protagonist knows:

- that a specific teacher exists;
- that Bellhollow has one;
- a teacher's name;
- a teacher's location;
- a curriculum;
- a lesson structure;
- how many instruction tiers exist;
- the next ceiling value;
- the maximum possible competence;
- a future Skill catalogue.

`Instruction` here is an abstract category of help, not a discovered quest marker.

---

# 9. Challenge-irrelevance fiction

Gameplay's intended qualitative truth is fictionally coherent:

> **Repeating the same familiar opponent can stop teaching new general technique even while the protagonist can still refine execution against that particular opponent.**

This is exactly the distinction Slice 5 should prove.

As the protagonist becomes more capable and more accustomed to the west sentry, the encounter can cease exposing sufficiently new general sword problems. At that point they may reasonably think:

> “I am no longer learning anything new about sword fighting from this opponent.”

That does **not** imply:

- perfect knowledge of the sentry;
- exact Mastery completion;
- knowledge of hidden encounter phases;
- knowledge of unavailable Methods;
- certainty that no unusual outcome remains possible.

Exact familiarity can still change because execution against this specific repeated problem can still become smoother even after the encounter has stopped being broadly educational.

Story must never expose numeric challenge thresholds, capability scores, relevance factors or internal formulas as protagonist knowledge.

---

# 10. Persistent Skill-known marker — fictional meaning

Gameplay proposes a persistent `skill:<skillId>:known` marker. Story accepts that distinction.

For Swordsmanship, the marker means exactly:

> **The protagonist has recognized Swordsmanship as a distinct transferable area of learning.**

Nothing more.

It does not mean:

- a Journal fact was discovered;
- a Method was learned;
- the sentry is mastered;
- a teacher was found;
- a curriculum is known;
- a future ceiling is known;
- an instruction source is unlocked;
- competence was granted by recognition itself.

This recognition persists across loops because the protagonist's remembered understanding persists. The physical drill target, sentry and wider world reset; the protagonist's learned conceptual distinction does not.

That persistence is fully aligned with the established time-loop fiction.

A synthetic/imported save with positive competence but no legitimate known marker should remain undisclosed until a new resolved positive practice episode establishes recognition. Story supports Gameplay's no-retroactive-history rule.

---

# 11. Journal decision

**Slice 5 does not require a new Journal entry.**

Swordsmanship competence and the fact that it is now recognized as transferable learning belong in the **Learning** progression surface, not in Journal.

Journal should remain for persistent facts, people, places, observations and lore that are useful as remembered world knowledge.

Do not create a Journal topic merely to make Swordsmanship visible.

If a later story beat independently creates a genuine remembered fact about a teacher, school or fighting tradition, that can be evaluated on its own merits in the owning slice. Slice 5 does not need one.

---

# 12. Existing Story/content text review

No currently shipped Act-1 text makes Slice-5 Swordsmanship recognition unbelievable or contradictory.

Relevant current text is supportive:

- sword retrieval gives possession, not knowledge;
- `act_train_swordplay` is explicitly self-directed practice;
- the west sentry is presented as meaningfully better with a blade;
- sentry success dialogue already reflects retained embodied skill across deaths;
- Act-1 Story documentation already distinguishes protagonist knowledge from engine/content knowledge;
- the wider project explicitly treats accumulated experience, teachers and dangerous practice as sources of competence rather than innate chosen-prodigy talent.

**No new narrative content is required for Slice 5.**

No existing prose adjustment is required as a Slice-5 acceptance condition.

If implementation later needs a tiny result string for first recognition, it should communicate only the earned distinction (“this is becoming transferable technique”) and must not introduce teacher, curriculum, hidden Method or encounter knowledge. That is UI/content wording integration, not a new scene.

---

# 13. Teacher / curriculum non-reveal rules

Slice 5 must not reveal or imply knowledge of:

- a named teacher;
- any teacher identity;
- teacher location;
- a Bellhollow training route;
- Bellhollow curriculum;
- lesson structure;
- number of lessons or tiers;
- future ceiling values;
- the number of future ceiling raises;
- a Skill school/guild;
- later-act training institutions;
- future Skill catalogue entries;
- hidden sentry Methods;
- hidden sentry phases;
- new combat lore invented only to explain the mechanic.

Slice 6 owns the first actual teacher-raised ceiling vertical slice.

Slice 5 may establish only the negative/qualitative truth that the protagonist's current self-teaching has run out of new broad lessons and that some new instruction or insight would be required to continue.

---

# 14. Main Act-1 story remains orthogonal

Swordsmanship recognition is orthogonal to the main Act-1 mystery/rescue progression.

Slice 5 must not alter or gate:

- catastrophe reveal order;
- Vane's deception / failed-salvation truth;
- Wren/Kestrel characterization or rescue logic;
- bandit-to-tower evidence chain;
- ritual evidence order;
- teacher discovery;
- Act-1 rescue requirements.

Do not make Swordsmanship recognition a required main-story gate merely because the Skill system now exists.

The Skill layer should deepen how the protagonist survives and executes repeated loops; it should not rewrite the mystery to justify itself.

---

# 15. Compatibility assessment — Agent 20 Gameplay

Agent 20's `20-gameplay.md` is **fictionally coherent and accepted**.

Story accepts these Gameplay rules:

## First resolved positive practice recognition

Accepted exactly as the canonical Story rule.

Continuous competence may accrue during lived practice, but formal recognition/disclosure waits for the first resolved qualifying episode with positive credited competence.

## Drill practice

Accepted.

`act_train_swordplay / m_drill` is believable self-directed adaptive practice. It can teach transferable handling and movement without a hidden instructor, and it can continue until the protagonist exhausts what they can diagnose/correct alone.

## Sentry failure practice

Accepted.

Meaningful lived sword exchange can teach before a fatal terminal outcome. Failure/death does not itself add special insight.

## Challenge irrelevance

Accepted.

A fixed familiar opponent may stop exposing new general lessons before exact familiarity is complete.

## Persistent known marker

Accepted with the precise fictional meaning defined in section 10.

## Plateau interpretation

Accepted.

The protagonist may understand that self-teaching is exhausted **for now** and that further progress needs new instruction or insight without knowing a source.

## Gameplay rules that would force false narrative implications

None identified in the reviewed Gameplay contract.

The important implementation guard is that Gameplay's internal values/formulas remain engine truth rather than becoming protagonist omniscience. Agent 20 already requires qualitative player-facing reasons rather than numeric challenge math, so no conflict exists.

---

# 16. Compatibility assessment — Agent 30 UX

Agent 30's `30-ux.md` is **Story-safe and accepted**.

## `Mastery` → `Learning` rename on legitimate disclosure

Accepted.

Before Skill recognition, `Mastery` remains truthful and no Skill catalogue is leaked. After legitimate Swordsmanship recognition, `Learning` is an appropriate umbrella because the protagonist now knows two distinct retained learning layers exist.

The same destination retaining Mastery prevents the rename from implying old Mastery was retroactively converted into Skill.

## First-learning feedback

Accepted if bound to the canonical resolved recognition event in this handoff / Gameplay.

The first feedback may communicate that the protagonist has recognized transferable sword technique. It must not imply formal instruction or lore discovery.

## Swordsmanship naming

Accepted without exposition. See section 3.

## Plateau wording

`Self-taught limit reached` is Story-safe.

The proposed supporting idea—“You have learned as far as self-practice can take your Swordsmanship for now”—is truthful.

## “new instruction or insight is needed”

Story-safe.

It communicates the experienced limitation without asserting that a known teacher/source exists.

## Teacher leak

None in the reviewed UX contract. Agent 30 explicitly forbids teacher name/location, curriculum, next-tier number and future ceiling disclosure.

## UX statements that would force false narrative implications

None identified, provided implementation consumes the persistent legitimate-known marker rather than revealing Swordsmanship simply because competence/content exists.

---

# 17. Required Story / knowledge acceptance cases

## Before practice

Acceptance:

- the `swordsmanship` definition may exist in content;
- player/protagonist receives no Skill disclosure yet;
- sword possession/retrieval reveals no Skill;
- historical exact or broad Mastery does not retroactively reveal Swordsmanship;
- no future Skill catalogue is exposed.

## First resolved positive practice

Acceptance:

- the protagonist may recognize that part of their sword learning is transferable;
- `Swordsmanship` may become player-facing;
- the persistent known marker may be set;
- no teacher/curriculum knowledge is granted;
- no hidden sentry Method/phase is revealed;
- recognition itself grants no bonus competence beyond Gameplay's earned gain.

## Failed sentry practice

Acceptance:

- meaningful lived sword exchange may teach broad technique;
- a fatal authored terminal outcome may count as resolved recognition when positive competence was earned;
- death alone without meaningful qualifying practice teaches nothing extra;
- no special death bonus exists.

## Voluntary cancellation

Acceptance:

- competence already earned during elapsed valid practice may remain;
- no Story recognition event occurs yet;
- Skill remains undisclosed if no earlier legitimate recognition exists.

## Plateau

Acceptance:

- protagonist may know self-teaching is exhausted for now;
- protagonist may understand new instruction or insight is required for further broad development;
- protagonist cannot identify a source unless separately discovered later;
- no future ceiling/tier/curriculum information is exposed.

## Challenge-irrelevant sentry

Acceptance:

- protagonist may understand that this opponent is no longer teaching new broader sword technique;
- exact sentry familiarity may still improve;
- protagonist must not infer encounter omniscience or hidden mechanics.

## Loop reset

Acceptance:

- drill target/opponent/world circumstances reset normally;
- recognized Swordsmanship concept remains retained protagonist knowledge;
- persistent recognition is distinct from Journal lore, exact Mastery and Method discovery.

---

# 18. Scope exclusions reaffirmed

This Story handoff does not design or introduce:

- a named teacher;
- trainer NPC;
- Bellhollow curriculum;
- lesson scene;
- teacher location;
- Skill school/guild;
- new combat lore;
- new sentry phases;
- new Methods;
- new main-story gates;
- Health/Survival;
- teacher-raised ceiling implementation;
- Slice-6 content.

It also does not revise Agent 20's formulas/numeric balance or Agent 30's layout/presentation design.

---

# 19. Unresolved cross-discipline issues

**None blocking Story readiness.**

Agent 00 still needs to perform normal Slice-5 integration against the final accepted Slice-4 implementation state, particularly because PR #42 is open and its final accepted HEAD may change.

If Slice-4 implementation changes the persistence helper shape or naming, Agent 00/40 may adapt implementation details while preserving the Story semantics here:

- competence and recognized-known are separate persistent facts;
- recognition is not historical conversion;
- recognition grants no teacher/Method/lore knowledge;
- the first resolved positive real-practice episode is the canonical reveal boundary.

No Story repair is required before Agent 00 reconciliation.

---

# 20. Final Story acceptance statement

Slice 5 is narratively successful when the player can truthfully discover through play that:

- owning a sword is not the same as knowing Swordsmanship;
- repeated self-directed practice can produce transferable mundane technique;
- a dangerous opponent can teach through lived exchange without speaking a lesson;
- a meaningful failed attempt, including death, can leave useful retained understanding;
- death itself is never a free insight source;
- knowing one sentry and knowing how to use a sword remain different kinds of learning;
- the same sentry can stop teaching broad technique while exact familiarity still changes;
- self-teaching can reach a temporary limit without implying the discipline is complete forever;
- the protagonist can know they need new instruction or insight without knowing where it comes from;
- recognized Swordsmanship persists across loops because the protagonist remembers what they have learned;
- none of this leaks teachers, curriculum, hidden Methods, hidden encounter phases or later-act story information.

**STORY READY**
