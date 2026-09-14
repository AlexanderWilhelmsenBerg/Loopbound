# Loopbound Expansion Plan

## Purpose

This is the canonical development brief for Loopbound's opening chapter and the progression systems that must carry into the larger game.

The central fantasy remains:

> **Every death teaches the player something.**

Repeated loops should transform uncertainty into knowledge, knowledge into planning, and planning into mastery. The shipped implementation currently uses an exact 48 in-loop hour catastrophe deadline, but that round constant is a temporary implementation detail rather than the target time contract. The intended catastrophe timing is slightly variable between loops within a given world state: a fresh-loop catastrophe might occur around three days and several hours after the anchor, not at one perfectly repeatable round timestamp. Ordinary progression does **not** make the apocalypse wait: skills, mastery, knowledge and route planning reclaim time by making the player more efficient. Rare, major story interventions can change the physical cause of failure and therefore move the catastrophe into a much later time window. Those extensions are world-state victories, not level-up rewards.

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

The catastrophe clock is a **causal world-state deadline**, not one globally fixed number. Within the same world state it should have modest controlled variation between loops so the apocalypse does not always arrive at an exact round timestamp. The variation must be small enough that route planning remains meaningful and large enough that the protagonist cannot treat an unearned timestamp as omniscient certainty. An illustrative early-loop result might be around **3 days, 5 hours and 43 minutes** after the anchor; that example is not a locked balance value.

Major story breakthroughs can change the physical cause of the catastrophe and thereby create a **discrete later deadline window**. Preventing Vane's ritual in Act 1 is the first example. It should buy time on the order of **several additional weeks** — for example roughly 3 weeks, 2 days, 16 hours and 23 minutes of additional opportunity before the later catastrophe, subject to Gameplay balancing and the same controlled uncertainty. Reinforcing the ancient seal at the end of Act 2 creates a still larger window needed for Act 3, and later causal victories may extend it farther again.

These extensions must feel like world-changing victories earned through understanding, not passive progression bonuses. A larger time window should open new destinations, obligations and routing pressure rather than remove the importance of time.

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

# 2. Four progression axes

Keep these systems distinct.

1. **Discovery** — what the protagonist knows exists.
2. **Skills** — what the protagonist knows how to do.
3. **Mastery** — how efficiently the protagonist executes through repetition.
4. **Survival** — how long the protagonist can keep acting during the current loop.

A useful rule is:

> Discovery tells you what exists. Skills tell you what you can do. Mastery tells you how efficiently you do it. Survival determines how long you can keep doing it this loop.

Do not collapse these concepts for implementation convenience.

---

# 3. Learning model: broad skill vs exact mastery

`docs/gameplay/skill.md` is the detailed mechanics contract for the Skill tree, learning math, hidden prerequisite graph, multi-loop curricula, teacher/book access, Act gates and old-area reinterpretation. The summary below remains the cross-discipline rule.

Meaningful Skills are **persistent multi-loop learning projects**, not single lessons or purchases. A typical chain is: need → discover source → satisfy prerequisites → earn access → instruction → practice → demonstration → competence → plateau → better source. Some later Skills require specific magical Aptitudes or formal school access before the protagonist can even formulate the discipline.

## 3.1 General skills grow slowly and transfer

General skills are broad capabilities such as Swordsmanship, Tracking, First Aid, Woodcraft or Bartering.

Using a related action can improve the relevant broad skill, but slowly. Fighting the sentry should make the protagonist somewhat better at combat generally, yet nowhere near as quickly as it teaches the protagonist how that exact sentry behaves.

General skills should matter against new problems. A player who has learned solid sword fundamentals should start a later fight better prepared than a complete novice, even though the new opponent still has to be learned.

## 3.2 Self-teaching has soft limits

Practice, observation, experimentation and basic reading should not provide unlimited progression.

A general skill should reach a **soft self-taught plateau**. Moving beyond it requires a believable better source of understanding, such as:

- a teacher or mentor;
- a school;
- an advanced manual;
- guided practice;
- a specialist quest/investigation;
- another in-world source appropriate to the skill.

Instruction should normally change what the player can learn next rather than simply sell completed levels.

A teacher may:

- raise the current learning ceiling;
- unlock the next tier;
- reveal a new method;
- correct a bad habit;
- make future practice more productive.

## 3.3 Exact action/encounter mastery grows quickly and caps

Repeatedly executing the same action should produce much faster improvement because the protagonist is memorizing a narrow problem.

The sentry is the model case. Repeated fights teach:

