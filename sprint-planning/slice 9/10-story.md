# Slice 9 — Story & Worldbuilding handoff

**Owner:** Agent 10 — Story & Worldbuilding  
**Mode:** Slice-9 Hydration, Satiety & exertion planning  
**Status:** Story contract complete; planning only

## Reviewed repository state

This handoff was grounded in current Forgejo state, not prior chat state.

- Exact reviewed `main`: `331aa252753a8279a56c2a44b0ed34963336c3f2`.
- Exact Slice-9 planning HEAD reviewed immediately before this Story handoff: `721d57ab821741428a382565e3169f2a5db37cf5`.
- Latest reviewed Slice-8 implementation HEAD: `c9b3c5304451ef77cc719a9c7c23f77e5b8bd734` from Forgejo PR #9.
- At the reviewed Slice-9 planning HEAD, neither `20-gameplay.md` nor `30-ux.md` existed. Their absence is not a Story blocker.
- Slice 7 is shipped.
- Slice 8 planning is complete and merged.
- Slice 8 implementation is proceeding separately and was **not** independently accepted at this review point.
- Slice 9 planning intentionally runs concurrently with Slice 8 implementation.
- Agent 00 must reconcile this handoff against the actual independently accepted Slice-8 implementation before declaring Slice 9 implementation-ready.

Relevant current truth reviewed includes `AGENTS.md`, `plan.md`, `CONTENT_AUTHORING.md`, `CI_CHECKS.md`, `docs/gameplay/survival.md`, `docs/gameplay/combined_Task.md`, the merged Slice-8 planning contract, the current Slice-8 implementation, current Hollow/Bellhollow content, current exploration/Journal Knowledge, and current reset/death semantics.

The latest reviewed Slice-8 branch already authors the west-sentry Health danger and the Hollow action **Rest and tend yourself**, while Health remains loop-local and fatal mid-action ordering preserves only legitimate lived execution before normal death settlement. Those are implementation observations, not permission for Slice 9 to redesign Health.

---

## Story purpose

Slice 9 gives the protagonist two ordinary bodily needs that become strategically important only after the player has become good enough to stay alive and travel farther:

> **I can survive the fight now, but this longer route needs water.**

Then later:

> **I can stay out longer, but now food planning matters too.**

Hydration and Satiety are not supernatural penalties imposed by the loop. They are simply the needs of the protagonist's current body.

The amulet resets that body. It does not make the body stop being human.

The fiction therefore remains:

> **The body resets. What the protagonist learned about keeping it alive does not.**

Hydration and Satiety are current-body physical state. They are not permanent progression stats, hidden attributes of the amulet, or evidence that the protagonist is becoming physiologically superhuman.

Permanent improvement comes from knowing:

- where reliable water is;
- where ordinary food can be obtained;
- which route passes those sources efficiently;
- which supplies should be carried before leaving;
- which journeys are long or strenuous enough to require preparation;
- which caches or provisioning opportunities are worth detouring for.

The protagonist becomes better prepared, not permanently less thirsty or hungry.

---

# 1. Hydration fiction

Hydration represents the protagonist's ordinary need for water during lived time.

The protagonist gets thirsty because they are walking, fighting, searching, training, carrying out work and spending hours awake in a body that still sweats, breathes and needs water. The time loop does not suspend this need.

Story does **not** require a detailed dehydration simulation or a sequence of medical stages.

The useful fiction is simple:

- at healthy levels, thirst is background routine;
- as water runs low, the protagonist becomes consciously thirsty;
- when severely depleted, the body begins to falter;
- if the protagonist remains critically without water, that physical collapse can begin harming Health;
- if Health reaches zero from that harm, normal Health/death semantics apply.

Zero Hydration is therefore **not** “the thirst meter touched zero, so magic kills you.” It means the protagonist has gone too long without enough water and the current body is beginning to fail.

Hydration should feel like the sharper, earlier expedition pressure because water is needed more frequently than a full meal plan.

---

# 2. Satiety fiction

Satiety represents whether the current body has been fed well enough to sustain continued activity.

