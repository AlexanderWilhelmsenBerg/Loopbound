# Loopbound — Cross-discipline development plan

This is the canonical cross-discipline design, sequencing and acceptance plan for Loopbound.

Current repository state, merged implementation and accepted specialist contracts outrank stale text in this file. When implementation changes meaningfully, synchronize this plan rather than allowing it to become historical fiction.

---

# 1. Product identity and intended experience

Loopbound is a medieval-fantasy time-loop incremental/idle game where **every death teaches the protagonist something**.

The core progression fantasy is:

> uncertainty → knowledge → planning → mastery

The player should begin each loop with the same body and world state but increasingly better information, techniques, routes, habits and long-term competence.

A successful loop is not necessarily one where the protagonist survives longest. It is one where the player converts limited time into useful permanent understanding.

The game should reward:

- noticing patterns;
- testing hypotheses;
- learning from failure;
- choosing what not to do;
- finding more efficient routes;
- turning prior knowledge into deliberate execution;
- revisiting old locations with new understanding.

The game should avoid:

- repetition that exists only to inflate numbers;
- hidden optimal grinding that teaches nothing new;
- progression layers that duplicate one another;
- large management dashboards before the fiction/player has discovered the systems they represent;
- permanent progression that erases meaningful time pressure.

The fixed catastrophe deadline is a primary strategic resource. Ordinary Skill/Mastery progression should increase efficiency and capability, not arbitrarily extend the loop. Only explicitly approved causal world-state interventions may replace one fixed physical deadline with another.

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

### Minimum Skill → action-performance contract

Agent 40 must not choose what a higher Skill value means during implementation. The minimum Gameplay-owned relationship is:

- **Method chooses the solution profile**: what the protagonist is attempting, including its authored prerequisites, base time/cost, risks and possible outcomes. A Method is not itself a generic progression multiplier.
- **Skill is the primary transferable competence layer.** Relevant Skill must improve performance on unfamiliar as well as familiar problems. Depending on the authored action, that can mean capability/eligibility, success reliability, quality, risk control and/or an appropriate share of execution efficiency. At least one meaningful performance dimension must improve when relevant Skill rises; Skill cannot exist only as an XP/lock bar.
- **Exact Mastery is bounded familiarity with this exact action/route/encounter.** It improves familiar execution within its authored finite endpoint. It may reclaim time or improve reliable exploitation of known openings, but it does not substitute for broad competence and Skill never raises its cap.
- **Broad group Mastery remains the shipped modest execution-familiarity transfer.** Preserve its existing role unless separately changed; do not give it teacher ceilings, capability gates or another full transferable performance curve that duplicates Skill.
- **The systems combine without auto-feeding each other.** A high-Skill protagonist facing an unfamiliar problem (zero exact Mastery) must perform better than a novice; a low-Skill protagonist with high exact Mastery may know a familiar problem extremely well yet still lack broader technique; Methods can change which Skill/Knowledge requirements and performance profile apply.

Do not assume every layer must multiply the same time number. The implementation may preserve existing Mastery timing semantics while Skills affect the broader performance dimensions approved for each action family. Exact formulas and balance constants remain Agent-20 tuning, but these distinct roles are canonical.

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

## 3.3 Exact action/route/encounter Mastery grows quickly and has a hard endpoint

Exact Mastery represents finite familiarity with one authored action, route, routine or encounter. It grows faster than broad Skill because the protagonist is learning a narrow repeated problem.

The sentry is the model case. **Observation grants Knowledge; execution/practice grants exact Mastery.** Watching or surviving long enough to witness an attack can record that attack, tell or phase as legitimate knowledge even if the protagonist fails to counter it, but passive observation alone does not award opponent-specific execution Mastery. Repeated attempts can then teach how to exploit his opening, cadence, positioning, recovery and observed reactions. This exact progress has an **authored finite cap**. Once the cap is reached:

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

Canonical action categories are:

- Explore
- Search
- Gather
- Hunt
- Combat
- Craft
- Study
- Train
- Social
- Stealth
- Travel
- Rest
- Consume
- Treat
- Utility

`Train` covers deliberate physical practice that should not masquerade as Study or real Combat. `Treat` covers healing/first-aid actions with Survival consequences. `Utility` is a legitimate fallback, not a dumping ground for undesigned semantics.

