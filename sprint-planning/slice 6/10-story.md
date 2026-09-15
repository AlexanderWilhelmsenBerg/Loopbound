# Slice 6 — Story / Worldbuilding handoff

**Agent:** 10 — Story & Worldbuilding  
**Mode:** teacher-fiction readiness  
**Scope:** Slice 6 only — first teacher-raised Swordsmanship ceiling vertical slice  
**Planning PR:** #43  
**Branch:** `planning/slice-6-readiness`

## Reviewed repository state

Story review was performed against:

- `main = 7e24529b2a9e419218d2a1423d832b1bf587c8ef`
- PR #43 initial/current reviewed HEAD before this Story commit: `e5ccec2883f04174da161722e2c17232a2770801`
- latest reviewed Slice-5 implementation branch HEAD: `feature/slice-5-applied-skill-learning = 7e24529b2a9e419218d2a1423d832b1bf587c8ef`
- no Slice-5 implementation PR existed at the final pre-write refresh

The Slice-5 implementation branch therefore contained no implementation changes yet at the final pre-write refresh. This handoff is grounded in the accepted merged Slice-5 planning contract and current production canon, but Agent 00 must still recheck the actual accepted Slice-5 implementation before integration, as required by the Slice-6 workspace contract.

Reviewed Story/canon inputs include current `AGENTS.md`, `plan.md`, Slice-5 Story/Gameplay/UX/integration planning, `docs/story/acts/act-01-story-contract.md`, `docs/story/areas/act-01-gazetteer.md`, current Bellhollow/Hollow content, and the current sword drill/sentry fiction.

At final pre-write refresh, neither `sprint-planning/slice 6/20-gameplay.md` nor `sprint-planning/slice 6/30-ux.md` had landed. No cross-discipline contradiction can therefore be assessed against those Slice-6 specialist handoffs yet. Agent 00 must reconcile this Story contract against them once they exist.

---

# 1. Story decision in one sentence

The first real Swordsmanship teacher is **Serah Rook**, a Bellhollow watch/road-guard figure already present in the approved Act-1 teacher contract; after the protagonist reaches the genuine self-taught plateau, they may discover Serah's expertise by **watching her correct an ordinary village-watch drill**, earn her willingness to teach by **showing the self-taught form they have actually practiced**, and receive one narrow corrective lesson about **measure, recovery and returning to guard** that raises future learning potential without granting finished competence.

This is the smallest believable `need → source → instruction → renewed practice` story chain already supported by current canon.

No new NPC is required.

---

# 2. Teacher/source identity

## Serah Rook

Serah Rook is the canonical Slice-6 teacher/source.

This choice follows existing approved Story direction rather than inventing a trainer to satisfy a mechanic:

- `plan.md` already lists **Serah Rook** as Bellhollow's provisional footwork/Swordsmanship/guarding figure;
- the approved Act-1 Story contract gives Serah expertise in **footwork, safe weapon handling and road-guard combat**;
- that contract states that she teaches to **keep people alive rather than create duelists**;
- her expected standards are **drills, restraint and safe handling**;
- the Bellhollow gazetteer already establishes that **the watch drills** as part of ordinary village life and lists Serah among Bellhollow's people.

Slice 6 should therefore promote Serah from approved background/teacher-contract canon into one concrete authored interaction. It should not create a separate fencing master, mercenary veteran, retired knight, guild trainer or magical combat instructor.

## Ordinary Bellhollow role

Serah is not “the Swordsmanship trainer.”

Her ordinary role is with **Bellhollow's watch and road safety**. She helps keep the village roads, market approaches and local patrols safe and drills people who may actually need to hold a line, escort a cart, discourage bandits or survive long enough for help to arrive.

Her expertise is consequently practical rather than aristocratic:

- stable footing on bad ground;
- controlling distance;
- keeping a weapon between oneself and danger;
- recovering after a committed movement;
- not overreaching after a perceived opening;
- restraint around allies and civilians;
- staying alive when the other person is not cooperating.

This makes her credible for the protagonist's current need without implying that Bellhollow secretly contains a master dueling school.

## Why she understands Swordsmanship

Serah's knowledge comes from the work itself: drilling the watch, road-guard experience and keeping less-experienced people alive around weapons.

She does not need to be a legendary swordswoman. The protagonist has reached the limit of diagnosing their own elementary mistakes. A competent professional who routinely corrects other people's stance, balance, measure and recovery can provide exactly the external standard self-practice lacks.

