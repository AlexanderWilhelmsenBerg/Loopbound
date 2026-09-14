# Loopbound Expansion Plan

## Purpose

This is the canonical development brief for Loopbound's opening chapter and the progression systems that must carry into the larger game.

The central fantasy remains:

> **Every death teaches the player something.**

Repeated loops should transform uncertainty into knowledge, knowledge into planning, and planning into mastery. The current Act 1 implementation contract keeps the **fixed 48 in-loop hour catastrophe deadline** as the baseline world-state clock. Ordinary progression does **not** make the apocalypse wait: Skills, Mastery, Knowledge, Methods and route planning reclaim time by making solved work cheaper. A later story intervention may move the catastrophe only when Story and Gameplay explicitly establish that the protagonist changed the physical cause of failure; such a deadline change is a discrete world-state consequence, not a stat, Survival or level-up reward. PR #33 does not authorize per-loop random deadline variation.

The current repository state still outranks this document when describing what is already implemented. This plan defines the intended player experience and the order of future work from the post-PR-28 baseline.

## Detailed act briefs

`docs/story/acts/` contains the author-facing narrative brief for each approved act. `plan.md` keeps the cross-discipline overview and implementation sequencing; the act briefs expand that direction into areas, people, character texture, reveal order, repeated-loop evolution and protected mysteries.

Current detailed briefs:

- `docs/story/acts/act-01-the-hollow.md`;
- `docs/story/acts/act-02-the-schools-and-the-prison.md`;
- `docs/story/acts/act-03-arenthia-and-the-source-of-magic.md`.

Detailed gameplay contracts now live under `docs/gameplay/`:

- `skill.md` — the hidden prerequisite graph, learning ceilings, persistent curricula, Skill math, Act gates and old-area reinterpretation;
- `survival.md` — Health/Hydration/Satiety, combat and hazard damage, supplies, recovery, productive death and persistence presentation;
- `magic.md` — lifetime-scale magical education, lethal looper training, the seven schools, school discovery/admission journeys and school-specific risks;
- `combined_Task.md` — Compound Actions, Routine Compression, unlock requirements, believable multitasking, preserved costs/risks and finite routine familiarity.

These documents expand the mechanics summarized in this plan. They are design contracts, not claims that the systems are already implemented.

Loopbound is currently expected to span roughly **5–8 acts**, but Acts 4–8 are deliberately not filled with invented canon yet. `docs/story/acts/ACT_TEMPLATE.md` defines the structure future approved acts should use.

---

# 1. Approved product direction

## 1.1 The Hollow is the tutorial laboratory

The Hollow is not disposable onboarding. It is the first compact sandbox where the player learns the rules of the world and the Groundhog Day structure by repeating the same place across several loops.

The player should not substantially solve the Hollow in one pass. The area should teach:

- death/reset and what persists;
- exploration and persistent discovery;
- search versus gathering/execution;
- action-specific mastery;
- slower broad skill growth;
- self-taught learning plateaus and the value of teachers;
- survival pressure as the player begins living longer;
- route planning;
- multiple methods for one obstacle;
- how a solved early region becomes a cheap launch sequence for farther goals.

The west sentry is the Hollow's main graduation wall. Several failed attempts are expected on a normal combat route. That is a feature, not a balance defect.

As repeated execution becomes solved, Loopbound should also compress routine work. `docs/gameplay/combined_Task.md` defines how mastered atomic actions become Compound Actions and larger Routines. Compression is earned through persistent knowledge, Skills, Methods, exact Mastery and route familiarity; it preserves physical costs and risks while removing redundant travel/setup and enabling believable multitasking. A mature protagonist should not need the player to manually click every solved provisioning step forever. This compression eventually applies to whole solved early-act routes as well: a later-game protagonist may execute a highly familiar rescue sequence as one combined high-level action, but the underlying physical rescue still happens in that loop and the original areas/actions remain available for manual play.

## 1.2 Saving Wren/Kestrel is the Act 1 goal

Act 1 is emotionally about rescuing the protagonist's best friend.

> **Act 1 asks: How do I save Wren/Kestrel?**

That is not the final goal of Loopbound.

The approved Story direction is now more specific:

- **Aldous Vane is fundamentally a kind man who has crossed into “the ends justify the means.”** Bellhollow's memories of his generosity and healing are true. He believes he is preventing a catastrophe large enough to justify an atrocity.
- **Vane is being manipulated by an ancient imprisoned entity of unknown origin.** The entity gives him useful truths, working magical techniques and a persuasive but deliberately incomplete model of the world's failing mana/ley structure. It should not read as an obvious devil whispering cartoonishly evil instructions.
- **Wren/Kestrel is a viable living anchor, not a chosen one.** Their magical pattern is unusually compatible with the local working, but they are not unique, prophesied or secretly cosmologically central. Vane selects them because they fit the requirement and can be acquired in time.
- **Vane's ritual is based on real symptoms and produces real local effects, but it weakens an ancient planetary prison.** He believes he is relieving a dangerous blockage or stabilizing magical flow. In reality he is helping break one of the bindings holding the entity inside the planet.
- **The sacrifice accelerates the catastrophe.** If Vane completes the working, the imprisoned entity escapes earlier and the world is destroyed sooner.
- **Wren/Kestrel has an earlier local deadline than the apocalypse.** If the protagonist does not reach them in time, they die before the current world-state catastrophe. Their rescue is therefore a recurring early-loop obligation, not merely an end-of-Act cutscene.
- **Rescuing Wren/Kestrel matters materially.** Preventing the ritual stops that acceleration and therefore buys a much larger amount of usable loop time, but the underlying prison is still failing and the world still ends later.

The rescue is therefore both emotionally real and strategically transformative. It does not solve the apocalypse; it changes the conditions under which the protagonist can investigate it.

> **Later Acts ask: What was Vane actually disturbing, what is imprisoned beneath the world, and how can the catastrophe truly be delayed or prevented?**

Do not collapse Vane into either “secretly evil” or “innocent puppet.” He is manipulated, but he remains morally responsible for deciding that sacrificing a child is acceptable if enough other lives might be saved.

## 1.3 Progress farther by reclaiming and earning time

Later regions should demand more travel, preparation, investigation and execution time than earlier ones.

Most progression still reaches them because earlier problems become cheaper:

- known routes replace wandering;
- mastered actions replace slow attempts;
- teachers raise learning ceilings;
- broader skills improve unfamiliar actions;
- magic opens shortcuts and alternate methods;
- equipment removes preparation bottlenecks;
- solved hazards stop consuming large parts of the loop.

The player cannot grind ordinary stats to make the apocalypse wait. Skill and mastery should generally reduce time cost rather than extend the loop.

The baseline Act 1 catastrophe remains the existing **fixed 48-hour** world-state deadline. The protagonist's *knowledge* of that deadline is not fixed at omniscient precision: before witnessing/evidence, the HUD shows ordinary world time only; after witnessing it can record only what the protagonist can reasonably remember; later evidence may justify greater precision. Hidden timing must never leak through colours, bars or warning states.

