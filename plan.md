# Loopbound Expansion Plan

## Purpose

This is the canonical development brief for Loopbound's opening chapter and the progression systems that must carry into the larger game.

The central fantasy remains:

> **Every death teaches the player something.**

Repeated loops should transform uncertainty into knowledge, knowledge into planning, and planning into mastery. The loop remains fixed at 48 in-loop hours. Progress comes from using that time better, not from gradually extending the loop.

The current repository state still outranks this document when describing what is already implemented. This plan defines the intended player experience and the order of future work from the post-PR-28 baseline.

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

## 1.2 Saving Wren/Kestrel is the Act 1 goal

Act 1 is emotionally about rescuing the protagonist's best friend.

> **Act 1 asks: How do I save Wren/Kestrel?**

That is not the final goal of Loopbound.

The approved larger direction is that the kidnapping/sacrifice is part of a desperate attempt to prevent the world-ending catastrophe. Whoever is responsible believes sacrificing Wren/Kestrel can save the world. The attempt is morally terrible but not pointlessly evil.

The important Act 1 reveal is that the theory is incomplete or wrong:

- if the sacrifice happens, the world still ends;
- if the protagonist prevents it and rescues Wren/Kestrel, the world still ends.

The rescue is still a real victory. It simply reveals the larger game.

> **Later Acts ask: Why does the world end, and how do I actually stop it?**

The exact perpetrator, why Wren/Kestrel is a plausible sacrifice, the magical theory behind it, and why it fails remain Story-owned questions until reviewed. Do not silently hard-code those answers during mechanics work.

## 1.3 Progress farther by reclaiming time

Later regions should demand more travel, preparation, investigation and execution time than earlier ones.

The player reaches them because earlier problems become cheaper:

- known routes replace wandering;
- mastered actions replace slow attempts;
- teachers raise learning ceilings;
- broader skills improve unfamiliar actions;
- magic opens shortcuts and alternate methods;
- equipment removes preparation bottlenecks;
- solved hazards stop consuming large parts of the loop.

The player does not get more time. They learn how to waste less of it.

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

Survival arrives gradually because the player is succeeding and living longer.

## Health

- resets each loop;
- affected by combat, injury, dangerous failures, starvation and dehydration;
- restored through rest, first aid, food/herbs and later magic.

Health should matter first through the sentry and other hazards.

## Hydration

- resets each loop;
- drains with lived action time;
- exertion increases drain;
- becomes relevant while the player spends longer exploring and travelling.

## Satiety

- resets each loop;
- drains with lived action time;
- becomes more important once the player regularly survives deep into the two-day loop.

Survival drain should be time/exertion based rather than a flat completion tax. This lets mastery naturally reduce both time cost and survival cost.

Do not dump three bars on the player at minute one.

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
2. **Observed once** — the protagonist remembers that something catastrophic happens late on Day 2.
3. **Investigated** — evidence improves the estimate.
4. **Understood sufficiently** — precise timing becomes legitimate knowledge.

The catastrophe is not the Act 1 victory condition. It is the bridge to the larger plot.

Act 1 should establish that the sacrifice of Wren/Kestrel is intended as an attempted solution to this catastrophe, and that the solution fails.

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

The village introduces teachers, practical economy, magical schools, equipment, rumours and local history.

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

The player rescues Wren/Kestrel.

The world still ends.

That does not invalidate the rescue. It proves that the problem the player thought was the whole story was only the first layer.

Before Act 2 implementation, Story + Gameplay must explicitly decide what happens to Wren/Kestrel on later physical resets:

- repeat the rescue every loop;
- compress it into a cheap learned route;
- delegate/automate part of it through an earned method;
- or change the loop anchor/state for a justified story reason.

Do not choose this implicitly in code.

---

# 10. Current implementation status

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

# 11. Revised development roadmap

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
- separate Skills terminology from Mastery;
- repair relevant 400px/text-scale truthfulness issues while those surfaces are touched.

Non-goals:

- no full skill tree;
- no Survival system;
- no Act 2 content.

## Wave 2 — Action semantics + capped learning foundation

**Goal:** build the reusable learning vocabulary.

Scope:

- complete action category/exertion/persistence semantics;
- formal general Skills;
- soft self-learning caps;
- teacher/mentor cap raising or tier unlocking;
- fast exact-action mastery with finite ceilings;
- slower broad transferable improvement;
- one end-to-end sentry learning slice proving the distinction.

Acceptance must prove that repeated sentry fights rapidly improve that fight, only slowly improve combat generally, and eventually reach a sentry-specific plateau that cannot be farmed forever.

## Wave 3 — Survival + Hollow graduation

**Goal:** finish the Hollow as the complete tutorial sandbox.

Scope:

- Health first, then Hydration and Satiety;
- time/exertion-based drain;
- spring/food/healing interactions;
- Hollow POIs needed to exercise the systems;
- sentry combat using real Health;
- at least one non-combat sentry shortcut;
- demonstrate that mastery naturally reduces survival cost by reducing action time.

The Hollow should finish this wave feeling dangerous and mysterious to a new player but routine and efficient to an experienced one.

## Wave 4 — Bellhollow teachers, community and shortcut economy

**Goal:** make the village the first believable learning/social hub.

Scope:

- mundane teachers with wants/flaws;
- village exploration and useful POIs;
- jobs/economy/food/water/equipment where they create decisions;
- teacher availability and lesson tradeoffs;
- magical and mundane shortcuts;
- multiple credible sentry/route solutions.

## Wave 5 — Wren/Kestrel rescue + failed-salvation reveal + Act 1 acceptance

**Goal:** complete Act 1 as a local victory that launches the larger story.

Scope:

- bandit/tower investigation needed for the rescue;
- Story-approved sacrifice motive and causality;
- rescue Wren/Kestrel through accumulated knowledge, skill and mastery;
- catastrophe still occurs;
- establish the post-Act-1 question of how to actually save the world;
- resolve the repeated-rescue/loop-anchor question before Act 2 work;
- full Act 1 rebalance/playtest.

Measure:

- loops to first reset understanding;
- loops to first sentry breakthrough;
- loops to first teacher-raised skill ceiling;
- time saved by exact sentry mastery versus broad combat skill;
- loops to first observed catastrophe;
- loops to successful Wren/Kestrel rescue;
- total fresh-player Act 1 duration;
- whether later objectives become reachable because earlier routes became cheaper rather than because the loop became longer.

Target a first successful Act 1 rescue at roughly **12–20 loops**, subject to playtest rather than scripted deaths.

---

# 12. Act 1 acceptance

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
- manage survival during longer routes;
- beat or bypass the sentry through at least two substantially different approaches;
- observe the catastrophe without advance omniscient countdown knowledge;
- gain increasingly accurate catastrophe knowledge later;
- understand Bellhollow as a community rather than a trainer menu;
- learn that Wren/Kestrel is intended as part of an attempted world-saving sacrifice;
- save Wren/Kestrel as the Act 1 victory;
- experience that the world still ends despite the rescue;
- leave Act 1 with a clear larger question: what actually causes the catastrophe, and how can it be stopped?;
- feel that reaching farther content is possible because early-loop tasks have become dramatically cheaper.

---

# 13. Required agent review before implementation

This plan fixes the high-level direction but deliberately leaves discipline-owned questions open. No implementation wave should silently decide them.

## Agent 10 — Story & Worldbuilding

Review in depth:

- Who orders/enables the sacrifice, and what do they genuinely believe?
- Why is Wren/Kestrel a plausible sacrifice target without becoming a generic chosen-one device?
- What magical theory makes the sacrifice seem capable of saving the world?
- Why does the theory fail?
- How much of that failure should Act 1 reveal?
- What facts belong before/after the first catastrophe, at the bandit camp and at the rescue climax?
- How should Vane/the kidnappers read after the motive is understood: enemy, tragic antagonist, future ally, or something else?
- How should repeated-loop scenes handle the fact that NPCs reset and the protagonist does not?
- What is the strongest Act 1 final scene if the player wins the rescue and still watches the world end?

Agent 10 should propose multiple story models with tradeoffs rather than locking the first plausible answer.

## Agent 20 — Gameplay Mechanics & Balance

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
- what loop-time budgets later regions should demand.

Agent 20 should use real in-loop numbers, name dominant/dominated strategies and distinguish shipped curves from proposed curves.

## Agent 30 — UX / UI / Visual Design

Review:

- how to distinguish Skill, Mastery and Method without three stat dashboards;
- how to show a practice plateau and point the player toward instruction;
- what sentry-specific information is earned and when;
- catastrophe HUD states: unknown → approximate memory → precise learned deadline;
- teacher-gated actions and shortcuts at ~400px and 1.3× text;
- what existing UI should be removed/renamed to pay for new information.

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
- post-Act-1 open questions are explicitly deferred;
- no feature implementation is included in the documentation PR.

## Agent 00 — Planner / Game Director

Collect the reviews, surface Story/Gameplay disagreements for discussion, and update the approved cross-agent contract before assigning implementation. Do not average conflicting designs into an ambiguous compromise.

---

# 14. Principle to preserve into later Acts

Every meaningful region should answer:

1. **What can I discover here?**
2. **What can I learn here?**
3. **What can I repeatedly exploit or overcome here?**
4. **How does knowing this place change future loops?**
5. **What earlier problem had to become cheaper before I could afford the time to reach this one?**

If a region cannot answer those questions, it is probably a corridor rather than a meaningful Loopbound location.

The Hollow is the first demonstration of this structure, not the whole game.
