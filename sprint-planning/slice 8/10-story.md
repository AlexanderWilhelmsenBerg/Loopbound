# Slice 8 — Agent 10 Story & Worldbuilding handoff

## Reviewed repository state

This Story handoff was finalized against Forgejo repository state, not remembered chat state.

- Repository: `alexander/Loopbound`
- Reviewed `main`: `def85e6c9880335b310747d2098bbd22d0c821df`
- Shared Slice-8 planning PR: Forgejo PR #7 — **Plan Slice 8 Health**
- Slice-8 planning PR HEAD reviewed immediately before this handoff commit: `bffca49ae1196cf87f39d866fafb621d46e9fe42`
- Active Slice-7 implementation PR: Forgejo PR #6 — **Implement Slice 7 Method integration**
- Latest Slice-7 implementation HEAD reviewed immediately before finalizing: `680dd10943a9d51c4f3470e475cd8d470284261c`
- Slice-7 implementation state at that exact HEAD: active and not independently accepted yet. The branch now includes generic `discoveredIf` / `methodDiscovered` model, validation and engine work, the west-sentry `method_slip_past` discovery gate, Serah's quiet-footwork source content, Method-choice UI work, and active Method identity handling. It remains active and not independently accepted, so this is implementation evidence rather than final accepted truth.
- Slice 6 implementation is accepted and merged.
- Slice 7 planning is complete and merged.

Also reviewed:

- current `AGENTS.md`;
- `CONTENT_AUTHORING.md`;
- `CI_CHECKS.md`;
- `plan.md`;
- `docs/gameplay/survival.md`;
- `docs/story/acts/act-01-story-contract.md`;
- `docs/story/acts/act-01-the-hollow.md`;
- current Hollow / west-sentry authored content;
- current first-death and loop-reset narration;
- current Bellhollow / Maren content;
- current `ActionMethod`, Method visibility and action execution seams;
- current loop settlement/reset behavior;
- merged Slice-7 Story, Gameplay, UX and integration contracts;
- the current in-progress Slice-7 implementation.

At final Story review, neither `sprint-planning/slice 8/20-gameplay.md` nor `sprint-planning/slice 8/30-ux.md` existed on the shared planning branch yet. There was therefore no landed Slice-8 specialist contradiction to reconcile in this pass. Agent 00 must perform that reconciliation after both arrive.

---

## 1. Story decision

Slice 8 introduces **Health only** as the first visible physical Survival truth.

The Story contract is:

> **The body can be damaged, exhausted and killed inside a loop. The reset returns that body whole. Legitimate understanding earned before death remains.**

Health must make danger real without turning Loopbound into a wound simulator.

Health is not a new metaphysical substance, magical aura, soul meter or lore object. It is the game's compressed representation of the protagonist's **current-loop bodily condition**.

The protagonist does not need to discover that they have a body. The player may discover that the game now tracks physical danger; that is a UI disclosure, not Story Knowledge.

---

# 2. Health fiction

## What Health means

Health represents the protagonist's current ability to keep functioning after physical harm.

It may summarize ordinary consequences such as:

- being struck;
- being cut or battered;
- being winded or shaken;
- cumulative physical punishment;
- the body's decreasing ability to continue safely.

Slice 8 must not model named anatomical wounds, wound slots, fractures, organs, blood volume, permanent scars or medical diagnosis.

A Health decrease says:

> **That hurt, and this body is now closer to failing.**

It does not say exactly which tissue was damaged.

## Surviving while injured

Above fatal Health, the protagonist is hurt but still capable of choosing what to do next.

Story does not require generic injury debuffs, limping states, disability tags or special wounded dialogue trees in Slice 8. Agent 20 may define the Health rules, but Story does not authorize a second hidden injury-status system beside Health.

An injured protagonist can truthfully think:

> **I can keep going, but I cannot pretend that did nothing.**

The important route decision is whether to continue while carrying current-loop physical risk or spend time recovering.

---

# 3. West sentry — first physical danger lesson

## What danger the sentry represents

The west sentry is the correct first visible Health proof because he is already grounded in Act 1 fiction:

- he is an ordinary competent human assigned to guard a route;
- the protagonist needs to get past him;
- with a sword he is far more capable than the protagonist early on;
- the existing fight is deliberately long enough that the protagonist can die before solving it;
- repeated lived engagement already supports practice and familiarity.

He is not a supernatural execution device and he is not a boss chosen by destiny.