If a later approved story victory changes the physical cause of the catastrophe, that can establish a different world-state deadline. The exact amount and whether Act 1 itself changes the deadline are **not** part of the Skill, Mastery or Survival contract and must be explicitly approved by Story + Gameplay before implementation. Such a change is a causal story victory, never a grindable extension.

## 1.4 Later Acts compress earlier Acts; they do not replace them

Acts describe how far the protagonist can reliably progress through a loop, not alternate starting chapters. Unless a future explicitly approved story change moves the loop anchor, every reset returns the protagonist to the same early chronology.

That means:

- an Act 2-capable protagonist still begins with Wren/Kestrel kidnapped and must rescue them again before their local deadline to recreate the post-Act-1 world state and its longer catastrophe window;
- an Act 3-capable protagonist still has to recreate the important Act 1 and Act 2 causal victories before they can use the time those victories buy;
- persistent knowledge, Skill, Mastery, Methods, equipment plans and route familiarity make those repeated obligations progressively cheaper;
- sufficiently solved sequences may unlock Compound Actions/Routines that execute many known steps as one planned action, including eventually a high-level **Rescue Wren/Kestrel** sequence;
- compression never means the physical event became permanently complete. Costs, prerequisites, risks and current-loop consequences still occur unless the fiction and mechanics explicitly remove them;
- the player may always revisit and manually play earlier areas/routes when they want to investigate, train, pursue another method, interact with people, or exploit newly learned capabilities.

The intended long-term feeling is not “I start in Act 3 now.” It is “I can solve the first two Acts so efficiently that Act 3 now fits inside the same life.”

---

# 2. Canonical progression vocabulary

Keep the player-facing concepts mechanically distinct without turning them into separate management dashboards.

1. **Discovery** — what the protagonist knows exists: places, people, routes, resources, hazards and opportunities.
2. **Skill** — broad, transferable competence: what the protagonist generally knows how to do.
3. **Mastery** — narrow familiarity and execution efficiency for an exact action, route, routine or encounter.
4. **Method** — one particular known way to solve a problem.
5. **Survival** — loop-local physical state and expedition pressure: Health, Hydration and Satiety.

**Knowledge** is the remembered facts, concepts, clues and theories that support Discovery, Methods and story inference. It remains important, but it does not need another top-level progression dashboard. Magical **Aptitudes** also remain their existing separate progression domain rather than being folded into mundane Skills.

A useful rule is:

> Discovery tells you what exists. Skill tells you what you broadly know how to do. Mastery tells you how efficiently you execute this familiar thing. Method tells you which solution you are using. Survival tells you what this body can still sustain this loop.

The currently shipped task/group Mastery system is **not** the future general Skills system. Exact task Mastery remains useful. Existing broad Mastery groups may continue to supply their current familiarity/transfer modifiers until deliberately migrated or retired, but they must not be renamed or treated as Skill progression. No historical task/group Mastery is converted into Skill competence unless Agent 20 later approves an explicit conversion rule.

Player-facing terminology must follow the same distinction. The current screen labelled **Skills** shows Mastery and must be renamed accordingly before formal mundane Skills ship.

---

# 3. Learning model: broad skill vs exact mastery

`docs/gameplay/skill.md` is the detailed mechanics contract for the Skill tree, learning math, hidden prerequisite graph, multi-loop curricula, teacher/book access, Act gates and old-area reinterpretation. The summary below remains the cross-discipline rule.

Meaningful Skills are **persistent multi-loop learning projects**, not single lessons or purchases. A typical chain is: need → discover source → satisfy prerequisites → earn access → instruction → practice → demonstration → competence → plateau → better source. Some later Skills require specific magical Aptitudes or formal school access before the protagonist can even formulate the discipline.

## 3.1 General skills grow slowly and transfer

General skills are broad capabilities such as Swordsmanship, Tracking, First Aid, Woodcraft or Bartering.

Using a related action can improve the relevant broad skill, but slowly. Fighting the sentry should make the protagonist somewhat better at combat generally, yet nowhere near as quickly as it teaches the protagonist how that exact sentry behaves.

General skills should matter against new problems. A player who has learned solid sword fundamentals should start a later fight better prepared than a complete novice, even though the new opponent still has to be learned.

## 3.2 Self-teaching has soft limits

A general Skill has a persistent **current learning ceiling** representing the limit of what the protagonist can reliably teach themself from the sources and concepts presently available. Practice below that ceiling improves the Skill according to the Gameplay-owned learning curve and challenge relevance. As competence approaches the ceiling, useful learning slows; at the plateau, additional practice from the same insufficient source produces **no banked overflow** for a future lesson.

Reaching a plateau does not mean the action itself becomes impossible and does not freeze exact Mastery. It means this route of broad learning has stopped producing new general competence.

A believable better source can raise future learning potential, for example:

- a teacher or mentor;
- a school;
- an advanced manual;
- guided practice;
- a specialist investigation;
- another in-world source appropriate to the Skill.

Instruction normally changes the **ceiling, practice quality, available curriculum and/or Methods**. Raising a ceiling does **not** directly increase current Skill competence. After instruction, the protagonist still has to practice and demonstrate the new understanding. Exact numerical ceilings/rates remain Gameplay tuning unless a dedicated contract locks them.

The UX must distinguish these states without reducing them to “XP capped — find trainer”: productive practice → slowing learning → self-taught plateau → discovery that better instruction exists → access to an appropriate source → instruction → renewed learning potential → further practice. An undiscovered teacher or source must not be named by the interface.

## 3.3 Exact action/encounter Mastery grows quickly and has a hard endpoint

Exact Mastery represents finite familiarity with one authored action, route, routine or encounter. It grows faster than broad Skill because the protagonist is learning a narrow repeated problem.

The sentry is the model case. Repeated attempts can teach his opening, cadence, positioning, recovery and observed reactions. This exact progress has an **authored finite cap**. Once the cap is reached:

- further repetitions award **zero additional exact-Mastery progress** for that target;
- the existing exact-Mastery execution benefit remains available;
- broad Skill may still improve independently **only** if the encounter remains a meaningfully relevant challenge and the Skill itself is below its current learning ceiling;
- encounter Knowledge/Methods can still change if genuinely new authored information becomes available;
- there is no hidden overflow bank that converts later into exact Mastery.

“Fully understood” means the exact-Mastery system has exhausted the encounter-specific familiarity it represents. It does **not** mean the protagonist automatically possesses every broad fighting technique needed to exploit that knowledge, nor that all possible Methods have been discovered.

**Skill never raises the exact-Mastery cap.** Better Swordsmanship can make the protagonist more capable of exploiting a fully observed opponent and can unlock Methods or improve general execution, but it does not create additional sentry-specific facts to memorize. This keeps knowledge of *what the sentry does* separate from broad competence in *how to fight well*.

The sentry must therefore stop being an infinite optimal training target twice over: exact sentry Mastery terminates at its hard cap, and broad Skill learning falls away as the encounter becomes trivial or otherwise ceases to provide meaningful challenge.

## 3.4 Methods are different from both skill and mastery

A method is a learned way to solve a problem.

Examples for the sentry:

- fight with a sword;
- slip past using patrol knowledge + stealth;
- use better equipment;
- use a suitable spell;
- use a tool-assisted or social solution if the fiction supports it.

Skills and magic should increasingly create **shortcuts in the story and route**, not only larger numbers.

---

# 4. Action semantics and persistence

Before Survival and the full learning model expand, actions need explicit **orthogonal content/schema semantics** rather than relying on action IDs, naming conventions, animation categories or runtime guesswork. Category, exertion and persistence describe different dimensions and must not be coupled merely for convenience. Where these semantics become reusable authoring surface, they need validation rather than hidden conventions.

Recommended categories include:

- Explore
- Search
- Gather
- Hunt
- Combat
- Craft
- Study
- Social
- Stealth
- Travel
- Rest
- Consume
- Utility

Each action should also be able to express exertion:

- None
- Light
- Moderate
- Heavy
- Extreme

And persistence/progress behavior:

- **Loop-local progress** — physical work resets with the world.
- **Persistent progress** — accumulated knowledge/training/investigation survives.
- **Persistent completion** — once learned/discovered, remains learned/discovered.
- **Repeatable execution** — physical result resets, execution gets faster through mastery.

Rule of thumb:

> Knowledge work persists. Physical outcomes usually reset.

Examples:

| Activity | Progress carries? | Completion carries? | Exact mastery carries? |
| --- | --- | --- | --- |
| Explore the Hollow | Yes | Yes | Yes |
| Learn Tracking | Yes | Yes | N/A / skill progression |
| Search a game trail | Yes | Yes | Yes |
| Hunt an animal | No | No | Yes |
| Gather berries | No | No | Yes |
| Kill the sentry | No | No | Yes |
| Learn where the spring is | Yes | Yes | Yes |
| Fill a waterskin | No | No | Yes |

## 4.1 Reuse existing primitives; do not create parallel rule systems

Implementation should extend the existing architecture where the semantics match:

- conditions and effects for content-driven gates/outcomes;
- `ActionMethod` for alternate solutions;
- `PersistentProgress.progress` for generic persistent progress where appropriate;
- exploration milestones for persistent discovery;
- existing task/group Mastery for the familiarity semantics they already own.

General Skills still require explicit persistent semantics of their own where generic progress is insufficient. Survival physical meters require explicit loop-local state. Persisted model changes must define old-save defaults and `repair()` behavior. Existing broad Mastery must not silently seed Skill competence without an Agent-20-approved conversion rule.

New reusable Skill/Survival semantics should not primarily exist as ad-hoc runtime mutation in `src/content/index.ts`. When touched functionality becomes author-facing, prefer validated content primitives and the existing content/event framework. This is a constraint against duplication, not a mandate to refactor unrelated working content.

---

# 5. Exploration

Exploration is the normal entry point to an unfamiliar area.

The player should initially see only what a newcomer could reasonably know. Exploration persistently reveals points of interest without exposing hidden facts in advance.

The current exploration framework is a strong foundation and should be extended rather than replaced.

The Hollow remains the model region. Planned/available knowledge includes:

- root hollow / shelter;
- spring;
- deadwood;
- herb/berry resources;
- old hunter campsite;
- game trail;
- shrine stones;
- western sentry observation route.

The intended transition is:

> “There must be something useful here.”

into:

> “I know exactly where the useful things are, what I can do with them, and which route is worth my time this loop.”

Not every corridor or one-use set piece needs a full exploration bar. Exploration should exist where repeated understanding creates future decisions.

---

# 6. Survival

`docs/gameplay/survival.md` is the detailed Survival contract.

Survival exists to make danger, preparation, route planning and productive death interact. The three loop-local resources are:

- **Health** — immediate bodily condition; lost through combat, monsters, failed hunts, traps, hazardous magic and critical deprivation;
- **Hydration** — the faster expedition clock; drains with lived action time and exertion;
- **Satiety** — the slower expedition clock; drains with lived action time and exertion.

Health does not receive meaningful free passive regeneration. Recovery comes from deliberate Rest (slow and time-expensive), bandages, first-aid kits, health potions, herbal treatment and later Life magic.

Routine water and food supplies are discovered/carried and automatically consumed at sensible thresholds so Survival remains a planning system rather than click maintenance. Physical supplies reset; knowledge of springs, wells, caches, shops, hunting routes and treatment sources persists.

Combat and dangerous actions can damage Health while they occur. Failed stealth may transition directly into combat; the Bandit Camp is the model case. Monsters and dangerous animals throughout the world can make hunting/exploration lethal.

Death can still produce persistent learning. The sentry, dangerous hunts, school hazards and magical experiments may award exact Mastery, Skill practice, Knowledge or curriculum progress when the attempt exposed something meaningful. Repeating an already-understood failure must eventually teach little or nothing, so intentional suicide is not an infinite training exploit.

Survival complexity should arrive because the player is succeeding: Health first, Hydration as longer routes emerge, Satiety once deep expeditions become normal, and increasingly deliberate risk/recovery planning later.

All three physical meters are **loop-local and reset with the body**. Their drain is driven by lived action/travel time and exertion; they do not alter the fixed 48-hour baseline deadline. Faster execution reduces Survival cost naturally because less lived time/exposure is spent. Ordinary Skill/Mastery progression must not extend the loop clock directly.

Persistent-progress activities must receive a distinct UI treatment using more than color alone. Mixed actions must communicate separately that the physical outcome resets while learning persists.

---

# 7. Bellhollow as the first teacher hub

Bellhollow should remain reachable before the sentry is solved. Its purpose is partly to give the player believable ways to progress beyond self-taught plateaus.

It should become a community, not a menu of trainers.

Planned roles include:

- **Maren** — foraging, edible plants, first aid, herbal treatment, Life-school bridge;
- **Toren Vale** (provisional) — Tracking, small game, field dressing, traps;
- **Serah Rook** (provisional) — footwork, Swordsmanship, guarding;
- **Poll** — tools, woodcraft, traps/mechanisms, Magitek bridge;
- **Old Sema** — glyphs, wards, history and formal magical learning;
- innkeeper / market / smith / watch — food, work, equipment, rumours and conflicting local knowledge.

Teacher value comes from opening learning ceilings, tiers and Methods. Avoid turning instructors into XP shops.

The canonical teacher contract is:

- **Gameplay:** instruction may raise a Skill's learning ceiling, improve practice quality, unlock curriculum/tier access or reveal a Method; it normally does not grant completed broad Skill levels.
- **Story:** the teacher must have a believable reason to possess that knowledge, a reason to teach this protagonist, and an authored demonstration/access path where appropriate.
- **UX:** the lesson previews what changes in learning potential and what still requires practice afterward; it must read as instruction, correction or access rather than a merchant transaction.

A lesson can legitimately teach a discrete Method immediately when the fiction supports that, but broad competence still requires practice.

Bellhollow should also provide concrete survival and economy reasons to return: safe water, food, work, equipment and information.

---

# 8. The hidden catastrophe

Never show information the protagonist has not learned.