That distinction matters. Slice 6 is not “find the strongest fighter.” It is “find someone who can see the mistake you have become too accustomed to seeing.”

## Why she does not volunteer instruction immediately

Serah does not walk around Bellhollow recruiting students.

She has ordinary obligations. The watch exists to protect roads and people, not to provide bespoke combat tutoring to anyone carrying a sword. She also has good reason to be cautious about encouraging an inexperienced young person toward violence.

Before the protagonist's self-taught plateau, there is no reason for Serah to identify them as someone who needs this specific correction. The protagonist likewise has no legitimate reason to know that Serah is the answer to a learning ceiling they have not yet experienced.

Even after discovery, Serah does not respond to “teach me to fight” as though accepting a shop purchase. Her interest is conditional on seeing that the protagonist has already practiced enough to have a real problem worth correcting and enough restraint to be safe to instruct.

---

# 3. Discovery / reveal boundary

## Before the plateau

Before the protagonist legitimately knows `Self-taught limit reached`, Slice 6 must not reveal Serah as a Swordsmanship source.

It remains permissible for Serah to exist visibly as part of Bellhollow life if current/future village presentation naturally includes the watch. What must remain hidden is the **progression interpretation**:

- no teacher marker;
- no “Swordsmanship instruction available” label;
- no Journal statement naming Serah as the next progression step;
- no Learning-panel hint naming her;
- no map icon indicating a trainer;
- no unexplained unlock that exposes her because a hidden numeric ceiling has been reached.

The protagonist may know “Serah works with the watch” before the plateau if ordinary village life establishes that. They do **not** yet know “Serah can solve the problem with my Swordsmanship learning.”

## Legitimate source discovery

The smallest canonical reveal is:

> **After the self-taught plateau is known, the protagonist observes Serah correcting an ordinary Bellhollow watch drill.**

The important observation is not that Serah can swing a sword. It is that she can **diagnose another person's mistake and explain why it matters**.

The protagonist has already learned through self-practice that more repetition is no longer exposing new broad technique. Watching Serah correct somebody else's overreach, balance or recovery lets them make a new inference:

> “She can see mistakes I no longer know how to see.”

That observation legitimately converts Serah from “person in the watch” into “possible source of instruction.”

This reveal should be authored as a small Bellhollow observation/conversation beat, not an omniscient UI transition.

## Why the watch drill is the right reveal

The gazetteer already says the watch drills as part of Bellhollow's ordinary life. Using that existing routine does several useful things at once:

- it makes Bellhollow feel like a community rather than a trainer menu;
- Serah is encountered doing her actual job;
- the protagonist learns about teaching by observation rather than through a magical quest marker;
- the reveal is grounded in the exact limitation the protagonist has experienced: lack of external correction;
- no new location, faction or long quest chain is required.

## Knowledge earned by discovery

After the observation, the protagonist may legitimately know:

- Serah has practical weapon-handling expertise;
- Serah can diagnose and correct faults in other people's technique;
- asking her for help is a plausible next step.

They do **not** yet know:

- that Serah will agree to teach;
- the mechanical size of any future ceiling raise;
- that a lesson guarantees progress;
- any broader curriculum tree;
- later teachers or tiers;
- any hidden Method;
- any hidden sentry behavior.

A truthful remembered fact may now be retained across loops: **Serah Rook may be able to correct my Swordsmanship.**

---

# 4. Prerequisite / demonstration fiction

Serah's prerequisite should be personal and immediate, not a fetch quest.

## Narrative prerequisite

The protagonist must have a real self-practice history and must be able to demonstrate it.

Story meaning:

> Serah will spend time correcting someone who has actually practiced enough to have stable habits worth correcting, but she will not encourage reckless enthusiasm or pretend that holding a scavenged sword makes somebody a student.

The protagonist therefore asks for help and **shows Serah the form they have been drilling**.

This demonstration is the smallest coherent gate.

It proves three things fictionally:

1. **Commitment:** the protagonist has genuinely put time into practice rather than asking for instant expertise.
2. **Existing foundation:** there is enough repeatable form for Serah to diagnose something concrete.
3. **Safety/restraint:** the protagonist can follow a controlled instruction without treating a village drill as a real fight.

Agent 20 owns the exact mechanical conditions used to prove those truths. Story does not prescribe a competence threshold, flag schema, duration or resource value here.

## Prerequisite unmet state

If the protagonist has discovered Serah as a possible source but has not demonstrated the required foundation, Serah's refusal should be practical rather than game-system language.

Story truth:

- she is willing to look, not automatically willing to teach;
- she wants to see how the protagonist actually handles the weapon;
- bravado, claims about impossible deaths or “I need my cap raised” mean nothing to her;
- she is protecting both the protagonist and the people around them from bad weapon habits.

The refusal should not imply hostility or distrust of the protagonist as a person. It is professional judgment.

## Prerequisite demonstrated state

Once the protagonist completes the controlled demonstration, Serah sees the specific problem:

> the protagonist has learned to initiate actions through repetition, but tends to treat the end of one movement as the beginning of the next instead of deliberately recovering balance, measure and guard.

That is exactly the kind of flaw self-training can normalize. Repetition made the movement familiar; without an external observer, familiarity also made the flaw harder to notice.

Serah now has a believable reason to teach one lesson.

## Not a quest chain

Do not require Serah to send the protagonist to:

- kill bandits;
- fetch a watch badge;
- rescue a villager;
- buy special equipment;
- prove loyalty through unrelated errands;
- complete a multi-stage reputation grind.

Those may be valid future Bellhollow stories. They are not needed to justify one corrective lesson.

---

# 5. Lesson fiction

## The lesson: “recover before you reach again”

The first lesson is a correction in **measure and recovery**.

Serah's core point is:

> A strike, step or parry is not finished when the blade reaches where you meant it to go. It is finished when you are balanced, guarded and able to choose again.

The protagonist's self-directed drill has taught repetition, basic handling and increasingly steady execution. It has not given them an external standard for the space **between** actions.

Serah makes the protagonist slow down and notice:

- where their weight ends after a committed movement;
- when their guard opens during recovery;
- how far they have moved relative to the other person;
- whether the next action is chosen or merely chained from momentum;
- how returning to a stable position creates more useful repetitions than simply repeating faster.

The fiction should feel almost disappointingly simple at first. That is desirable. Good instruction often makes a previously invisible mistake obvious.

## What is actually learned

The permanent learning outcome is not “Serah taught me better attacks.”

It is:

> **The protagonist acquires a new standard for judging their own practice.**

Before the lesson, self-practice can only repeat and vary what the protagonist already notices.

After the lesson, they can evaluate recovery, balance and measure during future practice. That new perspective makes previously exhausted practice productive again.

This cleanly explains a raised learning ceiling:

- the lesson changes what the protagonist can notice and correct;
- future lived practice is still required to embody the correction;
- no competence appears from nowhere when the conversation ends.

## Immediate post-lesson truth

Immediately after the lesson:

- the protagonist understands the correction;
- their capacity to learn from subsequent Swordsmanship practice has increased;
- their existing broad Swordsmanship competence is **unchanged**;
- the sentry is not automatically easier because of a newly granted finished technique;
- exact sentry Mastery is unchanged;
- no hidden combat Method is learned;
- no previous plateau practice is retroactively converted into skill.

A Story-safe internal realization is:

> “I can see the mistake now. Fixing it is going to take practice.”

That sentence is the heart of the Slice-6 fiction.

---

# 6. Method / curriculum decision

## Story decision: no new Method in Slice 6

The first Serah lesson does **not** need a new `ActionMethod` or named curriculum Method.

A pure increase in learning potential is the cleaner vertical slice.

Reasons:

- the lesson's essential narrative value is **correction**, not a new solution to a specific problem;
- the current `m_drill` and sentry `method_sword` already provide places where renewed practice can prove the lesson mattered;
- introducing a new named combat approach would blur the accepted distinction between **Skill** and **Method**;
- Slice 7 explicitly owns broader Method integration;
- a new Method here risks making the lesson read as “buy a move” rather than “learn how to practice better.”

Serah may use drills during the lesson, but those drills are instructional scene content, not necessarily a new persistent Method entity.

## Curriculum boundary

Story does not define a broader “Serah curriculum” in Slice 6.

The protagonist knows only that this lesson gave them a new way to judge and improve practice. They do not learn that Serah has three more tiers, a hidden advanced stance, a numbered course or a future progression tree.

If later design wants additional instruction from Serah, that must be separately authored and approved rather than implied by Slice 6.

---

# 7. Reset fiction

## What persists

Across loop reset, the protagonist retains:

- the memory that Serah is capable of useful Swordsmanship correction;
- the conceptual lesson about measure, recovery and returning to guard;
- any mechanically accepted permanent increase in Swordsmanship learning potential;
- the ability to apply that new standard during future practice.

Those are protagonist learning, so persistence is fictionally coherent.

## What resets

Serah resets with Bellhollow.

She does not remember:

- watching the protagonist's prior-loop demonstration;
- teaching the lesson;
- any prior conversation about looping;
- having praised, refused or corrected the protagonist before.

The watch drill and current-loop circumstances likewise reset normally.

## Must the lesson be repeated every loop?

**No.**

The mechanical benefit must not require repeating the lesson after its permanent learning outcome has been earned.

Requiring the protagonist to pay the same time/cost every loop for knowledge already retained would contradict the central Loopbound fantasy and the approved persistence model. The body resets; the learned standard does not.

The protagonist may still revisit Serah because she is a person in the world, but repeated physical attendance is not required to “reactivate” the ceiling raise.

## What repeated loops may streamline

The approved Act-1 teacher contract says later loops can streamline proof while teachers themselves remember nothing. That remains true for any current-loop social interaction with Serah.

However, the one permanent Slice-6 lesson itself is already learned. There is no need to recreate the original discovery→demonstration→lesson sequence merely to preserve its mechanical effect.

---

# 8. Serah after the permanent lesson

Once the protagonist has permanently learned this first correction, Serah remains Serah rather than becoming an exhausted progression button.

If the player revisits her in a later loop, Story truth is:

- Serah does not remember teaching them;
- the protagonist's posture/handling may now look more deliberate to her;
- she may acknowledge that they have clearly practiced;
- she may offer ordinary practical advice or brief conversation;
- she does **not** grant the same permanent lesson again;
- she does **not** stack another ceiling raise from identical instruction;
- she does **not** advertise an unauthored next tier.

A suitable tone is mild professional recognition rather than mystical déjà vu: she notices the protagonist is less raw than their apparent history suggests, but she does not infer the loop.

No infinite lesson-stacking fiction is authorized.

---

# 9. Knowledge boundaries after instruction

## Before source discovery

Legitimate knowledge:

- Swordsmanship is transferable technique;
- self-practice has stopped yielding broader progress;
- new instruction or insight is needed.

Not legitimate:

- Serah is the answer;
- Bellhollow definitely contains a teacher;
- any next ceiling value;
- any curriculum structure.

## After source discovery, before demonstration

Legitimate knowledge:

- Serah corrects weapon handling for the watch;
- she may be able to identify the protagonist's blind spot;
- asking/demonstrating is worth attempting.

Not legitimate:

- that she will teach;
- exact lesson effect;
- exact mechanical ceiling outcome;
- later curriculum tiers.

## After demonstration, before lesson completion

Legitimate knowledge:

- Serah has identified a concrete flaw in the protagonist's self-taught practice;
- she is willing to correct it.

The protagonist still has not gained finished competence.

## After lesson completion

Legitimate knowledge:

- self-practice had normalized a recovery/measure flaw;
- Serah taught an external standard for recognizing and correcting it;
- future Swordsmanship practice can now teach something new again;
- the protagonist must still practice to turn understanding into reliable competence.

Not legitimate:

- the full future Swordsmanship progression tree;
- a guaranteed maximum attainable competence;
- additional Serah lessons;
- other teachers;
- undiscovered Methods;
- hidden sentry behavior;
- broader magical/combat cosmology.

## Plateau wording after lesson

`Self-taught limit reached` was truthful before instruction.

After the lesson, that specific limitation is no longer the protagonist's current truth for the newly opened learning range. The remembered meaning becomes historical:

> “I had reached the limit of what I could correct alone. Serah showed me what I was missing.”

Story should not promise endless growth. The protagonist knows only that **this correction reopened productive practice now**.

---

# 10. Compatibility with current Act-1 story

## Bellhollow access

Current canon makes Bellhollow reachable before the sentry is solved once the amulet/reset progression permits it. That is ideal for this slice.

Serah instruction must not require sentry victory, Bandit Camp access, tower access or catastrophe knowledge.

The protagonist can therefore plateau on self-directed drill/sentry practice, go to Bellhollow, discover Serah's instructional value and return to renewed practice without converting the lesson into a main-story gate.

## Sentry / drill fiction

Current drill fiction already says:

> “Forms against a pine tree. The tree is winning, but less every loop.”

Slice-5 Story explicitly establishes that the adaptive drill can teach elementary transferable truths until the protagonist exhausts what they can diagnose/correct alone.

Serah's correction is a direct continuation of that fiction, not a retcon. The pine tree cannot tell the protagonist where their balance ends or whether a repeated motion has become a repeated mistake.

Current sentry fiction also supports the lesson. The sentry is materially better with a blade and exposes mistakes under pressure, but he does not explain them. Serah supplies the missing external diagnosis.