His danger is simple and legible:

> **A more experienced armed person can physically kill you if you stay in the fight beyond what this body can survive.**

That is enough.

## What the protagonist understands when hurt

Taking sentry damage may teach only what the protagonist actually lives through.

They may understand, when supported by existing learning mechanics:

- that the sentry is genuinely dangerous;
- that a particular exchange was mistimed;
- that he repeats a motion or habit they actually observed;
- that their own execution needs improvement;
- that remaining exposed for longer carries more physical cost.

Being hurt does **not** reveal:

- a future sentry phase;
- an attack not yet observed;
- a weakness not yet experienced;
- `method_slip_past`;
- any other hidden Method;
- how many Methods exist;
- Serah's quiet-footwork lesson;
- unknown patrol intelligence;
- omniscient enemy statistics.

Pain is evidence that the current approach is dangerous. It is not clairvoyance.

---

# 4. Death fiction

## What death means

At exhausted Health, the protagonist's current body can no longer survive the physical situation.

For Slice 8, death should be narrated plainly and briefly:

- the current physical attempt ends;
- the body dies;
- the loop ends through the existing death/reset structure.

Do not add gore or anatomical detail to prove that death is serious.

The emotional truth should be:

> **This mattered. It killed me. And the loop still gives me another attempt.**

Death remains normal within Loopbound's structure, not a catastrophic permanent punishment.

## Death is not the teacher

The current game sometimes uses broad shorthand such as:

> “Every death is practice.”

Slice 8 needs a more exact Story rule:

> **Every meaningful attempt can teach. Death only determines that this attempt is over.**

Persistent learning must come from lived experience before the fatal moment.

A protagonist who spends time actually fighting may have learned before dying.

A protagonist who intentionally dies without meaningful exposure, practice, discovery or observation gains nothing merely because death occurred.

This distinction is required so the fiction does not make suicide a lore shortcut.

---

# 5. Reset fiction

## Physical reset

At the start of the next loop:

- the protagonist returns to the normal bodily baseline associated with the loop start;
- Health is full;
- current-loop injuries are gone;
- pain and physical damage from the prior loop are gone;
- no scar remains;
- no disability remains;
- no wound debuff remains;
- no permanent max-Health loss remains.

There is no ordinary permanent Health-max progression in Slice 8.

The physical body is reset with the world.

The existing first-death narration already supports the core truth:

> the protagonist wakes at the moment the amulet first bound, in the same night and circumstances, but retains the experience of what happened.

Slice 8 does not need new cosmology to explain this. The accepted loop/reset premise is enough.

## What persists

The following remain independent persistent systems and survive only according to their existing rules:

- Knowledge;
- Skill;
- exact Mastery;
- broad Mastery;
- legitimate discoveries and story flags intended to persist;
- other already-approved persistent progression.

Their persistence does not mean the body retained a wound or physical mutation.

The clean Story distinction is:

> **The body returns. The remembered understanding does not rewind with it.**

The current poetic line “Your body forgets. Your hands don't.” remains compatible if “hands” is understood as retained practiced execution, not altered anatomy.

---

# 6. Recovery fiction

## Slice-8 recovery source

The reviewed repository contains:

- no shipped `Rest` action;
- no shipped `Treat` action;
- no bandage resource;
- no Health potion resource;
- Maren and ordinary herbs, but no current authored Health-treatment mechanic.

Therefore Slice 8 should **not** manufacture a broad treatment economy simply to satisfy recovery.

The smallest truthful Story recovery source is one deliberate mundane action:

> **Rest and tend yourself.**

Exact label may be adjusted for UI grammar, but the fiction is settled.

It means the protagonist deliberately stops, gets somewhere reasonably safe, steadies themselves and tends ordinary minor hurts using commonplace means.

It is **not**:

- magical regeneration;
- wounds vanishing because time passed;
- sleeping for a moment and becoming perfectly healthy;
- a hidden Life-magic effect;
- a Herbalism lesson;
- a potion;
- a hospital visit;
- Maren automatically solving every injury.

Agent 20 owns:

- time cost;
- Health restored;
- availability;
- whether location safety constrains use;
- any mechanical limits.

Story requires only that recovery be **deliberate, time-consuming and mundane**.

It should feel like choosing to spend part of the loop budget recovering instead of advancing the route.

## Recovery scale

Story supports Rest/self-care as a **modest** recovery source.