Before the first observed catastrophe, the UI may show ordinary day/time but should not show an omniscient apocalypse countdown.

Knowledge should progress roughly as:

1. **Unknown** — the protagonist knows only the kidnapping, amulet, loop and personally discovered clues.
2. **Observed once** — the protagonist remembers an approximate time from one witnessed catastrophe. The underlying baseline may be fixed, but one traumatic observation does not automatically grant stopwatch precision.
3. **Repeated observation / investigation** — additional loops and evidence improve the estimated window and begin to connect Vane's work to worsening magical instability. Wren/Kestrel's earlier local death deadline is learned and tracked separately from the apocalypse.
4. **Act 1 intervention** — rescuing Wren/Kestrel before their local deadline prevents Vane's accelerating ritual. The old expected catastrophe window passes without the world ending, proving that the protagonist changed something real.
5. **Observed later** — the world still ends at a much later time. This proves Vane was accelerating the failure rather than causing the underlying problem and establishes a new, initially uncertain world-state window.
6. **Act 2 understanding** — targeted magical research identifies an ancient planetary binding and the imprisoned entity breaking it.
7. **Act 2 intervention** — the protagonist learns enough Glyphcraft to reinforce the failing seal and buys another, still larger discrete extension needed to reach Act 3 content.

The HUD must track what the protagonist actually knows about the **current** world-state deadline. A displayed time should therefore be an estimate/range until the protagonist has earned greater precision. After a successful intervention, a previously precise deadline becomes historical evidence, not automatic knowledge of the new one. Local deadlines such as Wren/Kestrel's death may become precise independently of the catastrophe clock if the protagonist has learned them.

The catastrophe is not the Act 1 victory condition. It is the bridge to the larger plot.

---

# 9. Act 1 progression rhythm

This is a target rhythm, not a rigid route.

## Beat 1 — Ordinary world and kidnapping

Establish the protagonist and Wren/Kestrel before the kidnapping. The chase is played, not summarized.

## Beat 2 — Hollow, amulet and first reset

The protagonist reaches the Hollow, binds the amulet and experiences the first meaningful reset. The first reset is a major tutorial reveal and should not be trivially avoidable for an entire full-length loop.

## Beat 3 — The Hollow becomes a laboratory

The player explores, finds useful resources and the old sword, meets the sentry wall, fails, returns and notices that repeated exact actions improve.

## Beat 4 — Practice reaches a plateau

The player realizes:

- they are learning this sentry quickly;
- they are becoming a better fighter in general only slowly;
- self-practice alone is no longer the best answer.

New goals appear: find a teacher, observe the patrol, improve equipment, learn stealth, learn magic, or improve survival.

## Beat 5 — Bellhollow opens the learning game

The village introduces teachers, practical economy, equipment, rumours, local history and the first practical contact with magical traditions. Bellhollow is not a substitute for the formal magical schools of Act 2; its lessons are foundations, local expertise and bridges toward deeper study.

## Beat 6 — Sentry graduation

A normal combat route should require several meaningful attempts before first success. Other routes may invest in stealth, equipment, observation or magic instead.

Once the sentry is understood, he becomes an early-loop problem the player can solve cheaply rather than an infinite source of improvement.

## Beat 7 — First catastrophe

As execution and survival improve, the player eventually lives long enough to see the world end unexpectedly.

The perceived goal expands.

## Beat 8 — Bandit investigation

The player investigates the kidnapping, supply chain and the belief that Wren/Kestrel is part of a desperate attempt to stop something larger.

## Beat 9 — Rescue approach

The player identifies where Wren/Kestrel is being held, understands enough of the planned sacrifice to act, and prepares a route using accumulated knowledge, skills and mastery.

## Beat 10 — Act 1 resolution

The player rescues Wren/Kestrel and prevents Vane's living-anchor ritual.

The catastrophe does **not** occur at the time the protagonist has learned to expect. For the first time, the player reaches hours they have never lived before. This is the Act 1 victory: the friend is alive and Vane is no longer accelerating the prison's failure.

The world still ends later.

That later catastrophe proves two things at once:

- rescuing Wren/Kestrel genuinely bought time;
- Vane's ritual was not the root cause.

Wren/Kestrel physically resets with the world and is kidnapped again on the next loop. The rescue therefore remains part of every later loop rather than becoming permanently completed world state. Repetition should transform it from a major expedition into a highly optimized route and eventually an earned Compound Action/Routine once the sequence is sufficiently understood and reliable. By Act 3, the player should be able to represent a thoroughly solved rescue as a high-level combined action that saves substantial real loop time, while still being free to enter Act 1 areas and perform the route manually. Do not move the loop anchor merely to erase this consequence.

Act 1 areas remain relevant after the rescue. In a loop where Wren/Kestrel has been saved, they can re-enter the Hollow/Bellhollow story as an active character. Bellhollow NPCs still reset, but because they have known the protagonist since childhood, accumulated proof and mastered conversation routes should let the protagonist convince them of the loop increasingly quickly. Once convinced in that loop, the community may treat the protagonist as a local hero and credible witness rather than a random child making impossible claims.

---

# 10. Approved longer arc: Acts 2 and 3

These are canonical story-direction constraints, not immediate implementation waves. Act 1 remains the current delivery focus. Later implementation must re-verify repository state and receive its own Story/Gameplay/UX planning before code is written.

## 10.1 Act 2 — The schools, the library and the prison

`docs/gameplay/magic.md` is the detailed mechanics contract for formal magical education and the seven-school progression. `docs/gameplay/skill.md` defines the general Skills that those Aptitudes can unlock.

Act 1 buys enough additional time for the protagonist to reach substantially farther into the human world. That time is not permanently banked across resets: on every Act 2-capable loop, the protagonist must first rescue Wren/Kestrel and prevent Vane's ritual again, increasingly using compressed routes/Routines to recreate the longer world state cheaply. Act 2 is not primarily a library quest; it is the long process of becoming educated enough for the library to be useful.

Magic should be **exceptionally difficult to learn**. Bellhollow can provide practical foundations and introductions, but formal competence belongs to major schools. Ordinary mages can spend an entire lifetime mastering one school. The protagonist's exceptional path is not faster because they are a chosen prodigy: they use repeated death and retained experience to attempt training that responsible magical education normally stretches across years or decades.

Reaching each school is itself a substantial multi-loop sequence: discovering that it exists and where it is, finding/optimizing the route, surviving traps/wards/hazards, learning access windows, and reaching the actual entrance. Admission is a separate sequence shaped by that institution's values, prerequisites, politics, costs, sponsorship and demonstrations of aptitude. The protagonist is still physically about fourteen and nearing fifteen, so faculty skepticism, safety rules, age restrictions and demands for credible sponsorship/evidence are real barriers. Do not turn schools into shops that exchange gold for completed spell levels.

At the first formal school, an old mage should eventually recognize/prove that the protagonist is in a time loop. That discovery reframes magical education: the conventional safe curriculum cannot solve the crisis in time, so the mage exposes the protagonist to a lethal looper-training path in which catastrophic failure can reset the body while meaningful learned control persists. Exact character/dialogue belongs to Story, but the repeatable proof route and lethal-learning mechanic are part of the gameplay contract.