It is deliberately broader than calories, nutrition, macros, meal composition or body weight.

The protagonist becomes hungry because they have spent meaningful lived time acting, travelling and working. Heavy physical effort can make food matter sooner, but Satiety is still the slower pressure compared with Hydration.

Story does not require several starvation stages.

The useful fiction is:

- ordinary hunger is initially an inconvenience and warning;
- prolonged lack of food leaves the protagonist increasingly weak and poorly sustained;
- critical prolonged hunger can eventually begin harming Health;
- this harm should be slower and narratively less immediate than severe thirst;
- if Health reaches zero because critical hunger continues, normal Health/death semantics apply.

The player is planning expedition provisions, not micromanaging diet.

---

# 3. Introduction order and narrative relevance

The established Survival order remains:

1. Health;
2. Hydration;
3. Satiety.

This order is **relevance-driven**, not loop-number-driven.

## Health first

Health becomes relevant because the protagonist encounters credible bodily danger: principally the west sentry in the current Act-1 route, plus later hazards.

Slice 9 does not change that fiction.

## Hydration second

Hydration becomes fictionally relevant when the protagonist can survive long enough, travel far enough and spend enough lived time away from an immediately convenient water source that **leaving without water changes the route decision**.

The trigger is success:

- the sentry no longer ends every attempt immediately;
- Hollow exploration, Bellhollow travel and deeper routes begin occupying meaningful portions of the loop;
- a player who once died before thirst mattered can now live long enough for water planning to matter.

No NPC needs to announce a “Hydration system,” and Story does not require an arbitrary “Loop N” reveal.

## Satiety third

Satiety becomes fictionally relevant only when the protagonist's improved route knowledge and water planning let them remain active long enough that an ordinary meal becomes an expedition-planning concern.

The desired escalation is:

> survive the danger  
> → plan around water  
> → learn reliable refills  
> → stay out long enough that food matters too.

Satiety should not be front-loaded merely because the model contains the value.

---

# 4. Ordinary water sources

Slice 9 does **not** need a new magical water location.

Current Act-1 canon already contains two strong mundane anchors.

## The Hollow — The Cold Spring

The existing Hollow exploration content already authors:

- `poi_hollow_spring`;
- title: **The Cold Spring**;
- a spring rising “cold and clean under the north bank”;
- persistent Journal discovery when the protagonist finds it.

This is the strongest first water source for Slice 9 because it already satisfies the core Loopbound progression:

> unknown place  
> → discovered source  
> → remembered source  
> → planned refill stop  
> → eventually part of a solved provisioning route.

Story truth:

- the water is ordinary clean spring water;
- discovering the spring is legitimate persistent Knowledge;
- the spring itself physically exists again each loop because the world resets;
- water taken from it during a loop is physical current-loop supply;
- knowing exactly where the spring is remains with the protagonist.

Do not magicalize the spring merely because the Hollow later has deeper magical significance.

The existing herb-bank fiction near the spring may acquire later reinterpretation, but ordinary drinking water does not need a supernatural explanation.

## Bellhollow — the public well

Bellhollow's public well is already established in current Story documentation as:

- ordinary village infrastructure;
- a gossip and chore hub;
- part of the village's lived daily rhythm.

It is not yet an authored Bellhollow exploration POI in current content.

Story nevertheless approves it as the obvious safe village water source for Slice 9.

If implementation needs a Bellhollow refill interaction, use the **existing Bellhollow location** and the already-established public well rather than inventing another water landmark.

The well should remain mundane. Its importance comes from reliability, safety and location, not magic.

Because Bellhollow is a lived community, Story does not require the protagonist to make an implausible revelation such as “wells contain water.” If Gameplay/UX wants a discovery boundary for the exact refill interaction or shortest route to it, that boundary must remain consistent with the protagonist's existing familiarity with Bellhollow.

---

# 5. Carrying water

Routine water should be carried physically.

The approved Survival/Routine direction already uses ordinary concepts such as water pouches or waterskins. Story supports that abstraction.

The protagonist can plausibly:

- fill an ordinary waterskin/pouch at the Hollow spring or Bellhollow well;
- carry the filled supply on the expedition;
- drink from it during ordinary pauses in travel/work;
- run out if they failed to bring enough.

No water teleports from a remembered source into the protagonist.

Knowledge of a source does not grant water. The protagonist must still physically reach or provision from that source in the current loop.

Story does **not** require a detailed container-management system. A waterskin/pouch can be represented as part of the ordinary water-supply abstraction if Gameplay chooses.

However, any physical container used in the fiction is itself current-world/current-loop physical equipment. Slice 9 must not imply that a container persists because the player remembers owning it.

The current authored game does not yet have a water-container resource or a canonical intact waterskin cache. Agent 00/Gameplay must settle the minimal acquisition representation. In particular, do not silently claim the old hunter's rotted pack contains a pristine eternal waterskin unless new content deliberately authors that fact.

---

# 6. Minimum mundane food fiction

Current shipped content has no authored food resource.

Slice 9 therefore needs a minimal food fiction, but **not** a food economy simulation.

The smallest believable Act-1 answer is Bellhollow's existing ordinary village life:

- the market already exists as a village economy location/system;
- current Story canon says Bellhollow's bakers sell out during the day;
- Toren Vale is established as a hunter/trapper who supplies the village with meat and hides;
- the village is explicitly intended to give the player survival reasons to return, including food.

For Slice 9, ordinary expedition food can therefore be abstracted as **simple travel provisions / food portions** obtained in Bellhollow.

Fictionally these can mean unremarkable portable fare such as bread, cheese, oatcakes, dried fruit or other locally plausible provisions. The exact ingredient list is not gameplay truth and should not become a nutrition catalogue.

Story does not require:

- recipes;
- cooking;
- meal quality;
- spoilage;
- separate protein/carbohydrate values;
- shopping dialogue for every portion;
- a dedicated food shop location.

A single ordinary food-supply abstraction is enough for the slice.

## Why Bellhollow is the right minimum source

Hydration is meant to matter before Satiety.

The Hollow already gives the protagonist an early discovered water source.

Making the minimal reliable food source Bellhollow preserves the escalation:

- the player learns that water can be solved locally;
- longer excursions encourage deliberate provisioning through the village;
- Satiety becomes part of planning once the player is already capable of moving between known hubs and deeper routes.

That is more useful than adding an arbitrary edible bush beside the starting point merely so both meters have identical solutions.

## Existing future/secondary food fiction

Current canon also supports later or optional food sources:

- Toren's hunting knowledge and village meat supply;
- the Hollow game trail;
- bandit provisions;
- later learned hunting/foraging routes.

These are valid future authoring hooks, but Slice 9 does **not** need to pull forward a hunting, butchering or cooking system merely to make Satiety functional.

The old hunter campsite is not an approved fresh-food cache. Current content describes an abandoned campsite, rotted pack and old sword. Do not turn that into endlessly edible forgotten provisions without new Story authoring.

---

# 7. Auto-consumption fiction

Routine auto-consumption is an abstraction of ordinary competent self-care.

It means:

> The protagonist brought water and food, knows they need them, and takes ordinary sips or bites during the lived time already represented by travel, work, waiting or rest.

It does **not** mean:

- supplies teleport from a source;
- the amulet feeds the protagonist;
- the protagonist discovers food they never carried;
- a rare potion is silently swallowed because a meter crossed a threshold;
- every sip requires a new player command.

The protagonist is a person, not a Tamagotchi with a “drink” button every few minutes.

## During lived activities

For long ordinary activities, travel and Rest, the fiction comfortably supports routine consumption occurring during natural pauses already abstracted inside the action's lived time.

For immediate dangerous action, Story should avoid prose implying the protagonist casually uncorks a waterskin while a sword is striking at them. If mechanical auto-use can occur during a long committed dangerous interval, Agent 00/Gameplay should choose an implementation interpretation that preserves plausibility—e.g. the supply represents routine consumption around the lived interval or at a safe pause rather than literal mid-swing drinking.

Story does not own the exact tick/threshold rule.