It may plausibly recover from being shaken, winded and minor accumulated harm. It must not imply that a few minutes of sitting closes a catastrophic wound.

If Agent 20 determines that Slice 8 mechanically requires a stronger recovery source than modest Rest can truthfully support, that becomes an explicit Story/Gameplay dependency for Agent 00. The next smallest existing-world candidate is mundane current-loop treatment in Bellhollow, with Maren as an already-established practical healer/herbalist context, but **that treatment action is not required by this Story handoff** and must not be pulled forward unless the gameplay route genuinely needs it.

No new healer faction, clinic infrastructure, Life-magic tree or Herbalism progression is authorized.

---

# 7. Productive dangerous failure

## Story truth

A dangerous attempt may legitimately leave persistent learning even when the protagonist dies.

The fiction is:

> **I died, but I remember the part I actually lived through.**

That remembered experience may support persistent rewards that the existing mechanics legitimately granted before death, including:

- observed Knowledge;
- qualifying Skill practice;
- exact Mastery;
- broad Mastery;
- other already-approved persistent progress.

The physical attempt itself still failed.

The sentry returns next loop.

The protagonist's wounds disappear.

The route must be attempted again unless another existing persistent system legitimately changed what they know or can do.

## Exposure boundary

The protagonist can retain only what they had meaningful exposure to.

Examples:

- fighting for several minutes can teach timing and execution that actually occurred;
- seeing a repeated guard motion can support knowledge of that motion if the current authored mechanic awards it;
- practicing swordplay can improve qualifying Swordsmanship practice when the current Method relationship allows it;
- dying immediately cannot teach the entire encounter;
- repeating an already-understood fatal mistake does not automatically create new Story Knowledge.

This is the Story boundary behind diminishing productive failure.

---

# 8. Fatal sentry attempt — retained-learning boundary

After dying during the west-sentry encounter, the protagonist may retain **only** persistent rewards legitimately awarded by the actual mechanics before death.

For the current authored sword route, this can include the existing forms of lived practice/familiarity that qualify while the fight is happening.

It must never grant merely because the protagonist died:

- `poi_hollow_west_watch`;
- `topic_bandit_movements`;
- `method_slip_past`;
- quiet footwork / `skill_shadowstep_known`;
- a hidden future Method;
- every sentry attack;
- future sentry phases;
- arbitrary Swordsmanship insight outside the authored Skill-practice relationship;
- completion rewards that require actually completing the action.

The strongest Story framing is:

> **The sentry killed this body. The exchanges before the killing still happened to me.**

That makes productive failure legible without saying death itself generated knowledge.

---

# 9. Slice-7 Method compatibility

Slice 7 establishes that Method existence, Method discovery and Method availability are separate truths.

Health must not reopen that decision.

For `method_slip_past`:

- sentry-specific discovery remains tied to the exact western-watch Knowledge contract;
- quiet footwork remains a separate persistent capability source;
- injury does not reveal the Method;
- losing Health does not reveal the Method;
- nearly dying does not reveal the Method;
- dying does not reveal the Method;
- sentry exact Mastery does not imply that the Method exists;
- being “fully familiar” with the sentry does not reveal every possible approach.

A player can become very familiar with fighting the sentry and still not know that **Slip past him** is an authored possibility if the required discovery has not occurred.

Likewise, knowing quiet footwork does not reveal a sentry timing window the protagonist never observed.

The current in-progress Slice-7 implementation HEAD already introduces generic discovery support, but it has not yet completed independent acceptance. Agent 00 must re-check Slice 8 against the final accepted Slice-7 implementation before implementation readiness.

---

# 10. NPC and world memory

NPCs remain ordinary reset-world people.

They do not remember:

- injuring the protagonist last loop;
- treating the protagonist last loop;
- seeing the protagonist limping last loop;
- killing the protagonist last loop;
- the protagonist's previous-loop route.

The physical world also returns to its normal loop-start state.

The protagonist alone carries the approved persistent learning.

## Current-loop acknowledgement

Slice 8 does **not** require a combinatorial injured/not-injured dialogue tree.

NPC dialogue should not branch everywhere merely because Health is below full.

If a future authored treatment interaction requires acknowledging current injury, one short current-loop contextual acknowledgement is sufficient.

For the minimal Rest/self-care recovery chosen here, no new NPC injury dialogue is required.

---

# 11. Health knowledge versus UI disclosure

Health itself needs **no fictional discovery event**.