The schools should interlock rather than form a simple linear checklist. Progress in one discipline may provide the sponsor, terminology, technique or proof needed to gain access to another. The player should increasingly optimize entire admission/study routes across loops.

**Glyphcraft is harder still.** Ancient glyphs are not a symbol-substitution cipher. Their meaning depends on structure, orientation, reference, magical context and grammar. Serious old-world research should require foundations across several schools before the protagonist can correctly interpret Vane's material and the oldest sources.

Act 2 contains enormous libraries and archives, but they must not be brute-force exposition machines. A vast archive is nearly useless without a research lead. Field evidence and partial magical understanding should unlock **specific research questions/terms**, which then reveal new terminology, sources and field targets. The intended investigation loop is:

> evidence → hypothesis → targeted research → interpretation → new evidence

A generic “search the library until the apocalypse is explained” route is explicitly out of scope.

Act 2 gradually establishes that:

- Vane's mysterious source is an ancient wrathful entity imprisoned inside the planet;
- its exact origin is unknown;
- the prison is built from ancient bindings/chains that intersect structures modern scholars interpret as ley architecture;
- Vane has been manipulated into weakening those bindings while believing he is repairing the world's magical flow;
- the catastrophe occurs when the entity breaks enough of its prison to escape, and that escape physically destroys the planet.

Act 2 should **not** yet reveal that essentially all magic originates from the imprisoned entity. At this point the best model is that the prison and ley system are deeply connected. The larger truth belongs to Act 3.

Act 2 ends at/through the Glyph school. The protagonist finally learns enough binding grammar and practical Glyphcraft to tighten or reinforce the failing seal. This does not solve the prison permanently; it buys another substantial, discrete extension of the catastrophe deadline and proves that the protagonist can now affect the true underlying mechanism.

## 10.2 Act 3 — Portals, Arenthia and the source of magic

By Act 3 the protagonist is a genuinely competent magic user, but each reset still begins before the earlier victories have been recreated. The protagonist must still rescue Wren/Kestrel and re-establish the causal gains from Acts 1 and 2; the difference is that mature knowledge, Mastery, Skills, Methods and Routine Compression can collapse what once consumed days or weeks of player attention into a small number of reliable high-level actions. The game should return strongly to exploration, now transformed by magical capability. Old Act 1/2 locations remain relevant because newly learned magic can expose routes, meanings and ancient structures that were always present but previously incomprehensible.

Act 3 opens around the lost ancient **transporter portal network**. Portal structures exist at least at:

- Vane's tower;
- the Hollow/tutorial area;
- each major magical school.

Modern knowledge of how to operate them has been lost. Their presence may be known archaeologically, but reliable transport is not. Learning to read, address and safely activate the network is the opening Act 3 progression challenge. The first solved links should teach the system using already familiar locations before the network becomes a major fast-travel layer.

Portal knowledge is strategic progression at world scale: a route that once consumed hours or was impossible inside the catastrophe window can become nearly immediate once the player has earned the required understanding.

The restored network opens access to **Arenthia**, a new continent inhabited by drakes, goblins and other reptilian humanoid peoples. The protagonist initially cannot communicate with them. Learning an Arenthian language is the first major quest there and should itself use Loopbound's knowledge model: repeated encounters build persistent vocabulary, grammar, cultural context and eventually real conversational capability rather than instantly granting a translation effect.

Arenthian magical traditions should not merely reproduce human school categories with different species. Comparing genuinely different cultural models of the same phenomena is part of how the protagonist eventually realizes that human magical theory is only one interpretation.

The central Act 3 cosmological revelation is:

> **Magic is the imprisoned entity's power leaking through its prison.**

Leylines, mana sources and the magical foundations on which civilizations depend are manifestations of that leakage. The world has spent ages building healing, travel, scholarship, technology, economies and cultures on the escaping power of a wrathful god-like being sealed inside the planet.

This should complicate the ultimate solution. Perfectly sealing or destroying the entity may not be harmless if civilization and ecosystems have become dependent on its power. Act 3 reveals the dependency; it does not need to resolve it.

## 10.3 Act 3 — The entity notices the looper

The imprisoned entity is **outside ordinary time** in a way mortal NPCs are not. World resets do not erase its memory. Its consciousness is primarily turned toward another cosmic plane, so it does not notice the protagonist during the early loops.

Act 3 changes that. The protagonist's increasingly advanced magic, seal manipulation and/or use of the ancient portal network makes the anomaly difficult to ignore. For the first time, an opposing intelligence becomes aware that the same mortal keeps returning with knowledge they should not possess.

The first contact should come as a dream or intrusion, not an exposition speech. The entity is initially trying to understand the protagonist and the amulet. It should not immediately know what the amulet is. Example intent rather than final dialogue:

> “You were here.”
>
> “No. You were *there*.”
>
> “What carries you back?”

This is a major structural escalation: until Act 3, repetition primarily advantages the protagonist because everyone else resets. From this point onward, the old entity can remember prior encounters across loops as well.

## 10.4 Act 3 — The Amulet of Prophecy

Act 3 also begins to uncover the amulet's historical identity.

The object is known in the oldest surviving traditions as the **Amulet of Prophecy**. It appears near the beginning of recorded history in stories surrounding legendary rulers, wanderers, sages or oracles. Only select individuals have been able to wear/bind it successfully. The exact selection rule remains unresolved.

The crucial reinterpretation is that the ancient “oracles” were not necessarily receiving supernatural visions of the future. They knew impossible things because they were looping. Their apparent prophecy was accumulated memory from repeated attempts, observation and failure.

The amulet therefore reframes one of the world's oldest myths:

> prophecy may have been remembered experience.

Act 3 should provide evidence for this without yet answering every question. The amulet's creator, ultimate origin, why only certain individuals can bind it, whether there have been multiple bearers or one continuous artifact, and its deepest relationship to time/the imprisoned entity remain later-story mysteries unless separately approved.

---

# 11. Current implementation status

From the accepted post-PR-28 baseline:

- generic persistent progress exists and is used by exploration;
- exploration is substantially implemented for selected meaningful regions;
- Mastery is a real system;
- Bellhollow is accessible pre-sentry and magical instruction is useful;
- the sentry already demonstrates repeated practice and persistent mastery;
- formal mundane Skills with teacher-gated soft caps do **not** yet exist;
- Survival does **not** yet exist as Health/Satiety/Hydration;
- action semantics are incomplete (`actionKind` covers only part of the needed vocabulary);
- the fixed 48-hour catastrophe timing is currently exposed too early and must become earned knowledge in the UI;
- current progression can make the sentry irrelevant on later loops after reaching the camp once, which conflicts with the intended tutorial role unless replaced by an explicit learned bypass;
- the current UI still risks collapsing Mastery into “Skills” terminology.

Do not treat planned systems as implemented merely because related flags or content already exist.

---

# 12. Revised development roadmap