## Vane / Wren-Kestrel / catastrophe

The Serah chain is orthogonal to the deeper Act-1 mystery.

It does not reveal or require:

- Vane's failed-salvation theory;
- Wren/Kestrel's terminal-coupling state;
- the 36-hour rescue boundary;
- the catastrophe deadline;
- the tower's deeper magical purpose;
- the later prison/source-of-magic cosmology.

It must not accidentally become a mandatory rescue/catastrophe gate. It is capability progression that can make later routes easier, exactly as the Act-1 rhythm intends.

## Bellhollow as community

The interaction should occur because Serah is seen doing village work, not because the player enters a “Teachers” screen.

Bellhollow remains:

- Maren with patients;
- Poll with mechanisms;
- Sema teaching and preserving records;
- the watch drilling;
- markets, bells, livestock, chores and ordinary households.

Serah's lesson is one thread in that community, not its organizing UI metaphor.

---

# 11. Narrow content/text changes Story expects

Story authorizes only the smallest content additions needed to make this chain concrete.

## Required new authored beats

1. **Watch-drill observation / source reveal**
   - available only once the protagonist legitimately knows the self-taught Swordsmanship limit and has Bellhollow access;
   - shows Serah correcting a watch drill;
   - establishes only that she may be a useful source of correction.

2. **Controlled demonstration / request for instruction**
   - protagonist shows their practiced form;
   - Serah evaluates commitment, restraint and the specific self-taught flaw;
   - refusal/lock text, if prerequisites are unmet, is practical and diegetic.

3. **First corrective lesson**
   - Serah teaches measure/recovery/return-to-guard as a way of evaluating practice;
   - completion text makes clear the protagonist now sees what to work on but has not instantly become better at doing it.

4. **Post-lesson revisit variant**
   - acknowledges evident practice or offers ordinary advice;
   - gives no duplicate permanent lesson and promises no unauthored next tier.

## Existing content that does not need rewriting for Story coherence

No broad rewrite is required for:

- `act_train_swordplay / m_drill`;
- current sentry success dialogue;
- Vane content;
- Wren/Kestrel content;
- catastrophe knowledge;
- Bandit Camp/tower chain;
- Bellhollow's existing Maren/Poll/Sema instruction actions.

Those older Bellhollow instruction actions may be mechanically cruder than the new teacher-ceiling contract, but Slice 6 should not opportunistically redesign them. Their cleanup belongs to the owning future scope unless they directly break implementation acceptance.

## Journal use

A new full Journal quest entry is **not required** merely to expose Serah.

If implementation uses retained knowledge text, it must state only earned facts. A compact remembered fact such as “Serah Rook corrects the watch's weapon drills; she may see what I am missing” is Story-safe after observation.

Do not write a Journal entry that knows the lesson, ceiling raise or future curriculum before those events occur.

---

# 12. Required Story acceptance states

## A. Protagonist at self-taught plateau; teacher unknown

**Story truth:**

The protagonist knows further repetition is no longer improving broad Swordsmanship because they have exhausted what they can diagnose alone. They know new instruction or insight is needed. They do not know a teacher/source.

**Must not leak:** Serah, Bellhollow teacher marker, curriculum, next ceiling.

## B. Legitimate discovery of teacher/source

**Story truth:**

After reaching the plateau, the protagonist watches Serah correct an ordinary watch drill and recognizes that she can diagnose faults rather than merely perform well herself.

**New retained knowledge:** Serah may be able to help.

## C. Prerequisite unmet

**Story truth:**

Serah will not simply dispense instruction. She needs to see the protagonist's actual handling and enough controlled practice to judge it safely. Any refusal is framed as professional caution and lack of demonstrated foundation, not a numeric level gate.

## D. Prerequisite demonstrated

**Story truth:**

The protagonist shows their practiced form under controlled conditions. Serah sees a stable self-taught habit and identifies the flaw: actions are being chained before balance, guard and measure are properly recovered.

## E. Lesson completed

**Story truth:**

Serah teaches the protagonist how to judge the end of an action by recovery to a stable, guarded position rather than by whether the strike/step itself completed. The protagonist gains a new standard for self-correction.

## F. Competence unchanged immediately after lesson

**Story truth:**

The protagonist can now *see* a mistake they could not previously diagnose. They have not yet embodied the correction. No finished Swordsmanship competence is granted by conversation alone.

## G. Renewed practice later makes the lesson meaningful

**Story truth:**