## What should be visible in prose

Routine food/water use should normally be low-drama.

Occasional concise feedback is enough:

- taking a drink from the carried pouch;
- eating some of the packed provisions;
- discovering the carried water is gone.

Do not turn every automatic portion into a narrative event.

---

# 8. Routine versus special consumables

Slice 9 must establish a clean fictional boundary.

## Routine supplies

Suitable for routine auto-consumption:

- ordinary clean water;
- ordinary carried food portions/rations;
- other explicitly authored mundane provisions whose sole purpose is routine Hydration/Satiety support.

## Special supplies

Do **not** assume routine auto-consumption for:

- potions;
- magical food;
- rare medicines;
- antidotes;
- scarce healing supplies;
- expensive or quest-relevant provisions;
- any future consumable whose timing is itself a strategic decision.

The existence of an auto-use path for mundane water/food must not silently create a general “consume anything when low” fiction.

---

# 9. Critical-depletion causality

Hydration/Satiety reaching zero does not cause arbitrary instant death.

## Severe thirst

The narrative cause is bodily failure from prolonged lack of water.

Keep it broad:

- thirst becomes severe;
- the protagonist struggles to continue normally;
- if deprivation continues, the body begins taking real harm;
- Health can fall;
- at Health zero, normal death/reset semantics resolve the loop.

No detailed electrolyte model, organ-stage simulation or medical countdown is needed.

## Prolonged hunger

The narrative cause is the body becoming increasingly unable to sustain continued activity.

Keep this slower and less acute than thirst:

- hunger becomes serious;
- prolonged deprivation weakens the current body;
- continued critical hunger can eventually harm Health;
- at Health zero, normal death/reset semantics resolve the loop.

Do not introduce a separate starvation-death subsystem.

## Death does not become a learning reward

A player who intentionally waits without food/water until Health reaches zero has not thereby discovered meaningful new Knowledge.

Death itself grants nothing.

Only legitimate lived experience from the route before death may persist according to existing systems.

“Now I know starvation kills me” is not a farmable progression currency.

---

# 10. Exertion fiction

Existing actions already carry exertion classifications.

Story supports exertion changing Hydration/Satiety pressure because harder physical work makes the current body consume water and fuel faster.

The fiction is ordinary:

- strenuous movement generates more heat and sweat;
- sustained effort increases breathing and fluid need;
- hard physical work uses bodily energy faster than sitting quietly;
- therefore a hard route consumes provisions sooner than an equally long quiet one.

Exertion is a modifier on these existing needs.

It is **not** a new Survival resource.

Do not introduce:

- Stamina;
- Fatigue;
- an Exhaustion meter;
- a separate “energy” bar.

If prose uses words such as “tired” or “winded,” they are momentary descriptive texture, not proof of a hidden fourth Survival system.

Gameplay owns actual exertion multipliers and rates.

---

# 11. Rest interaction

Slice-8 Rest is established as physical recovery:

> **Rest and tend yourself.**

Slice 9 does not rewrite that fiction.

Rest means the protagonist stops pushing the injury, cleans/binds what they can and gives the body time to recover.

Once Hydration/Satiety exist, Rest still consumes **lived time**.

A resting body continues to need water and food.

Therefore:

- Rest may still aid Health exactly as Slice 8 ultimately accepts;
- Hydration/Satiety continue to progress according to their approved mechanics while that lived time passes;
- ordinary carried water/food may be consumed during Rest if routine auto-use rules say they are available;
- Rest does not suspend metabolism;
- Rest does not create water or food;
- eating/drinking does not grant extra loop time.

This makes an injured player face a believable planning tension:

> I can spend time recovering here, but that time still consumes the supplies I need for the route.

That tension is desirable. It does not require changing the established Health-recovery fiction.

---

# 12. Reset semantics

Hydration and Satiety follow the same physical-world truth as Health.

At normal next-loop creation:

- the protagonist receives the reset body;
- Hydration returns to its new-body baseline;
- Satiety returns to its new-body baseline;
- current-loop thirst/hunger consequences are gone;
- physical water carried in the ended loop does not persist;
- physical food carried in the ended loop does not persist;
- consumed supplies are not “remembered into existence” in the next loop;
- world supplies/NPC provisioning actions reset to their ordinary loop-start world state.

The amulet resets the body/world state. It does not create a persistent pantry.

NPCs do not remember:

- giving the protagonist water last loop;
- selling/giving them food last loop;
- seeing them drink/eat last loop.

That remains true unless a separate existing canon rule explicitly gives an NPC cross-loop awareness.

---

# 13. Persistent supply Knowledge

The protagonist may retain legitimate Knowledge about supplies even though the physical supplies reset.

## Explicit current example: Hollow spring

`poi_hollow_spring` is already a persistent Journal discovery.

The protagonist can remember:

- where the spring is;
- that it is usable ordinary water;
- how it fits into a route.

That Knowledge should become more valuable after Hydration exists; Slice 9 should not require rediscovering the spring every loop.

## Bellhollow well

The public well is stable village infrastructure and may support remembered route/provisioning knowledge.

Because the protagonist has pre-existing Bellhollow context, Story does not require an artificial revelation that the well exists. Agent 00/Gameplay/UX should reconcile any authored discovery gate with current Bellhollow familiarity.

## Food sources and caches

Persistent Knowledge may include:

- that Bellhollow is a reliable place to provision ordinary food;
- the timing/location of a useful market/baker source if Gameplay authors such constraints;
- known bandit provisions after legitimate discovery;
- known future hunting/foraging locations;
- specific discovered caches.

The physical contents reset.

## Preparation Knowledge

The protagonist can plausibly remember practical conclusions such as:

- this route is too long to leave without water;
- this expedition needs food as well as water;
- the spring is worth visiting before taking the western route;
- Bellhollow is the reliable provisioning stop before a deeper departure.

Story supports these as retained planning knowledge when they arise from genuine lived experience.

Agent 20 owns whether that is represented mechanically as Journal Knowledge, Routine prerequisites, route planning, or simply player-visible learned world state. Do not create a new permanent “survival wisdom” stat merely to store it.

---

# 14. Fixed-deadline boundary

The ordinary loop remains **48 in-loop hours**.

Hydration and Satiety compete for that same time budget.

They do not change it.

Story must not imply that:

- drinking adds hours to the catastrophe clock;
- eating extends the loop;
- surviving efficiently delays the catastrophe;
- permanent survival progression lengthens the body's allotted timeline.

Food and water help the protagonist remain physically capable **within** the time they already have.

The separately approved future causal deadline change remains what current canon says it is: an intervention in the physical cause of the deadline, not a Survival upgrade.

That distinction must stay explicit.

---

# 15. Tone and narrative presentation

Hydration/Satiety should feel grounded and mundane.

That mundanity is useful.

Loopbound contains time loops, ancient magic and world-ending stakes; ordinary thirst and a wrapped meal make the protagonist's current body feel tangible.

Avoid melodrama for routine states.

Good tone:

- “Your throat is dry. The spring is twenty minutes back.”
- “You packed for the road this time.”
- “The last of the water is gone.”

Avoid treating every low meter as a cinematic medical emergency.

Likewise, normal eating/drinking does not need dialogue unless a particular supply source or NPC relationship makes it narratively useful.

The strongest Story value is in **place attachment**:

- the Hollow spring changes from scenery into a reliable lifeline;
- Bellhollow's well becomes part of the village rhythm and route planning;
- Bellhollow food makes returning to the community practically useful;
- later caches and supply sources tell stories about the people who placed or use them.

---

# 16. Explicit exclusions

This Story handoff does not introduce or authorize:

- Fatigue;
- Stamina;
- sleep;
- temperature;
- encumbrance;
- disease;
- detailed nutrition;
- calories;
- macros;
- body weight;
- persistent metabolism upgrades;
- permanent thirst resistance;
- permanent hunger resistance;
- new Health progression;
- a food-shop simulator;
- a cooking system;
- a meal-quality system;
- spoilage simulation;
- a separate starvation/dehydration death subsystem;
- magical ordinary water;
- magical ordinary rations;
- a new survival teacher;
- an NPC who remembers prior-loop meals;
- a new Hollow region solely to host water/food;
- a new Bellhollow region solely to host water/food.