Each slice must leave the game playable, include its own tests/acceptance, and preserve save compatibility. **Agent 40 is the implementation owner** once the relevant design owners have approved the contract; design agents remain discipline gates rather than being asked to invent TypeScript architecture. Agent 50 provides independent acceptance, and Agent 00 owns sequencing/cross-discipline adjudication.

## Slice 1 — Hollow truth, terminology and current tutorial corrections

**Primary implementation owner:** Agent 40. **Design gates:** Agent 10 + Agent 30; Agent 20 for progression truth.

- rename the current player-facing Skills/Mastery surface truthfully;
- remove the premature catastrophe countdown and any derived warning leak;
- preserve current discovery/reveal order and sentry tutorial role;
- fix affected 400px / 1.3× text-scale behavior, including making the text-scale setting actually affect the UI;
- do not add formal Skills yet.

Acceptance: the current game tells the truth about what the protagonist knows and what the shipped Mastery system represents.

## Slice 2 — Action semantics

**Primary implementation owner:** Agent 40. **Design gate:** Agent 20; UX review by Agent 30 where surfaced.

- add/complete orthogonal category, exertion and persistence semantics as validated content/schema primitives;
- preserve existing conditions/effects/ActionMethod behavior;
- avoid ID/animation-name inference and avoid a second rule engine.

Acceptance: authored actions can express the semantics needed by later learning/Survival without story-specific engine exceptions.

## Slice 3 — Finite exact-Mastery endpoint

**Primary implementation owner:** Agent 40. **Design gate:** Agent 20; presentation gate Agent 30.

- hard-cap exact action/encounter Mastery;
- award zero exact progress after cap;
- keep broad group familiarity behavior intact unless explicitly changed;
- add sentry acceptance proving it cannot be farmed for infinite exact progress.

Acceptance: exact Mastery has a literal finite endpoint and “fully understood” is observable without leaking undiscovered encounter information.

## Slice 4 — General Skill foundation

**Primary implementation owner:** Agent 40. **Design gate:** Agent 20.

- add formal persistent mundane Skill state/definitions separately from Mastery and magical Aptitude;
- add conditions/effects/validation/repair defaults needed for Skill references;
- do not convert historical broad Mastery into Skill without a separately approved rule.

Acceptance: one inert/test Skill can persist, migrate safely and be referenced by content without changing existing gameplay balance.

## Slice 5 — Applied Skill learning + self-taught plateau

**Primary implementation owner:** Agent 40. **Design gate:** Agent 20; presentation gate Agent 30.

- prove one Act 1 Skill through real relevant practice;
- implement diminishing learning toward the current ceiling;
- stop productive broad learning at the plateau with no banked overflow;
- keep exact Mastery able to progress independently until its own cap.

Acceptance: the player can understand “I am still learning this exact problem, but this is no longer teaching me broader technique,” or the reverse, when those states diverge.

## Slice 6 — First teacher-raised ceiling vertical slice

**Primary implementation owner:** Agent 40. **Design gates:** Agent 20 mechanics, Agent 10 teacher fiction, Agent 30 interaction.

- use one believable Bellhollow teacher/curriculum chain;
- earn access through authored prerequisites/demonstration;
- lesson raises learning potential and/or unlocks approved curriculum/Method;
- lesson does not grant completed Skill competence;
- practice afterward proves renewed learning.

Acceptance: the full need → source → instruction → renewed-practice loop works across resets and does not resemble buying XP levels.

## Slice 7 — Method integration

**Primary implementation owner:** Agent 40. **Design gates:** Agent 20 + Agent 30; Story approval for method fiction.

- keep Methods on the action/problem they solve;
- distinguish undiscovered, discovered-but-unusable, available and mastered/familiar approaches without exposing hidden alternatives;
- prove at least one sentry alternative using existing `ActionMethod` rather than a parallel solver system.

Acceptance: the player can reason about alternatives without a global method spreadsheet.

## Slice 8 — Health

**Primary implementation owner:** Agent 40. **Design gate:** Agent 20; UX gate Agent 30.

- add loop-local Health and authored danger/recovery;
- integrate the sentry as the first visible physical-risk lesson;
- no passive always-on recovery;
- preserve persistent learning from meaningful dangerous attempts.

Acceptance: Health matters before Hydration/Satiety are introduced, and reset semantics are unambiguous.

## Slice 9 — Hydration, Satiety and exertion

**Primary implementation owner:** Agent 40. **Design gate:** Agent 20; UX gate Agent 30.

- add loop-local Hydration and Satiety;
- drain with lived action/travel time and exertion;
- Hydration becomes relevant before Satiety;
- routine supplies may auto-consume according to the approved Survival contract;
- ordinary Survival/learning never changes the fixed 48-hour baseline deadline.

Acceptance: longer successful routes create preparation pressure without three bars dominating the opening minutes.

## Slice 10 — Wider Hollow/Bellhollow content

**Primary implementation owner:** Agent 40. **Content/story gate:** Agent 10; mechanics/balance gate Agent 20; UX gate Agent 30.

- author the smallest set of POIs, teacher interactions, supplies, shortcuts and alternate Methods needed to exercise the systems above;
- reuse validated content primitives rather than expanding `src/content/index.ts` into the primary authoring layer;
- keep Bellhollow a community rather than a trainer menu.

Acceptance: the Hollow evolves from dangerous uncertainty into a compact, efficient launch route through learned systems rather than raw stat grind.

## Slice 11 — Rescue / failed-salvation reveal / Act 1 acceptance

**Primary implementation owner:** Agent 40. **Story gate:** Agent 10. **Gameplay gate:** Agent 20. **UX gate:** Agent 30.

- complete the bandit/tower evidence chain;
- establish Vane's sincere but immoral failed-salvation theory and Wren/Kestrel's non-unique compatibility;
- rescue Wren/Kestrel through accumulated knowledge/capability;
- preserve the deeper catastrophe and the approved reveal boundary;
- preserve physical reset semantics: Wren/Kestrel resets, while knowledge/capability/routing persist;
- retain manual replay of earlier content even if later Routine Compression makes the rescue cheaper.

Acceptance: saving Wren/Kestrel is clearly the Act 1 victory, not the end of Loopbound, and Agent 50 can independently verify story, progression, persistence and UI truthfulness.

---

# 13. Act 1 acceptance

A fresh player should be able to experience all of this without external explanation:

- understand that death/reset preserves intended learning;
- spend several loops turning the Hollow from uncertainty into a known route;
- see exploration progress persist;
- discover a problem that requires a capability they do not yet have;
- improve a broad skill through practice until self-teaching plateaus;
- find a believable teacher/source that raises the learning ceiling;
- see an exact repeated action improve much faster than the broad skill;
- reach a finite exact-mastery ceiling for the sentry rather than farm him forever;
- use magic/skills/equipment/observation as shortcuts and alternate methods;
- manage Health, faster-draining Hydration and slower-draining Satiety during longer routes;
- use found/carried food and water supplies without repetitive manual consumption;
- recover from injury through time/resources rather than free passive regeneration;
- experience dangerous failure as a potential source of persistent learning without discovering an infinite suicide-training exploit;
- beat or bypass the sentry through at least two substantially different approaches;
- observe the catastrophe without advance omniscient countdown knowledge: before it is witnessed, the HUD exposes ordinary world time only and does not leak the hidden deadline through a countdown, percentage, progress bar, warning colour or equivalent derived signal;
- gain increasingly accurate catastrophe knowledge later, with displayed precision never exceeding protagonist knowledge; after a story intervention disproves the remembered deadline, the UI communicates that the expected moment has passed without revealing a new hidden deadline until evidence earns it;
- distinguish **Discovery**, **Skill**, **Mastery** and **Method** in normal play without requiring four progression dashboards: Discovery answers what is known to exist, Skill what is broadly known how to do, Mastery how efficiently familiar execution is performed, and Method which particular solution is known for a problem;
- see the shipped player-facing **Skills** terminology corrected to **Mastery** before/general alongside formal Skills implementation, with Skill and Mastery preferably consolidated into one progressively disclosed **Learning** surface rather than another permanent primary-navigation tab;
- encounter a self-taught Skill plateau whose UI first communicates slowing learning, then a self-taught limit, then the need for instruction without naming an undiscovered teacher/source; after instruction, the UI clearly communicates that practice can teach the protagonist again;
- see broad Skill learning and exact Mastery report independently when they diverge, including cases where broad learning is plateaued while exact sentry familiarity still improves;
- learn sentry-specific observations only after they are witnessed or validly inferred, without the interface leaking future moves, the total number of patterns, undiscovered methods or remaining hidden knowledge through denominators, empty slots or completion bars;
- discover Methods in context on the relevant action/problem; undiscovered methods remain absent, while known-but-unavailable methods may be shown with a truthful prerequisite/lock explanation;
- retain access to actionable numeric information such as resulting action time/cost without requiring every action button to permanently display the full task/group multiplier decomposition;
- use the affected World/HUD/Map/Journal/Learning/action-method interfaces at approximately 400 CSS px width and 1.3× in-game text scaling with no horizontal overflow, readable/wrapping labels, usable touch targets and no pathological card stacking; important plateau, catastrophe and encounter states are understandable without colour alone;
- understand Bellhollow as a community rather than a trainer menu;
- learn that Vane intends Wren/Kestrel as a living anchor in what he sincerely believes is a world-saving working;
- understand enough of Vane's character to see both the good man he was and the “ends justify the means” choice he has made;
- save Wren/Kestrel as the Act 1 victory and prevent the accelerating ritual;
- reach the previously expected catastrophe moment and discover that it no longer ends the world;
- later experience that the world still ends, proving the rescue bought time rather than solved the root cause;
- begin later loops knowing Wren/Kestrel must physically be rescued again before their earlier local deadline, while the route becomes dramatically cheaper through knowledge, Skill, Mastery, Methods and eventually Routine Compression;
- leave Act 1 with a clear larger question: what was Vane actually disturbing, and what causes the later catastrophe?;
- feel that reaching farther content is possible because early-loop tasks became dramatically cheaper **and** because a major story intervention earned additional time;
- enter Act 2 with the expectation that each formal magic school is itself a long discovery, travel, hazard and admission project rather than a trainer destination;
- understand that ordinary magical mastery takes years/decades and that the protagonist's loop enables a uniquely lethal accelerated curriculum.

---

# 14. Required agent review before implementation

This plan fixes the high-level direction but deliberately leaves discipline-owned questions open. No implementation wave should silently decide them.

## Agent 10 — Story & Worldbuilding

The high-level Story review has resolved the core long-arc contract recorded in Sections 1, 8, 9 and 10. Further Story work should refine rather than casually replace these approved beats.

Remaining Story questions include:

- What exact evidence first earns Vane's trust in the manipulating entity, and how does each compromise move him toward the sacrifice without making him abruptly unrecognizable?
- What exact measurable property makes Wren/Kestrel a strong living-anchor candidate, while preserving the settled rule that they are compatible but not unique/chosen?
- Which half-truths from the entity are objectively correct, and which crucial framing step is false?
- Which exact late-Act-1 clues may hint that Vane's model is incomplete without revealing the ancient prison/entity that belongs to Act 2?
- How does the protagonist repeatedly convince Vane and Bellhollow of loop knowledge without giving NPCs persistent memory they do not have?
- What distinct cultures, barriers and teaching philosophies make each Act 2 school a multi-loop story rather than another trainer interface?
- What clues make targeted library research possible while preventing generic archive grinding?
- What is the first Act 3 dream with the entity, and how does its persistent memory change subsequent loops without immediately making it omniscient?
- What historical evidence identifies the Amulet of Prophecy and proves that ancient “oracles” were loopers rather than clairvoyants?
- Which facts about the amulet remain deliberately unresolved after Act 3?
- How should Arenthian peoples, languages and magical traditions differ from human assumptions without becoming exotic set dressing?
- Wren/Kestrel physically resets and the rescue recurs; what remains open is **when, if ever, that already-solved rescue becomes delegable/compound/routine execution** rather than personally stepped through, and what prerequisites preserve its emotional/story meaning?

## Agent 20 — Gameplay Mechanics & Balance

Treat `docs/gameplay/skill.md`, `docs/gameplay/survival.md`, `docs/gameplay/magic.md`, and `docs/gameplay/combined_Task.md` as the detailed mechanics briefs owned by Gameplay and keep them synchronized with this plan.

The canonical Gameplay decisions are now recorded in Sections 2–4 and 6: Skill is separate from Mastery; exact Mastery has a hard cap; Skill does not raise that cap; self-taught plateaus do not bank overflow; teachers raise future learning potential rather than completed levels; and category/exertion/persistence are orthogonal. Remaining Gameplay tuning/review includes:

- numeric self-taught ceilings and learning-rate classes;
- sentry-specific curve versus broad Combat/Swordsmanship curve;
- expected loops to first sentry success on a normal sword route without scripting deaths;
- stealth/equipment/magic investment and payoff;
- when Health/Hydration/Satiety become visible;
- what prevents the sentry from being an infinite optimal training dummy;
- what loop-time budgets later regions should demand;
- when solved atomic actions become eligible for Compound Actions/Routines, how much time compression comes from shared setup/route optimization versus explicit routine familiarity, and what prevents compression from bypassing meaningful decisions;
- how local deadlines such as Wren/Kestrel's death interact with the later catastrophe deadline;
- how discrete story-caused catastrophe extensions coexist with the normal rule that skill/mastery improve efficiency rather than directly moving the catastrophe;
- if/when a story-caused deadline change is implemented, its exact amount and downstream route budget; this is separate from the fixed 48-hour baseline Skill/Survival contract;
- how repeated rescue of Wren/Kestrel is compressed mechanically while remaining a real per-loop physical outcome, including when the full route becomes eligible for a high-level Compound Action/Routine and how manual replay remains available;
- how school discovery routes, traps/hazards, age/credibility barriers, admission/study and portal research avoid becoming mandatory linear grinds;
- how lethal looper-training compresses lifetime-scale magical education without turning repeated suicide into optimal XP farming;
- how Health, supplies, monsters, failed stealth and dangerous magic make death informative while preserving the cost of losing the rest of a loop.