- his preferred opening;
- where he overcommits;
- his guard cadence;
- his recovery timing;
- how he reacts to familiar approaches.

Eventually there is nothing meaningful left to learn about this particular easy opponent. Sentry-specific mastery therefore has a finite ceiling. Farming the first sentry forever must not remain the optimal way to become better at combat.

The useful exact-mastery ceiling may itself depend on broad skill. A novice can learn what the sentry does but still lack the technique to exploit everything they have observed. Better instruction can raise that effective ceiling. Even then, the encounter has an absolute cap once all relevant patterns are known.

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

Before Survival and the full learning model expand, actions need explicit semantics rather than relying on IDs or animations.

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

Teacher value comes from opening learning ceilings, tiers and methods. Avoid turning instructors into XP shops.

Bellhollow should also provide concrete survival and economy reasons to return: safe water, food, work, equipment and information.

---

# 8. The hidden catastrophe

Never show information the protagonist has not learned.

Before the first observed catastrophe, the UI may show ordinary day/time but should not show an omniscient apocalypse countdown.

Knowledge should progress roughly as:

1. **Unknown** — the protagonist knows only the kidnapping, amulet, loop and personally discovered clues.
2. **Observed once** — the protagonist remembers an approximate catastrophe time from one loop under the current world state, not a universal exact timestamp. Controlled variation means one observation establishes a window, not perfect certainty.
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
- catastrophe timing is currently exposed too early and must become earned knowledge;
- current progression can make the sentry irrelevant on later loops after reaching the camp once, which conflicts with the intended tutorial role unless replaced by an explicit learned bypass;
- the current UI still risks collapsing Mastery into “Skills” terminology.

Do not treat planned systems as implemented merely because related flags or content already exist.

---

# 12. Revised development roadmap

## Wave 1 — Hollow tutorial truth and progression contract

**Goal:** make the existing opening consistently teach the loop and the sentry's intended role.

Ownership:

- Agent 10 — reveal order and repeated-loop narrative;
- Agent 20 — first-reset/sentry pacing and progression gates;
- Agent 30 — truthful HUD, terminology and mobile/accessibility behavior;
- Agent 00 — resolve conflicts and approve the cross-agent contract;
- Agent 40 — implementation after approval;
- Agent 50 — independent fresh-player acceptance.

Scope:

- preserve the sentry as a deliberate multi-loop wall;
- hide catastrophe/tower knowledge until earned;
- ensure the first reset is actually taught;
- stop “reached camp once” from silently erasing the sentry unless an explicit learned route justifies it;
- rename the current player-facing **Skills** destination/screen to **Mastery** because the shipped screen represents exact/group familiarity rather than the future general Skills system; when formal Skills arrive, prefer consolidating Skill and Mastery into one progressively disclosed **Learning** surface rather than adding another primary navigation destination;
- keep **Methods** contextual to the action/problem they solve and keep **Discovery** primarily in World/Routes/Journal rather than creating separate progression dashboards;
- remove the always-visible task/group multiplier decomposition from default action buttons where necessary to make room for more meaningful action state; keep resulting time/cost visible and expose detailed multiplier math through inspection/progressive disclosure;
- make catastrophe HUD precision strictly knowledge-gated: before observation show ordinary world time only, after observation show no more precision than the protagonist has earned, and after an intervention disproves the old deadline show that the remembered expectation has passed rather than leaking a new hidden deadline;
- ensure sentry familiarity exposes only observed/inferred information: no undiscovered moves, total pattern counts, empty future slots, hidden-method lists or completion bars whose denominator leaks remaining encounter knowledge;
- make Skill plateau feedback distinguish broad learning from exact Mastery: approaching a plateau should communicate slowing learning, reaching it should communicate a self-taught limit, known instruction may point toward a discovered source, and instruction should visibly restore learning potential while exact Mastery can continue independently;
- consolidate or remove existing UI where needed rather than stacking new cards, including considering a compact character/status treatment outside World on narrow screens;
- repair relevant 400px/text-scale truthfulness issues while those surfaces are touched and acceptance-test the affected progression/action/HUD flows around 400 CSS px at 1.3× in-game text scaling.

Non-goals:

- no full skill tree;
- no Survival system;
- no Act 2 content.

## Wave 2 — Action semantics + capped learning foundation

**Goal:** build the reusable learning vocabulary described in `docs/gameplay/skill.md`.

Scope:

- complete action category/exertion/persistence semantics;
- formal general Skills;
- soft self-learning caps;
- teacher/mentor cap raising or tier unlocking;
- fast exact-action mastery with finite ceilings;
- slower broad transferable improvement;
- one end-to-end sentry learning slice proving the distinction.