Canonical exertion levels are:

- None
- Light
- Moderate
- Heavy
- Extreme

Exertion is a Survival input. It is not another action category.

Canonical persistence descriptors are:

- loop-local physical outcome;
- persistent knowledge/progress;
- content change/unlock;
- Mastery/Skill practice.

These are descriptors of what an action *can affect*, not direct execution code. One action may legitimately combine several persistence semantics.

Examples:

| Action | Loop-local physical | Persistent knowledge/progress | Content/world unlock | Mastery/Skill practice |
| --- | --- | --- | --- | --- |
| Search the Hollow | No | No | Yes | No |
| Gather known herbs | Yes | No | No | Yes |
| Train swordplay | No | No | No | Yes |
| Tend garden | Yes | Yes | Yes | Yes |
| Read a unique manual | No | Yes | Yes | No |
| Fill a waterskin | No | No | Yes | Yes |

## 4.1 Reuse existing primitives; do not create parallel rule systems

Implementation should extend the existing architecture where the semantics match:

- conditions and effects for content-driven gates/outcomes;
- `ActionMethod` for alternate solutions;
- `PersistentProgress.progress` for generic persistent progress where appropriate;
- exploration milestones for persistent discovery;
- existing task/group Mastery for the familiarity semantics they already own.

General Skills still require explicit persistent semantics of their own where generic progress is insufficient. Survival physical meters require explicit loop-local state. Persisted model changes must define old-save defaults and `repair()` behavior. Existing broad Mastery must not silently seed Skill competence without an Agent-20-approved conversion rule.

New reusable Skill/Survival semantics should not primarily exist as ad-hoc runtime mutation in `src/content/index.ts`. When touched functionality becomes author-facing, prefer validated content primitives and the existing content/event framework. This is a constraint against duplication, not a mandate to refactor unrelated working content.

Agent 40 owns migration implementation, state shape and repair mechanics after the design semantics are approved. Agent 20 owns what historical progress *means* mechanically. Agent 10 owns what remembered story knowledge means. Do not use migration code to invent either answer.

### Dynamic catastrophe deadline architecture constraint

The shipped `doomClock.totalDurationSec` is a useful foundation, but the approved 48h→120h transition makes the current-loop catastrophe deadline meaningfully mutable. Agent 40 owns the implementation shape, but the implementation must satisfy these semantics:

- represent deadline replacement through a **generic, validated content/state primitive** where appropriate, not story-ID conditionals embedded in `Game.ts`;
- the corrected transition **sets the absolute deadline to 120h from loop start**; it must not implement an additive `+72h` operation;
- applying the same transition repeatedly is idempotent and cannot stack extensions;
- save/restore preserves the active current-loop deadline/world state;
- `repair()`/migration handles legacy or malformed mutable-deadline state safely, without granting a corrected state merely because persistent knowledge says the player has achieved it before;
- reset restores the authored uncorrected 48h physical state and tests prove the corrected 120h state does not leak across loops;
- story-specific catastrophe narration remains authored/content-driven and must not stay hard-coded to phrases such as “dusk, day 2” once more than one physical deadline can exist.

This constrains semantics, not TypeScript API names or class structure.

---

# 5. Exploration

Exploration remains a persistent **region knowledge track** that is separate from deposit search and execution.

The current shipped exploration direction from PR #26 remains sound:

- Explore discovers that things exist;
- Search improves or resolves how to exploit a known opportunity;
- Gather/Hunt/etc. execute the physical outcome;
- exploration progress persists;
- physical resources reset;
- milestones can reveal POIs, routes, evidence or journal topics;
- the UI can show progress toward understanding a region without naming undiscovered POIs.

Expansion goals:

- add more authored POIs and useful intermediate milestones;
- use exploration to reveal alternate routes and methods;
- support skill-gated understanding of already discovered things;
- preserve old-region relevance when later skills/magic make new details interpretable;
- keep discovery meaningful rather than turning every region into a generic completion bar.

The target feeling is that the Hollow evolves from:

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

# 7. Action availability and route planning

The game should increasingly reward choosing between several legitimate methods rather than asking whether one linear action is unlocked.

Examples:

- direct combat vs stealth bypass vs magic;
- slow safe route vs fast dangerous route;
- gather locally vs travel to a better source;
- spend this loop learning vs exploit already-known routes;
- use time on recovery vs accept a productive death.

Action availability should normally come from authored conditions and discovered Methods, not from engine-level story ID exceptions.

When a Method is hidden, the UI must not reveal its name, exact future requirements or undiscovered story information merely because the engine knows it exists.

---

# 8. UI / information architecture

The UI should teach the player what persists and what does not without exposing every future system from the beginning.

Preferred information architecture:

- **World** — current location, actions, routes, loop-local physical state and immediate opportunities;
- **Map** — discovered geography/routes and route planning;
- **Memory / Learning** — persistent knowledge, discovered curriculum, Skills, Mastery and related progression, progressively disclosed as those concepts become legitimate;
- **Schools** — magical Aptitude and known school curriculum only after magical learning is established;
- **Admin** — content/debug tooling, not normal player progression.

Do not create one permanent top-level navigation tab per progression system merely because the engine has separate models.

## 8.1 Progressive disclosure

A player should not see a complete Skill tree, all future teachers or all possible Methods before discovering them.

Reveal information when the protagonist has a believable reason to know it.

Examples:

- show `Swordsmanship` after meaningful sword use or instruction makes it a known learning domain;
- show “you are no longer learning much from this” once the player has enough context to understand a plateau;
- show a teacher/source only after they are discovered;
- show exact Mastery completion without revealing hidden encounter phases/Methods that have not been learned.

## 8.2 Mobile requirement

Every primary screen must remain usable around a 400px-wide phone viewport.

Important state must not rely on color alone.

Costs, locks and persistence outcomes should be visible before committing to an action when they materially affect planning.

---

# 9. Narrative integration

Story reveals should increasingly create future gameplay decisions rather than only journal text.

Examples:

- learning that a hidden path exists changes routing;
- observing an enemy tell creates Knowledge that later combines with Skill/Method;
- meeting a teacher creates a future curriculum opportunity;
- understanding ritual structure creates new ways to investigate or disrupt it;
- learning why the catastrophe occurs eventually creates a causal intervention that changes the physical deadline.

NPCs generally reset each loop unless the fiction explicitly establishes otherwise. Persistent protagonist knowledge must not automatically become NPC knowledge or reputation.

Repeated encounters should support variants that acknowledge what the protagonist knows through available dialogue/actions without making NPCs remember prior loops.

---

# 10. Persistence and save compatibility

Persistent systems include intended long-term progression such as:

- Discovery/Knowledge;
- journal facts;
- Skill competence/curriculum state;
- Mastery;
- magical Aptitude;
- permanent accomplishments explicitly authored as persistent.

Current-loop state includes:

- physical resources;
- current location/body state;
- Survival meters;
- temporary buffs/status;
- loop-local world outcomes;
- current physical catastrophe deadline/world-state variant.

Every persisted model change must define:

- fresh-save default;
- old-save repair/migration;
- malformed-state behavior;
- reset behavior;
- serialization round-trip behavior.

Do not increase save version merely because a sparse/defaulted field can be safely introduced through repair. Do increase/migrate when the existing meaning cannot be safely inferred.

---

# 11. Content authoring principles

Prefer data-driven content over engine story exceptions.

New reusable content primitives require:

- model/type definition;
- runtime semantics;
- static repository validation;
- reference validation;
- editable/runtime override validation where relevant;
- tests;
- `CONTENT_AUTHORING.md` documentation;
- persistence consideration if the primitive changes saved meaning.

Do not author throwaway production IDs such as `test_skill` that later pollute saves.

Keep stable IDs stable once they become persistent references.

---

# 12. Implementation sequence

The repository should evolve through narrow vertical slices that leave the game coherent after each merge.

## Slice 1 — Hollow truth, terminology and current tutorial corrections

**Primary implementation owner:** Agent 40. **Design gates:** Agent 00/10/20/30 as needed.

- correct terminology and obvious narrative/UX contradictions around the early Hollow experience;
- ensure current-loop deadline information is not leaked before it is narratively known;
- preserve ordinary time visibility needed for planning;
- keep Mastery player-facing identity truthful;
- fix narrow-screen/text-scaling regressions in the touched surfaces.