The protagonist has always had a body and can always feel when they have been hurt.

If Agent 30 progressively reveals the Health display only when credible danger becomes relevant, Story interprets that as:

- **UI disclosure:** the game begins showing a tracked value because the information now matters to player decisions;
- **not Story discovery:** the protagonist has not suddenly discovered mortality, anatomy or a magical Health essence.

Therefore Slice 8 should not create:

- `health_known`;
- a “discovered Health” journal entry;
- a tutorial NPC explaining that the protagonist has Health;
- lore saying the amulet created a Health meter;
- a persistent flag merely to justify rendering the HUD.

A tutorial line may explain the interface in player-facing language if UX needs it, but it must not masquerade as world lore.

---

# 12. Recovery and death tone

Health should make early physical danger serious without becoming gruesome or punitive.

Use restrained language:

- “hurt”;
- “badly hurt”;
- “you cannot take much more”;
- “the sentry kills you”;
- “you wake whole again.”

Avoid:

- anatomical wound detail;
- lingering body horror;
- permanent mutilation;
- moralizing the player for dying;
- treating ordinary loop death as a rare catastrophic failure.

Recovery should feel practical and costly in time, not miraculous.

Death should feel consequential in the current loop and ordinary in the larger time-loop structure.

---

# 13. Required narrow content changes

Story requires only a small amount of new or revised authored text for Slice 8.

## A. Sentry damage / injury feedback

Add generic sentry-facing physical-risk copy sufficient to communicate:

- the protagonist was actually hurt;
- the body is closer to failing;
- the encounter remains understandable without wound anatomy.

This can be log/notable feedback rather than a dialogue tree.

## B. Fatal sentry wording

The current long-fight failure headline says:

> “The Hollow sentry kills you — but not before teaching you more of the fight.”

The idea is correct, but Slice 8 should make the causal boundary sharper.

Preferred Story meaning:

> **The Hollow sentry kills you. You remember every exchange that came before the end.**

Equivalent wording is acceptable if it clearly attributes retained learning to lived combat rather than death itself.

## C. Generic loop-summary wording

The current generic line:

> “Every death is practice. You remember everything.”

is too broad for the Slice-8 productive-failure boundary.

Replace its Story meaning with:

> **Every meaningful attempt can teach. You remember what you lived.**

Equivalent wording may be used, but the summary must not imply that choosing death is itself a progression action.

The later poetic line:

> “Your body forgets. Your hands don't.”

may remain.

## D. Deliberate recovery copy

Author one narrow mundane recovery verb whose Story meaning is **Rest and tend yourself**.

No treatment inventory, healer chain or medical progression is required.

## E. Reset feedback

When Health exists, next-loop presentation must make it clear that the protagonist begins physically whole again.

This can be communicated through restored Health plus existing reset narration. No new lore scene is required.

---

# 14. Explicit non-reveals

Slice 8 must not reveal or imply through Health, injury, recovery or death:

- `method_slip_past`;
- any other undiscovered Method;
- total Method count;
- quiet-footwork acquisition before legitimate discovery;
- hidden sentry phases or moves;
- unknown enemy weaknesses;
- precise unobserved patrol timings;
- future Act-2/Act-3 healing systems;
- Life-magic healing;
- a Herbalism curriculum;
- hidden max-Health progression;
- permanent injury state;
- an amulet-based passive healing field;
- supernatural regeneration during ordinary time.

---

# 15. Required Story acceptance cases

## Fresh loop

Story truth:

- the protagonist begins physically whole;
- Health is at full baseline;
- prior-loop injuries, pain and bodily damage do not remain;
- prior legitimate Knowledge/Skill/Mastery may remain.

## First sentry damage

Story truth:

- the protagonist understands that a real armed opponent has hurt them;
- danger is physical and potentially fatal;
- only actually observed/earned information can persist;
- no hidden Method or future enemy information is granted.

## Surviving injured

Story truth:

- the protagonist remains able to make route decisions;
- injury is current-loop bodily state;
- Story does not create a second permanent injury progression layer.

## Recovery

Story truth:

- recovery is deliberate;
- recovery costs time because the protagonist chooses to stop and tend themselves;
- no always-on regeneration is implied;
- complete restoration is not promised by a brief rest.

## Fatal attempt

Story truth:

- the current body dies;
- the physical attempt ends;
- only legitimate learning already earned before death may persist;
- death itself grants nothing.