Acceptance must prove that repeated sentry fights rapidly improve that fight, only slowly improve combat generally, and eventually reach a sentry-specific plateau that cannot be farmed forever.

This wave should also define the content/model vocabulary needed for authored Compound Actions and Routines from `docs/gameplay/combined_Task.md`, even if broad routine content is staged later. Combined tasks must reference real component actions/methods and must not become a parallel rule engine.

## Wave 3 — Survival + Hollow graduation

**Goal:** finish the Hollow as the complete tutorial sandbox using the Survival contract in `docs/gameplay/survival.md`.

Scope:

- Health first, then Hydration and Satiety;
- time/exertion-based drain, with Hydration faster than Satiety;
- no meaningful free passive Health regeneration;
- automatic routine consumption of found/carried food and water supplies;
- bandages, first-aid kits, health potions and other authored recovery sources;
- spring/food/healing interactions;
- Hollow POIs needed to exercise the systems;
- sentry combat using real Health and persistent learning from dangerous attempts;
- at least one non-combat sentry shortcut;
- failed stealth capable of transitioning into combat where appropriate;
- demonstrate that mastery naturally reduces survival cost by reducing action/exposure time;
- distinct accessible presentation for persistent versus loop-local progress.

The Hollow should finish this wave feeling dangerous and mysterious to a new player but routine and efficient to an experienced one.

## Wave 4 — Bellhollow teachers, community and shortcut economy

**Goal:** make the village the first believable learning/social hub.

Scope:

- mundane teachers with wants/flaws;
- village exploration and useful POIs;
- jobs/economy/food/water/equipment where they create decisions;
- teacher availability and lesson tradeoffs;
- magical and mundane shortcuts;
- multiple credible sentry/route solutions;
- first authored Routine Compression slice, such as a mastered Hollow provisioning/departure sequence, proving that solved actions can combine without bypassing their underlying costs or risks.

## Wave 5 — Wren/Kestrel rescue + failed-salvation reveal + Act 1 acceptance

**Goal:** complete Act 1 as a local victory that launches the larger story.

Scope:

- bandit/tower investigation needed for the rescue;
- establish Vane's sincere world-saving motive, moral collapse and manipulation without revealing the full imprisoned-god truth;
- establish Wren/Kestrel as a viable living anchor without chosen-one framing;
- rescue Wren/Kestrel through accumulated knowledge, skill and mastery;
- prevent Vane's ritual and let the previously expected catastrophe deadline pass;
- later reveal within the same loop that the world still ends, but later than before;
- preserve the physical reset: Wren/Kestrel is kidnapped again next loop, dies on an earlier local deadline if not reached, and the rescue becomes an optimization/compression problem rather than permanent completion;
- establish the post-Act-1 question of what Vane was actually disturbing and how to stop the deeper catastrophe;
- full Act 1 rebalance/playtest.

Measure:

- loops to first reset understanding;
- loops to first sentry breakthrough;
- loops to first teacher-raised skill ceiling;
- time saved by exact sentry mastery versus broad combat skill;
- loops to first observed catastrophe;
- loops to successful Wren/Kestrel rescue;
- total fresh-player Act 1 duration;
- whether later objectives become reachable primarily because earlier routes became cheaper;
- the initial catastrophe-window distribution and whether its controlled variation creates uncertainty without making planning feel arbitrary;
- Wren/Kestrel's local death deadline relative to the catastrophe window;
- how much additional time preventing Vane's ritual buys — provisionally on the order of several weeks — and whether that extension opens meaningful new choices rather than trivializing time pressure.

Target a first successful Act 1 rescue at roughly **12–20 loops**, subject to playtest rather than scripted deaths.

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
- What measurable property makes Wren/Kestrel a strong living-anchor candidate, and what evidence proves they are not cosmologically unique?
- Which half-truths from the entity are objectively correct, and which crucial framing step is false?
- Exactly how much of the prison should the player infer in Act 1 versus learn through Act 2 schools and research?
- How does the protagonist repeatedly convince Vane and Bellhollow of loop knowledge without giving NPCs persistent memory they do not have?
- What distinct cultures, barriers and teaching philosophies make each Act 2 school a multi-loop story rather than another trainer interface?
- What clues make targeted library research possible while preventing generic archive grinding?
- What is the first Act 3 dream with the entity, and how does its persistent memory change subsequent loops without immediately making it omniscient?
- What historical evidence identifies the Amulet of Prophecy and proves that ancient “oracles” were loopers rather than clairvoyants?
- Which facts about the amulet remain deliberately unresolved after Act 3?
- How should Arenthian peoples, languages and magical traditions differ from human assumptions without becoming exotic set dressing?