Acceptance: the opening loop tells the truth about what the protagonist knows, what persists, and what the player can currently act on.

## Slice 2 — Explicit action semantics

**Primary implementation owner:** Agent 40. **Design gate:** Agent 20.

- add explicit category/exertion/persistence semantics to repository-owned actions and method overrides where needed;
- preserve existing action behavior;
- validate authored semantics;
- preserve existing conditions/effects/ActionMethod behavior;
- avoid ID/animation-name inference and avoid a second rule engine.

Acceptance: authored actions can express the semantics needed by later learning/Survival without story-specific engine exceptions.

## Slice 3 — Finite exact-Mastery endpoint

**Delivery status:** shipped via PR #39.

**Primary implementation owner:** Agent 40. **Design gate:** Agent 20; presentation gate Agent 30.

- hard-cap applicable exact action/task, route/travel-familiarity and encounter Mastery wherever those exact forms currently exist;
- award zero additional exact-Mastery/familiarity progress or execution benefit after the authored endpoint;
- keep broad group familiarity behavior intact unless explicitly changed, including the existing broad travel group;
- keep Skill from raising any exact action/task, route or encounter endpoint;
- add sentry acceptance proving it cannot be farmed for infinite **exact-Mastery** progress;
- add route/travel acceptance proving repeated travel reaches a literal finite local-familiarity endpoint rather than only approaching an asymptote;
- present “fully understood” truthfully where appropriate without leaking undiscovered encounter structure, future moves, hidden Methods, hidden denominators, or undiscovered route/Knowledge information.

Acceptance: applicable exact action/task Mastery, local route/travel familiarity and exact encounter Mastery each have a literal finite endpoint with zero further exact gain after that endpoint; tests cover the shipped route/travel-familiarity path rather than silently omitting it; Skill does not raise those exact endpoints; “fully understood” is observable where appropriate without leaking undiscovered encounter or route information; broad group Mastery remains intact under its existing rules; and the sentry cannot be farmed for infinite exact progress. Discovery/Knowledge still determines whether a route exists or is understood informationally, while exact route Mastery/familiarity represents repeated execution of an already available route. Formal Skill learning/challenge relevance is not required by this slice.

## Slice 4 — General Skill foundation

**Delivery status:** implemented in PR #42 on `feature/slice-4-general-skill-foundation`; pending final independent Agent-50 acceptance and merge.

**Primary implementation owner:** Agent 40. **Design gate:** Agent 20.

- add formal persistent mundane Skill state/definitions separately from Mastery and magical Aptitude;
- add conditions/effects/validation/repair defaults needed for Skill references;
- do not convert historical broad Mastery into Skill without a separately approved rule.

Acceptance: Skill persistence, migration/`repair()` defaults, validation and content references are proven without changing existing gameplay balance. Use either a real future Skill definition (for example Swordsmanship) with **no production earning route yet**, or keep synthetic Skills entirely in automated tests/fixtures. Do not persist a production `test_skill`/throwaway Skill that later needs save-format cleanup.

## Slice 5 — Applied Skill learning + self-taught plateau

**Delivery status:** separate future work; planning is tracked independently and is not part of Slice 4 / PR #42.

**Primary implementation owner:** Agent 40. **Design gate:** Agent 20; presentation gate Agent 30.

- prove one Act 1 Skill through real relevant practice;
- implement the minimum Skill→action-performance contract: Skill improves transferable performance, exact Mastery improves bounded familiarity with the exact problem, existing broad group Mastery remains modest execution familiarity, and Method selects the solution profile rather than acting as another generic progression multiplier;
- implement diminishing learning toward the current ceiling;
- stop productive broad learning at the plateau with no banked overflow;
- keep exact Mastery able to progress independently until its own cap;
- apply challenge relevance to Skill practice so a solved/trivial sentry ceases to be an optimal source of broad Swordsmanship learning even though the encounter remains physically repeatable.

Acceptance: the player can understand “I am still learning this exact problem, but this is no longer teaching me broader technique,” or the reverse, when those states diverge; a higher relevant Skill has a real transferable performance effect even at zero exact Mastery; and a trivialized sentry is not an infinite optimal broad-Skill training target.

## Slice 6 — First teacher-raised ceiling vertical slice