Returning to drill or relevant lived sword practice now produces new learning because the protagonist is practicing with an additional observable standard: recovery, balance and measure. The change becomes skill through repetition after the lesson.

## H. Loop reset

**Story truth:**

Serah and the watch reset and remember nothing. The protagonist remembers Serah and the lesson. The raised learning potential, if Gameplay persists it, remains fictionally justified without retaking the lesson.

## I. Revisiting Serah after permanent lesson

**Story truth:**

Serah may notice competent habits, acknowledge practice or give ordinary advice. She does not remember the original lesson and cannot grant the same permanent benefit again.

## J. No teacher/curriculum leak before discovery

**Story truth:**

The UI/content may show Serah as an ordinary Bellhollow person only to the degree current village knowledge supports it. Nothing identifies her as the protagonist's progression source until the post-plateau watch-drill observation earns that inference.

## K. No infinite lesson-stacking fiction

**Story truth:**

This is one remembered correction. Rehearing identical words does not repeatedly expand the protagonist's learning potential. Future growth would require genuinely new authored instruction, which Slice 6 does not define.

---

# 13. Cross-discipline boundaries and unresolved findings

## Agent 20 owns

Story deliberately does not choose:

- exact numeric prerequisite thresholds;
- exact lesson time cost;
- resource cost, if any;
- exact persistent ceiling value after instruction;
- state/flag representation;
- idempotency implementation;
- test mechanics;
- balance of renewed learning.

Story requirement for those mechanics is only that they preserve the fiction above: real practice history, controlled demonstration, zero immediate competence, permanent non-stacking correction, and renewed learning only through new practice.

## Agent 30 owns

Story deliberately does not choose:

- exact screen hierarchy;
- button labels/layout;
- lock component presentation;
- responsive behavior;
- feedback component styling;
- how the Learning row visually transitions.

UX must nevertheless preserve the knowledge boundaries above and avoid trainer-shop presentation.

## Slice-6 Gameplay/UX handoffs not yet available

At the final pre-write refresh, `20-gameplay.md` and `30-ux.md` were not present on PR #43.

Therefore:

- no contradiction is currently identified;
- no mechanical or UX proposal from those agents is being silently overridden;
- Agent 00 must explicitly reconcile any later proposal that reveals Serah before plateau/source observation, requires repeated mechanical lesson purchase each loop, grants immediate competence, adds a new Method without Story/00 approval, or implies infinite Serah curriculum tiers.

## Slice-5 implementation dependency

The Slice-5 implementation branch still matched `main` at the latest review, so this Story handoff cannot verify the eventual concrete implementation of:

- the known Swordsmanship marker;
- plateau-state exposure;
- no-overflow behavior;
- actual Learning UI state;
- persistent ceiling storage.

Those remain inherited accepted contracts until implementation exists. Agent 00 must refresh against the accepted Slice-5 implementation before declaring Slice 6 implementation-ready.

---

# 14. Story guardrails for implementation

Agent 40 should not have to invent narrative answers if this handoff is followed.

The implementation must preserve these non-negotiable Story truths:

- teacher is **Serah Rook**;
- she is encountered as Bellhollow watch/road-guard community life, not a trainer-menu NPC;
- teacher/source relevance is learned **after** the genuine self-taught plateau by observing her correct the watch;
- access requires a small controlled demonstration of practiced handling, not a long unrelated quest;
- lesson teaches **measure, recovery and returning to guard as an external standard for self-correction**;
- lesson raises capacity for future learning, not finished competence;
- no new Method is Story-required in Slice 6;
- new practice after the lesson is what creates further competence;
- protagonist retains the lesson across resets; Serah does not remember it;
- the permanent lesson does not need to be repeated each loop;
- revisiting Serah does not stack the same lesson or advertise unauthored future tiers;
- no catastrophe, Vane, Wren/Kestrel, bandit or tower reveal is coupled to this lesson;
- no hidden sentry behavior or Method is leaked by instruction.

---

# 15. Readiness verdict

The Story side of Slice 6 has a coherent minimal vertical slice using existing canon, with no new NPC and no broader curriculum system required.

The key fiction is deliberately modest: self-practice taught the protagonist how to repeat; Serah teaches them **what to notice between repetitions**. That creates a believable reason instruction can raise learning potential while leaving actual competence to future lived practice.

No Story blocker remains inside Agent 10 ownership.

Cross-discipline integration remains contingent on Agent 20 and Agent 30 handoffs and the required refresh against the eventual accepted Slice-5 implementation.

**STORY READY**