Health remains owned by Slice 8 except for the already-approved fact that prolonged critical Hydration/Satiety depletion can harm it.

---

# 17. Story acceptance truths for Agent 00

Agent 00 can treat the following as settled Story truth:

1. Hydration and Satiety are ordinary needs of the current body and reset with it.
2. Hydration is the earlier/faster expedition pressure; Satiety becomes relevant later because successful players remain active longer.
3. Introduction is relevance-driven, never tied to arbitrary loop count.
4. The **Hollow Cold Spring** is the canonical first discovered water source and is already authored as persistent Journal Knowledge.
5. The **Bellhollow public well** is already established Story canon and is approved as ordinary safe village water without inventing a new location.
6. Ordinary water is mundane.
7. Water must be physically acquired/carried in the current loop; knowing a source does not grant water.
8. Story supports an ordinary waterskin/pouch abstraction but does not require a container-management subsystem.
9. The minimum Slice-9 food fiction is ordinary **Bellhollow travel provisions / food portions** supported by the existing market/bakers/community.
10. Slice 9 does not require hunting, butchering, cooking, nutrition or food-shop simulation.
11. Routine water/food may auto-consume because the protagonist naturally eats/drinks during lived activities; this is abstraction, not teleportation.
12. Rare, magical, medical or strategically valuable consumables are not routine auto-use items by default.
13. Zero Hydration/Satiety does not kill instantly; prolonged critical deprivation harms the body and may reduce Health.
14. If that Health reaches zero, normal Health/death/reset semantics apply.
15. Deliberate starvation/dehydration is not a Knowledge source.
16. Higher exertion means the body needs water/food sooner; it does not create Stamina/Fatigue/Exhaustion.
17. Slice-8 Rest remains physical recovery but still consumes lived time; bodily needs continue during Rest.
18. Physical supplies reset; legitimate source/route/preparation Knowledge may persist.
19. NPC physical behavior and memories reset normally.
20. Hydration/Satiety never extend the normal 48-hour catastrophe deadline.

---

# 18. Dependencies and questions for Agent 00

These are **cross-discipline integration matters**, not Story-owned blockers.

## Gameplay-owned

Agent 20 must settle:

- exact Hydration/Satiety drain rates;
- exact exertion multipliers;
- auto-consumption thresholds;
- quantity/value represented by one water/food supply unit;
- exact critical-depletion-to-Health rates;
- whether auto-use resolves continuously, at safe sub-intervals or at another mechanically coherent boundary;
- minimal acquisition/carrying mechanics for water containers;
- whether Bellhollow's public well requires a new authored interaction/POI versus an existing-region action;
- exact food acquisition action/resource representation;
- whether any secondary cache/source is necessary for Slice-9 route balance;
- exact mechanical representation of retained preparation/source Knowledge.

## UX-owned

Agent 30 must settle:

- when Hydration and then Satiety become visible;
- how the player understands why a meter became relevant;
- how carried routine supplies are presented;
- how auto-consumption is communicated without notification spam;
- how zero/critical depletion and resulting Health harm are communicated;
- how source Knowledge versus current-loop physical inventory is kept legible;
- mobile/desktop presentation.

## Agent-00 integration

Agent 00 must:

- reconcile all three specialist files when present;
- reconcile Slice 9 against the **independently accepted** Slice-8 implementation, not merely the currently reviewed active PR;
- preserve whatever exact Health/death/Rest ordering survives Slice-8 acceptance;
- ensure Bellhollow water/food additions remain a community/provisioning function rather than turning the village into a survival-menu screen;
- prevent mechanics from treating source Knowledge as physical inventory;
- prevent auto-consumption from applying indiscriminately to special consumables;
- ensure the final implementation plan does not invent extra Story locations or systems simply because they are convenient technically.

No unresolved Story-owned blocker remains.

STORY READY