**Primary implementation owner:** Agent 40. **Design gates:** Agent 20 mechanics, Agent 10 teacher fiction, Agent 30 interaction.

- use one believable Bellhollow teacher/curriculum chain;
- earn access through authored prerequisites/demonstration;
- lesson raises learning potential and/or unlocks approved curriculum/Method;
- lesson does not grant completed Skill competence;
- practice afterward proves renewed learning.

Acceptance: the full need → source → instruction → renewed-practice loop works across resets and does not resemble buying XP levels.

## Slice 7 — Method integration

**Primary implementation owner:** Agent 40. **Design gates:** Agent 20 mechanics, Agent 10 fiction, Agent 30 presentation.

- make one later Skill/Knowledge combination reveal or unlock a genuinely different Method;
- preserve hidden-until-known behavior;
- ensure Method changes route/problem-solving rather than adding another generic percentage bonus.

Acceptance: later competence reopens an older problem with a new viable strategy.

## Slice 8 — Survival foundation

**Primary implementation owner:** Agent 40. **Design gate:** Agent 20; UX gate Agent 30.

- add loop-local Health with explicit damage/recovery semantics;
- make at least one existing dangerous action meaningfully interact with Health;
- preserve productive learning on failure where justified;
- establish authoring/state primitives for later Hydration/Satiety without necessarily shipping all three at once.

Acceptance: danger can end a loop before the catastrophe, but a failed dangerous attempt can still be strategically valuable through persistent learning.

## Slice 9 — Hydration + Satiety expedition pressure

**Primary implementation owner:** Agent 40. **Design gate:** Agent 20; UX gate Agent 30.

- add automatic use of carried food/water where appropriate;
- drain through lived time/exertion;
- add discovered supply sources/caches;
- keep meters loop-local;
- avoid click-maintenance.

Acceptance: route preparation and expedition depth matter without turning the game into constant meter babysitting.

## Slice 10 — Dynamic catastrophe intervention vertical slice

**Primary implementation owner:** Agent 40. **Design gates:** Agent 10/20; UX gate Agent 30.

- implement the first causal correction that replaces the 48h catastrophe deadline with the intended 120h corrected deadline;
- preserve same-loop causality rather than permanent inherited correction;
- update story narration/content to reflect the active physical state;
- validate reset/save behavior.

Acceptance: changing the cause changes the current loop's physical deadline, but death resets the world and the next loop begins uncorrected again.

---

# 13. Validation expectations

Every implementation slice should run the checks in `CI_CHECKS.md` appropriate to its touched areas.

At minimum, substantial gameplay/system changes normally require:

- `npm run typecheck`;
- `npm run lint`;
- `npm run validate:content`;
- `npm test`;
- `npm run test:e2e`;
- `npm run build`;
- formatting check;
- production dependency audit;
- resolved-content validation.

Passing automation is necessary but not sufficient. Agent 50 must also review:

- player experience;
- persistence/migration;
- progression integrity;
- narrative consistency;
- usability;
- regression risk.

A changed implementation HEAD requires fresh independent acceptance.

---

# 14. Documentation maintenance

Keep the following synchronized when touched semantics change:

- `plan.md` — cross-discipline roadmap/current slice contract;
- `docs/development-status.md` — live delivered/active ledger;
- `CONTENT_AUTHORING.md` — author-facing reusable primitive rules;
- relevant `docs/gameplay/*.md` — detailed mechanics contracts;
- relevant sprint-planning integration notes — immutable accepted slice contract/history.

Do not rewrite historical planning merely for style. Preserve useful design history while clearly distinguishing what is shipped, what is implemented-but-unmerged, and what remains future design.

---

# 15. Near-term coordination rule

Specialist planning may proceed one slice ahead while implementation is underway, but future planning must not silently mutate the current implementation boundary.

The default flow is:

1. Agent 00 frames the next slice.
2. Agent 10/20/30 provide only the specialist input actually required.
3. Agent 00 reconciles into one accepted implementation contract.
4. Agent 40 implements that contract on one branch/PR.
5. Agent 50 independently accepts the exact implementation HEAD.
6. Only then merge.

If implementation reveals a real contradiction in the accepted plan, stop and route the decision back to the owning discipline rather than silently improvising.