Agent 20 should use real in-loop numbers, name dominant/dominated strategies and distinguish shipped curves from proposed curves.

## Agent 30 — UX / UI / Visual Design

The initial UX review establishes the following implementation-facing contract:

- canonical player-facing terms are **Discovery**, **Skill**, **Mastery**, **Method** and **Survival**; use **Knowledge/Memory/Journal** for remembered facts rather than another stat dashboard;

- the current player-facing **Skills** destination/screen is actually shipped Mastery and should be renamed **Mastery**; when formal Skills arrive, prefer a single progressively disclosed **Learning** destination for Skill + Mastery rather than another primary navigation tab;
- **Methods** remain contextual to actions/problems, while **Discovery** remains primarily World/Routes/Journal knowledge; do not create dedicated dashboards merely because each concept has a distinct mechanical meaning;
- action surfaces should prioritize method, resulting time/cost, availability and meaningful learning state; detailed task/group multiplier decomposition should move behind progressive disclosure where space is needed;
- self-taught Skill learning must visibly move through useful learning → slowing learning → self-taught plateau → known need for instruction → renewed learning potential after instruction, without naming undiscovered teachers or sources; exact Mastery may continue to improve while broad Skill learning is plateaued, and feedback must make that divergence understandable;
- sentry-specific familiarity may reveal only observations the protagonist has witnessed or validly inferred. Do not leak future moves, total pattern counts, undiscovered methods or hidden remaining knowledge through denominators, empty slots or completion bars;
- catastrophe HUD states are knowledge-gated: ordinary world time while completely unknown → approximate remembered timing after witnessing → better estimates through evidence → precise deadline only when legitimately learned. A fixed underlying 48-hour baseline is not permission for the UI to reveal precision the protagonist lacks. If a later story intervention establishes a new deadline, old knowledge becomes historical evidence rather than automatic knowledge of the new state. Local deadlines are tracked separately when learned. No countdown-derived colour/progress signal may leak hidden timing early;
- affected World/HUD/Map/Journal/Learning/action-method surfaces must remain usable around 400 CSS px at 1.3× in-game text scaling. Additions must be paid for through removal/consolidation rather than indefinite card stacking; consider compacting the persistent character panel outside World on narrow screens;
- important state must not rely on colour alone, and optimizing players must retain access to resulting action time/cost even when detailed multiplier math is progressively disclosed.
- current premature doom countdown/warn/critical styling must be removed from the unknown-catastrophe state; ordinary clock/day information replaces it until catastrophe knowledge is earned;
- current per-method `task × group` multiplier text should be demoted from the default button surface to details/inspection;
- the current **Skills** heading/tab becomes **Mastery** in the pre-Skill game; when formal Skills ship, Skill + Mastery may share a progressively disclosed **Learning** destination, while Methods stay contextual and Discovery stays in World/Map/Journal;
- a teacher surface should describe the conceptual correction/access gained, show increased **learning potential**, and explicitly state that practice is still required; it should not present a price-for-level transaction;
- Survival meters should appear only as their systems become relevant: Health first, then Hydration, then Satiety. Compact warning summaries should collapse on narrow screens rather than permanently reserving three full-width bars.

Further UX review should refine:

- how Act 2 school/research prerequisites communicate “you cannot yet understand this” without leaking the answer;
- how Act 3 language learning and portal knowledge surface persistent understanding without becoming separate dashboard spam;
- the final qualitative vocabulary, if any, for encounter familiarity stages;
- whether the eventual combined Skill/Mastery destination is named **Learning** or retains another approved label.

## Agent 40 — Coder / Implementation Owner

Use **advisory mode only** after Story/Gameplay/UX feedback.

Report:

- what can reuse `PersistentProgress.progress`, existing mastery, conditions and action methods;
- what genuinely new schema/state primitives are needed;
- persistence/repair/migration implications;
- whether current per-task/group mastery can express the proposed plateaus;
- smallest implementation slices that each leave the game playable and green;
- conflicts with content-loader mutation or existing progression gates.

Do not implement during the plan review.

## Agent 50 — Code Reviewer / Game Acceptance

Review this plan PR as a consistency gate.

Verify:

- it reflects current `main`, not stale pre-#25/#26/#27 assumptions;
- it does not confuse the current Mastery system with the future Skills system;
- the Hollow/sentry tutorial contract is testable;
- the failed-salvation premise identifies conflicts with already-authored story instead of silently rewriting history;
- the approved Act 1–3 Story contract is represented without pretending those later Acts are implemented;
- remaining post-Act-3 mysteries are explicitly deferred;
- no feature implementation is included in the documentation PR.

## Agent 00 — Planner / Game Director

Collect the reviews, surface Story/Gameplay disagreements for discussion, and update the approved cross-agent contract before assigning implementation. Do not average conflicting designs into an ambiguous compromise.

---


# 15. Implementation-contract status and protected open decisions

The progression contract is now sufficiently precise for Agent 40 to implement the numbered slices without choosing what Skill, Mastery, Method, plateau, teacher instruction or Survival persistence mean. Agent 40 still owns TypeScript structure, migrations/`repair()`, validator organization, API/function decomposition and test organization.

Genuine open decisions that remain protected from implementation are:

- exact Skill rates, ceilings and sentry balance numbers after playtest;
- the exact fiction/property that makes Wren/Kestrel anchor-compatible, within the non-chosen/non-unique rule;
- exact sentry identity/status and the story-supported set of later Methods;
- exact late-Act-1 prison hints versus Act-2-only revelations;
- whether/when a solved recurring rescue becomes delegable or a high-level Routine; the physical rescue itself does not become permanently complete;
- whether a later story victory changes the catastrophe deadline, by how much, and how that affects later route budgets; this does not alter the current fixed 48-hour baseline implementation contract;
- later-Act school geography/names, detailed admissions, archive evidence chain, portal/entity interaction and post-Act-3 mysteries already marked provisional/open in the Story briefs.

A final Agent 50 independent consistency review is required before merge because this PR now serves as the cross-discipline contract for persisted model work and player-facing terminology.

---

# 16. Principle to preserve into later Acts


Every meaningful region should answer:

1. **What can I discover here?**
2. **What can I learn here?**
3. **What can I repeatedly exploit or overcome here?**
4. **How does knowing this place change future loops?**
5. **What earlier problem had to become cheaper before I could afford the time to reach this one?**

If a region cannot answer those questions, it is probably a corridor rather than a meaningful Loopbound location.

The Hollow is the first demonstration of this structure, not the whole game.

At the act scale, each major chapter should also overturn one important assumption the protagonist previously held:

- **Act 1:** rescuing Wren/Kestrel is not the whole problem; Vane is accelerating something deeper.
- **Act 2:** Vane's ritual is not the fundamental catastrophe; an ancient imprisoned entity is breaking planetary bindings.
- **Act 3:** magic is not simply a natural resource of the world; leylines and mana are power leaking from the imprisoned entity.

Later Acts should preserve this pattern only when it creates real gameplay/research consequences; revelation for revelation's sake is not enough.