## Agent 20 — Gameplay Mechanics & Balance

Treat `docs/gameplay/skill.md`, `docs/gameplay/survival.md`, `docs/gameplay/magic.md`, and `docs/gameplay/combined_Task.md` as the detailed mechanics briefs owned by Gameplay and keep them synchronized with this plan.

Review in depth:

- exact relationship between general Skill, exact Mastery and Method knowledge;
- where self-taught soft caps sit;
- what teachers do mechanically to raise them;
- whether broad skill raises exact-mastery ceiling, gain rate, or both;
- sentry-specific curve versus broad Combat/Swordsmanship curve;
- expected loops to first sentry success on a normal sword route without scripting deaths;
- stealth/equipment/magic investment and payoff;
- when Health/Hydration/Satiety become visible;
- what prevents the sentry from being an infinite optimal training dummy;
- what loop-time budgets later regions should demand;
- when solved atomic actions become eligible for Compound Actions/Routines, how much time compression comes from shared setup/route optimization versus explicit routine familiarity, and what prevents compression from bypassing meaningful decisions;
- how modest per-loop catastrophe variation is generated and communicated without making planning arbitrary or leaking hidden timing;
- how local deadlines such as Wren/Kestrel's death interact with the later catastrophe deadline;
- how discrete story-caused catastrophe extensions coexist with the normal rule that skill/mastery improve efficiency rather than directly moving the catastrophe;
- how much time Act 1 and Act 2 interventions should buy without making earlier routing choices irrelevant, using the plan's illustrative several-week Act 1 extension only as a starting scale rather than a locked number;
- how repeated rescue of Wren/Kestrel is compressed mechanically while remaining a real per-loop physical outcome, including when the full route becomes eligible for a high-level Compound Action/Routine and how manual replay remains available;
- how school discovery routes, traps/hazards, age/credibility barriers, admission/study and portal research avoid becoming mandatory linear grinds;
- how lethal looper-training compresses lifetime-scale magical education without turning repeated suicide into optimal XP farming;
- how Health, supplies, monsters, failed stealth and dangerous magic make death informative while preserving the cost of losing the rest of a loop.

Agent 20 should use real in-loop numbers, name dominant/dominated strategies and distinguish shipped curves from proposed curves.

## Agent 30 — UX / UI / Visual Design

The initial UX review establishes the following implementation-facing contract:

- the current player-facing **Skills** destination/screen is actually shipped Mastery and should be renamed **Mastery**; when formal Skills arrive, prefer a single progressively disclosed **Learning** destination for Skill + Mastery rather than another primary navigation tab;
- **Methods** remain contextual to actions/problems, while **Discovery** remains primarily World/Routes/Journal knowledge; do not create dedicated dashboards merely because each concept has a distinct mechanical meaning;
- action surfaces should prioritize method, resulting time/cost, availability and meaningful learning state; detailed task/group multiplier decomposition should move behind progressive disclosure where space is needed;
- self-taught Skill learning must visibly move through useful learning → slowing learning → self-taught plateau → known need for instruction → renewed learning potential after instruction, without naming undiscovered teachers or sources; exact Mastery may continue to improve while broad Skill learning is plateaued, and feedback must make that divergence understandable;
- sentry-specific familiarity may reveal only observations the protagonist has witnessed or validly inferred. Do not leak future moves, total pattern counts, undiscovered methods or hidden remaining knowledge through denominators, empty slots or completion bars;
- catastrophe HUD states are knowledge-gated and compatible with controlled timing variation: ordinary time while completely unknown → approximate remembered window after witnessing → better estimates through repeated observation/evidence → precise information only when actually learned → old expected window visibly disproven by intervention → later world-state window unknown until new evidence earns precision. Local deadlines such as Wren/Kestrel's death are tracked separately when learned. No countdown-derived colour/progress signal may leak hidden timing early;
- affected World/HUD/Map/Journal/Learning/action-method surfaces must remain usable around 400 CSS px at 1.3× in-game text scaling. Additions must be paid for through removal/consolidation rather than indefinite card stacking; consider compacting the persistent character panel outside World on narrow screens;
- important state must not rely on colour alone, and optimizing players must retain access to resulting action time/cost even when detailed multiplier math is progressively disclosed.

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

# 15. Principle to preserve into later Acts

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