## Reset after fatal attempt

Story truth:

- the body returns whole;
- Health returns to full baseline;
- learned understanding remains according to existing persistence rules;
- the sentry, NPCs and physical world do not remember the previous loop.

## Repeated sentry attempt

Story truth:

- prior legitimate knowledge and practice may make the protagonist better;
- previous wounds do not carry forward;
- the sentry remains an ordinary reset-world person meeting this version of the protagonist for the first time.

---

# 16. Slice-9 exclusions

Slice 8 is Health only.

Do not author or explain:

- Hydration;
- Satiety;
- thirst;
- hunger;
- starvation;
- dehydration;
- food needed for recovery;
- water needed for recovery;
- routine meal/drink management;
- exertion-driven Survival drain;
- a “three meters” Survival tutorial.

Those belong to Slice 9.

Health text should be written so Slice 9 can add those pressures later without retconning Slice 8.

---

# 17. Explicit broader exclusions

This handoff does not authorize:

- persistent wounds;
- scars;
- disabilities;
- injury debuffs that survive reset;
- permanent max-Health progression;
- body upgrades;
- new healer factions;
- hospital infrastructure;
- broad medical simulation;
- Life-magic healing systems;
- Herbalism progression;
- a potion economy;
- new sentry phases;
- new Methods;
- Method discovery changes;
- catastrophe timing changes.

---

# 18. Cross-discipline boundaries

## Agent 20 owns

- Health maximum and numeric scale;
- sentry damage numbers/rate/staging;
- exactly when Health reaches zero;
- recovery amount;
- recovery time cost;
- mechanical availability and limits of Rest/self-care;
- any balance interaction with action timing and Mastery.

Story does not prescribe those numbers.

## Agent 30 owns

- Health HUD placement;
- progressive disclosure timing;
- damage feedback treatment;
- low-Health warnings;
- recovery affordance layout;
- accessibility;
- mobile/desktop presentation.

Story only requires that UI disclosure not be misrepresented as character discovery.

## Agent 00 owns

- final reconciliation after `20-gameplay.md` and `30-ux.md` land;
- final reconciliation against the independently accepted Slice-7 implementation;
- resolution of any conflict where Gameplay requires a stronger treatment source than the modest Rest/self-care fiction approved here.

---

# 19. Unresolved dependencies

1. **Slice-7 implementation acceptance is still outstanding.**  
   Reviewed HEAD `680dd10943a9d51c4f3470e475cd8d470284261c` is active, not independently accepted. Slice-8 final implementation readiness remains blocked until the actual accepted Slice-7 Method behavior is refreshed and reconciled.

2. **Slice-8 Gameplay handoff was not yet present at Story finalization.**  
   Agent 20 must confirm that one modest deliberate Rest/self-care recovery source is mechanically sufficient for the Slice-8 route. If Gameplay requires stronger recovery, return the fiction dependency to Story/Agent 00 rather than silently inventing a potion or healer system.

3. **Slice-8 UX handoff was not yet present at Story finalization.**  
   Agent 30 must ensure Health disclosure does not imply a fictional Health discovery and must not leak Methods through damage/death presentation.

4. **Current generic death-summary shorthand needs tightening.**  
   “Every death is practice” conflicts with the explicit productive-failure boundary if read literally. Slice 8 implementation should revise the wording while preserving the central fantasy that lived experience persists.

5. **The west sentry's exact social identity remains intentionally unresolved in Act-1 canon.**  
   Slice 8 does not need to solve whether he is a mercenary, retainer or specialist bandit. Health fiction must remain neutral enough to support the later Story decision.

None of these prevent the Story discipline from being implementation-planning ready. They are explicit integration dependencies, not missing Story decisions.

---

# Story readiness verdict

The Story contract is coherent at the reviewed repository state.

It defines:

- injury without wound simulation;
- real but restrained physical danger;
- death at exhausted Health;
- complete bodily reset next loop;
- one deliberately narrow mundane recovery fiction;
- productive failure without rewarding death itself;
- exact retained-learning limits;
- ordinary NPC/world reset behavior;
- UI disclosure versus Story Knowledge;
- Slice-7 Method non-reveal boundaries;
- required narrow content changes;
- Slice-9 and broader exclusions.

Final Slice-8 implementation readiness still requires Agent 20 + Agent 30 integration and reconciliation against the independently accepted Slice-7 implementation.

**STORY READY**
