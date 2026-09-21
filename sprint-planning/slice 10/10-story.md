# Slice 10 — Story & Worldbuilding handoff

**Agent:** 10 — Story & Worldbuilding  
**Mode:** wider Hollow/Bellhollow content planning  
**Workspace:** `mcp/slice-10-readiness`  
**Repository authority:** Forgejo `alexander/Loopbound`  
**Planning only:** no source implementation, no Slice-9 implementation changes, no merge

---

## 1. Story position

Slice 10 should **not** make the Act-1 map much bigger.

The current Hollow and Bellhollow already contain enough authored places, people and discoveries to prove the intended loop fantasy. The stronger Story move is to make a very small subset of those existing facts become useful in combination.

The desired repeated-loop evolution is:

> **I survived here** → **I know what is here** → **I know which parts matter** → **I can prepare and leave efficiently.**

The Hollow should become a launch route because the protagonist remembers where the water is, where the sword is, how the sentry watches, and which Bellhollow lane avoids wasted travel. Bellhollow should feel useful because people there are living their ordinary roles, not because another trainer menu has appeared.

This handoff therefore proposes **no new region**, **no new teacher**, **no new broad Skill**, and **no new alternate Method**.

The production proof is built primarily by connecting already-authored content.

---

## 2. Current-state audit

Audit baseline was current `main` at `e82f1307582f713afa859044b4bbfcfb3cada856`, with Slice-9 planning merged. Slice-9 implementation was separately active and moving while this Story pass was written, so its in-progress branch is evidence only; final Slice-10 readiness must reconcile against the independently accepted implementation.

### 2.1 The Hollow already has meaningful place Knowledge

The current `amulet_hollow` exploration track already reveals:

| Existing POI | Existing truth | Current Story/use value |
| --- | --- | --- |
| `poi_hollow_spring` — **The Cold Spring** | persistent Journal Knowledge | canonical Slice-9 water source; already a strong Survival/route anchor |
| `poi_hollow_deadfall` — **The Storm Deadfall** | persistent discovery + wood access | useful resource fiction; does not need further Slice-10 expansion |
| `poi_hollow_herb_banks` — **The Herb Banks** | persistent discovery + herb access | useful resource fiction; potentially supports Bellhollow treatment indirectly without needing a new medicine system |
| `poi_hollow_campsite` — **The Old Hunter's Campsite** | persistent place Knowledge | already unlocks first sword discovery and later fast retrieval |
| `poi_hollow_game_trail` — **The Deer Trail** | persistent observation with an unresolved Tracking-shaped requirement | deliberately **not** promoted in Slice 10; doing so would drag in another Skill/teacher chain |
| `poi_hollow_shrine` — **The Shrine Stones** | persistent long-range mystery | remains an Act-2/Act-3 seed; no Slice-10 payoff should spoil it |
| `poi_hollow_west_watch` — **The Western Watch Route** | exact retained sentry observation | already provides discovery truth for the sentry's slip-past Method |
| `poi_hollow_surveyed` | persistent completion | proof the player can fully learn the opening laboratory |

The Hollow therefore does **not** have a POI-count problem. It has a **payoff-density** problem: several good discoveries exist, but only some currently alter the player's preparation route.

### 2.2 Existing Knowledge already compresses physical work

The Old Hunter's Campsite is already an excellent Loopbound example.

On first discovery, the protagonist must find and scavenge the abandoned sword. Once its location is genuinely learned, the existing `act_get_known_sword` retrieves it in the current loop without repeating the original search.

That is the right fiction:

> The sword does not persist. The protagonist remembers exactly where it will be.

Slice 10 should preserve this as a reference pattern rather than inventing a second cache system.

### 2.3 The sentry already has the alternate-Method proof Slice 10 needs

The current sentry already supports substantially different approaches:

- `method_sword`;
- `method_evocation`;
- `method_slip_past`.

The important Slice-7 boundary is already correctly represented:

- `poi_hollow_west_watch` is the retained **discovery** that makes “Slip past him” known;
- Serah's quiet-footwork lesson provides the separate persistent **capability**;
- the Method remains absent until the approach is legitimately discovered;
- capability and discovery do not grant one another.

Story does not need a fourth sentry Method merely to satisfy the word “Method” in Slice 10.

### 2.4 The Hollow/Bellhollow route already exists

Current route fiction and travel edges already establish:

- Hollow ↔ Bellhollow;
- Hollow → Forest Path;
- Bellhollow → Forest Path.

Bellhollow is reachable before the sentry is solved, which is important: the player can deliberately spend loop time on preparation, instruction, supplies or recovery instead of treating the village as a reward after combat.

### 2.5 Bellhollow already has strong community fiction but a teacher-heavy shipped action list

Bellhollow is well established in Story as:

- a market village;
- a place of bells, tradespeople and gossip;
- a watch/road hub;
- the protagonist's local community;
- a place where ordinary people remember Vane's former generosity.

Existing recurring figures include:

- **Maren** — herbalist, practical healer, Life bridge;
- **Poll** — tinker, practical mechanisms, Magitek bridge;
- **Old Sema** — literacy/glyph foundations;
- **Serah Rook** — retired road guard who trains the watch;
- ordinary market/watch/carter/baker households in the surrounding fiction.

However, the currently authored action list is disproportionately instructional:

- Glyph lessons;
- Assist Maren;
- Haunt Poll's workshop;
- Serah's Swordsmanship correction;
- Serah's quiet-footwork lesson.

The fiction says “community”; the current interactable slice can still read as “teacher row.”

That is the main Bellhollow Story gap Slice 10 should address.

### 2.6 Bellhollow already has useful exploration Knowledge

Bellhollow currently reveals:

- `poi_bellhollow_back_lanes` — **The Back Lanes**;
- `poi_bellhollow_bell_loft` — **The Bell Loft**;
- `poi_bellhollow_carters_yard` — **The Carter's Yard**.

The Back Lanes are especially important because the existing Journal text already claims they shorten a village crossing. That is currently Story-rich but mechanically underused.

The Bell Loft and Carter's Yard can remain environmental/investigative texture in Slice 10. Giving every discovered place a new mechanic would turn exploration into a checklist.

### 2.7 Slice-9 Story contract already supplies the minimum Survival fiction

Merged Slice-9 planning establishes:

- **The Cold Spring** as the first persistent water-source Knowledge;
- ordinary carried water as loop-local physical supply;
- ordinary **Bellhollow travel provisions** as the minimum food fiction;
- Bellhollow's public well as valid village canon but **not required** by the minimum Slice-9 production slice;
- physical supplies reset;
- source/preparation Knowledge persists only through legitimate retained systems;
- NPC stock, behavior and memory reset normally.

Slice 10 should build on that rather than create a second food/water subsystem.

---

## 3. Proposed minimal content set

The smallest coherent Story package is:

1. **Preserve and foreground The Cold Spring as the Hollow's water/preparation POI.**
2. **Preserve the Old Hunter's Campsite as the learned sword-retrieval POI.**
3. **Preserve the Western Watch Route as the discovery source for the existing slip-past Method.**
4. **Turn Bellhollow's already-authored Back Lanes Knowledge into a real route-shortcut payoff.**
5. **Give Maren one ordinary healer/community interaction, not another curriculum tier.**
6. **Use Slice-9 Bellhollow travel provisions as ordinary market/baker life.**
7. **Add no new teacher and no new alternate Method.**

That is enough to demonstrate:

- Knowledge;
- physical supplies;
- Health;
- Hydration/Satiety;
- Skill;
- Mastery;
- Method discovery;
- route optimization;
- NPC reset;
- ordinary community life.

Anything beyond this package should have to justify itself against Slice 10's “smallest set” rule.

---

## 4. Exact POIs

### 4.1 The Cold Spring — keep and use

**Existing id:** `poi_hollow_spring`

Story function:

- first remembered water landmark;
- early proof that exploration changes later Survival planning;
- part of the mature launch route;
- a mundane place whose value changes because the protagonist changes.

No new spring lore is required.

The spring should remain exactly what it appears to be in Act 1: cold, clean local water. Do **not** turn it into a magical spring to make it seem important.

Repeated-loop feeling:

> First loop: water in the woods.  
> Later loop: the exact place I fill before I leave.

Persistent:

- source/location Knowledge through the existing Journal topic.

Loop-local:

- water actually carried;
- Hydration;
- time spent filling;
- any current-loop route state.

### 4.2 The Old Hunter's Campsite — preserve the existing compression proof

**Existing id:** `poi_hollow_campsite`

No new cache or ration stash is required.

Its current sequence already tells the right story:

1. explore enough to find the campsite;
2. discover the abandoned sword;
3. remember its exact location;
4. in later loops retrieve the physical sword quickly.

That is a model Slice-10 POI because one discovery changes future preparation without pretending the physical object survived reset.

Persistent:

- campsite/sword-location Knowledge;
- any existing intended Mastery.

Loop-local:

- possession of the sword.

### 4.3 The Western Watch Route — keep as observation, not a teleport route

**Existing id:** `poi_hollow_west_watch`

This remains the exact environmental observation that teaches:

- where the sentry stands;
- when he turns;
- when coverage thins;
- that slipping past him is a real approach.

It does **not** teach quiet footwork. It does **not** make the sentry disappear. It does **not** mean the player automatically has the capability to execute what they observed.

Persistent:

- exact Journal Knowledge of the watch route;
- separately learned quiet-footwork capability.

Loop-local:

- whether the sentry has actually been bypassed/defeated this loop;
- the physical state of the route.

### 4.4 Bellhollow's Back Lanes — promote existing Knowledge into the one Slice-10 shortcut

**Existing id:** `poi_bellhollow_back_lanes`

This should be Slice 10's one explicit shortcut proof.

Fiction:

The market square is the obvious route through Bellhollow, but it is bad for someone who is trying to leave quickly: carts stop, livestock bunch at the lane mouths, people cross between stalls, and the main road bends around the cooperage yard.

The protagonist eventually learns that the service lanes **behind the cooperage** connect the relevant sides of the village more directly.

Nothing supernatural happens.

Nobody opens a magic door.

The village has not changed.

The protagonist now knows which turn to take.

That is the exact intended feeling:

> **I know this terrain now.**

The shortcut should affect only travel that plausibly contains a Bellhollow crossing/departure. It must not mysteriously shorten the forest beyond the village.

The current Journal prose says:

> “The market square is not the only way through the village. The lanes behind the cooperage cut a good ten minutes off any crossing.”

That wording is already a numerical Story promise. Gameplay owns the actual time effect. Agent 00 must reconcile the two disciplines before implementation:

- if Gameplay selects a ten-minute saving, the existing prose can stand;
- if Gameplay selects another saving/representation, Story should revise the Journal wording so it remains truthful rather than preserving a decorative false number.

Persistent:

- Back Lanes Knowledge.

Loop-local:

- current position;
- current travel execution;
- lived Survival cost.

### 4.5 POIs deliberately not expanded in Slice 10

**The Bell Loft** remains orientation/world texture.

**The Carter's Yard** remains evidence/community texture and must not become a shortcut into Slice-11 rescue truth.

**The Deer Trail** remains an unresolved Tracking-shaped observation. Slice 10 should not invent Toren instruction merely to activate it.

**The Shrine Stones** remain a long-range seed. No early portal/prison/glyph cosmology reveal.

**Storm Deadfall / Herb Banks** remain useful resource locations. They do not each need another story branch.

This is intentional restraint, not unfinished Story work.

---

## 5. Bellhollow community interaction

### 5.1 Add one ordinary Maren treatment interaction

Slice 10 should use **Maren in the role Bellhollow already knows her for: keeping people alive**.

This is not a new teacher chain.

This is not “First Aid Trainer.”

This is an ordinary current-loop service available when the protagonist arrives hurt.

Story-facing interaction:

**Provisional authored action id:** `act_maren_treat_wounds`  
**Location:** `village_bellhollow`  
**Availability fiction:** protagonist is currently injured; Maren is present doing her normal work.

Mechanical duration, restoration amount and any resource/currency cost are Gameplay-owned.

Story supports reusing existing ordinary resources if Gameplay wants a cost:

- time;
- existing herbs;
- existing gold;

but Slice 10 should **not** introduce a new medicine inventory, potion currency or treatment Skill merely for this interaction.

The action should compete narratively with the Hollow's self-treatment:

- **Rest and tend yourself:** private, slow, available in the Hollow;
- **Maren:** requires the Bellhollow detour but provides competent community care.

Gameplay must ensure neither option simply erases the other.

### 5.2 Maren's reason to help

Maren does not need a quest-state excuse to treat an injured local fourteen-year-old.

Helping injured people is her ordinary role.

She can be annoyed, worried or suspicious about how often this child appears with knowledge and injuries that do not line up, but she does not remember prior loops.

Sample first/current-loop dialogue:

> **Maren:** “Sit. That cut needs cleaning before you decide it's merely inconvenient.”  
> **Player:** “I can hold the cloth.”  
> **Maren:** “Good. Then hold it where I put it, not where pride tells you.”

A later-loop protagonist may know what she is about to ask for, but **Maren experiences that preparedness for the first time every loop**.

Optional repeated-loop variant, if the existing dialogue system can express it without a new subsystem:

> **Maren:** “You already brought the clean strip.”  
> **Player:** “You were going to ask for one.”  
> **Maren:** “…Was I.”

That variant must be driven by protagonist-retained/current-loop facts, never by Maren remembering a prior treatment.

### 5.3 Why this interaction earns its place

One action does several jobs:

- makes Bellhollow feel inhabited;
- gives Health a social/place-based solution;
- creates a route choice around injury;
- reinforces Maren's established character;
- makes the village useful without another teacher;
- demonstrates NPC reset asymmetry;
- can connect existing Hollow herbs to community usefulness if Gameplay chooses that cost.

It is higher-value than adding another lesson.

---

## 6. Teacher decision

### Decision: **no additional Slice-10 teacher interaction**

Serah already provides the production proof that teacher value is not an XP shop:

- the protagonist genuinely reaches a self-taught Swordsmanship ceiling;
- Serah is revealed because she notices the exact problem;
- demonstration is current-loop;
- instruction raises future learning potential rather than buying competence;
- practice remains necessary.

Serah also already teaches the separate quiet-footwork capability that can combine with `poi_hollow_west_watch`.

That is enough teacher content for this focused slice.

Do **not** pull in:

- Toren Tracking/Hunting curriculum;
- Maren First Aid/Foraging ceiling progression;
- Poll Tool Use/Mechanisms curriculum;
- another Sema/Glyph curriculum tier.

Those are all plausible later Bellhollow expansions. Shipping them together here would recreate the trainer menu the plan explicitly warns against.

### Serah's ordinary role remains important

Slice 10 should keep contextual framing around Serah:

She is a retired road guard correcting the village watch. She teaches because a child is visibly practicing dangerous mistakes and because keeping people alive on roads is what she knows.

She is not waiting behind a counter labeled “Swordsmanship.”

No new Story scene is required unless implementation needs compact community framing around the existing actions.

---

## 7. Supply fiction

### 7.1 Hollow water

Use the accepted Slice-9 fiction unchanged:

- source: **The Cold Spring**;
- the protagonist remembers the source;
- water is physically collected each loop;
- water carried this loop is not equivalent to source Knowledge.

No Bellhollow water source is needed for the minimum Slice-10 route.

### 7.2 Bellhollow food

Use the accepted Slice-9 **travel provisions** as ordinary village commerce.

Minimal prose direction:

> Bellhollow's bakers and market households already pack food for carters, drovers and watch patrols who expect to miss a meal at home: hard bread, cheese, dried fruit, whatever travels that morning.

This does not require naming a new vendor.

It makes the provisioning action part of community life rather than “Satiety Shop.”

Physical provisions reset each loop. The market restocks because the whole physical day resets.

### 7.3 Do not add Bellhollow's public well in Slice 10

The public well remains valid established village fiction, and it can be valuable later as a chore/gossip/community hub.

For this focused production proof, it would duplicate the Cold Spring's water function and reduce the route distinction:

- Hollow supplies water through learned place Knowledge;
- Bellhollow supplies food/community/recovery/instruction;
- the player chooses whether the village detour is worth it.

That asymmetry creates a clearer route than putting interchangeable water on both nodes immediately.

The well is therefore **deferred, not contradicted**.

### 7.4 No new supply subsystems

Do not add:

- hunting/butchering;
- cooking;
- nutrition;
- spoilage;
- container durability;
- pantry persistence;
- medicine inventory;
- food quality tiers.

Slice 10 needs route planning, not medieval meal-prep software.

---

## 8. Shortcut fiction

### One shortcut only: Bellhollow's Back Lanes

The Back Lanes are the cleanest Story fit because:

- they already exist;
- they are already retained place Knowledge;
- their Journal prose already promises quicker traversal;
- they make Bellhollow exploration useful;
- they are mundane;
- they require no new Skill;
- they demonstrate Knowledge separately from travel Mastery.

The shortcut should be learned by **exploring Bellhollow**, not bought from an NPC.

This distinction matters:

- **Knowledge:** “I know the lanes behind the cooperage connect through.”
- **Mastery/familiarity:** “I have become efficient at traveling this route.”
- **current-loop travel:** “I still have to physically go through the village.”

All three can coexist.

No teleportation, skip-to-destination fiction or persistent opened door is required.

---

## 9. Alternate Method decision

### Decision: **no new Slice-10 Method**

The existing west-sentry `method_slip_past` is exactly the Method-combination proof Slice 10 needs.

It already demonstrates:

1. the authored Method can exist without protagonist Knowledge;
2. `poi_hollow_west_watch` legitimately reveals the approach;
3. Serah's quiet footwork separately grants the capability;
4. discovery without capability can remain known-but-unavailable;
5. capability without observation does not magically reveal the sentry solution;
6. use of the Method changes the current-loop physical route, not persistent world state.

The existing Evocation approach also provides a substantially different capability investment.

Adding another Method now would mostly prove that the content list can get longer.

If Agent 20 identifies a real gameplay hole that requires one, that is a cross-discipline reconciliation item for Agent 00. Story currently sees no such hole.

---

## 10. Knowledge reveals

Slice 10 should make the following retained facts matter, without changing what they mean.

### 10.1 `poi_hollow_spring`

Legitimate reveal:

> There is a reliable clean-water source under the Hollow's north bank.

Does **not** reveal:

- carried water;
- a remote refill;
- magical properties;
- exact future Survival math before UX legitimately discloses it.

### 10.2 `poi_hollow_campsite`

Legitimate reveal:

> Hunters camped here; the abandoned site can be searched, and after sword discovery the protagonist remembers exactly where that physical blade will be next loop.

Does **not** make the sword persistent.

### 10.3 `poi_hollow_west_watch`

Legitimate reveal:

> The west sentry follows an observable beat and there is a timing/coverage gap a sufficiently quiet mover could exploit.

Does **not** teach quiet footwork.

Does **not** reveal every sentry behavior or hidden Method count.

### 10.4 `poi_bellhollow_back_lanes`

Legitimate reveal:

> The obvious market-square crossing is not the efficient way through Bellhollow; the cooperage-side service lanes connect more directly.

Does **not** reveal hidden future routes, undiscovered POIs or a generalized “Wayfinding level.”

### 10.5 Maren

No new permanent “Maren healer known” flag is Story-required.

The protagonist is local. Maren's public role does not need to be treated like a hidden dungeon secret.

If implementation needs a discoverability condition for UI cleanliness, use existing legitimate Bellhollow access/context rather than inventing persistent NPC-memory state.

---

## 11. Reset and persistence contract

| Beat | Persistent | Loop-local / resets |
| --- | --- | --- |
| Cold Spring | Journal/source Knowledge | water portions, Hydration, time spent filling |
| Hunter campsite / sword | place + sword-location Knowledge; normal intended Mastery | actual sword possession |
| Western Watch | observed route Knowledge; quiet-footwork capability once learned; normal intended progression | sentry physical state, `sentry_down`, `sentry_slipped` |
| Bellhollow Back Lanes | route/place Knowledge | current location, travel execution, current Survival cost |
| Serah Swordsmanship source | existing retained source Knowledge + raised learning ceiling | Serah demo state and Serah's current-loop memory |
| Serah quiet footwork | existing persistent capability | Serah herself resets |
| Maren treatment | protagonist may retain ordinary learned facts only where existing systems legitimately do so | wound, treatment performed, any spent supplies, Maren memory |
| Bellhollow provisions | ordinary route/community Knowledge as already established | food rations, gold spent, current market stock fiction |
| NPC routines | protagonist may remember schedules/facts once legitimately learned | NPCs themselves repeat the day and do not remember the protagonist's prior loops |

The fiction should never say “Maren remembers treating you yesterday” unless “yesterday” happened in the same current loop.

The interesting asymmetry is the opposite:

> The protagonist remembers receiving treatment from a woman who, from her perspective, has never treated this wound before.

---

## 12. Mature Slice-10 launch-route fiction

The handoff should support a later-loop sequence such as:

1. wake in the Hollow;
2. move directly to the already-known Cold Spring if water is worth carrying;
3. retrieve the known campsite sword quickly if this route needs it;
4. decide whether Bellhollow is worth the detour for provisions, Maren, Serah or another already-known reason;
5. if Bellhollow is used, take the known Back Lanes instead of wasting time in the obvious market crossing;
6. use current sentry Knowledge/capability to fight, cast, or slip past;
7. enter the Forest Path with more loop time and better physical preparation than the early protagonist could manage.

Not every optimized loop must perform all seven steps.

That is the point.

The player is choosing what **not** to do because they understand the route.

---

## 13. What Bellhollow should feel like after Slice 10

Bellhollow should read as:

- a place where a watch is drilling whether or not the player trains;
- a market that feeds travelers because travelers pass through;
- an herbalist who treats injuries because injured people exist;
- lanes that locals use because the square is slow;
- teachers who have jobs and knowledge beyond “grant progression.”

The player may optimize those facts.

The world should not sound as though it was built for optimization.

That tension is good Loopbound fiction: ordinary village life becomes a precise instrument only because the protagonist has lived the same day enough times to understand it.

---

## 14. Slice-11 exclusions

Slice 10 must not add, resolve or prematurely label:

- Wren/Kestrel's rescue;
- the terminal-coupling boundary;
- the 36-hour rescue deadline;
- the Relief Anchor reveal;
- Vane's full culpability/evidence chain;
- the failed-salvation reveal;
- the corrected 120-hour-from-loop-start catastrophe state;
- post-intervention catastrophe precision;
- the tower climax;
- Act-1 final acceptance/resolution;
- the imprisoned entity;
- the planetary-prison cosmology;
- magic's ultimate source.

The Bellhollow Carter's Yard may continue to exist as already-authored texture, but Slice 10 should not turn it into a shortcut that solves the Slice-11 investigation.

The Shrine Stones remain mysterious.

The extra hours after a successful rescue remain Slice 11 territory.

---

## 15. Explicit cuts

To keep Slice 10 a production proof, cut from this slice:

- new regions;
- Hunter's Coppice implementation;
- Miller's Cut implementation;
- Bellhollow public-well gameplay;
- Toren teacher/curriculum implementation;
- Maren First Aid Skill curriculum;
- Poll Mechanisms curriculum;
- additional Sema curriculum;
- a new food source in the Hollow;
- a new sentry Method;
- a general shortcut subsystem designed only for future content;
- trainer/NPC directory UI;
- new Survival systems;
- new persistent NPC relationship/memory system.

These can remain in long-range design documents without becoming Slice-10 obligations.

---

## 16. Dependencies and decisions for Agent 00

These are reconciliation inputs, not Story blockers.

### Gameplay-owned

1. **Back Lanes effect:** choose the exact route representation and actual time saving. Reconcile it with the existing Journal phrase “a good ten minutes.” If the number differs, Story should revise that prose before implementation.
2. **Affected travel:** apply the shortcut only where a Bellhollow crossing/departure is physically credible. Do not make village lanes reduce unrelated forest distance.
3. **Maren treatment:** choose duration, Health restoration and any ordinary cost. Preserve a real tradeoff versus `act_rest_tend_self`; do not let one option trivially dominate.
4. **Supply balance:** reconcile against the independently accepted Slice-9 water/ration implementation, not the partial implementation snapshot inspected during this planning pass.
5. **Route acceptance:** define the before/after route budgets that prove Knowledge + preparation + shortcut + existing progression create a materially better launch route.

### UX-owned

Agent 30's landed handoff is compatible with this Story proposal:

- POIs absent before legitimate discovery;
- effective route time primary;
- **Known shortcut** explained separately from route familiarity;
- known source distinct from carried supply;
- no trainer directory;
- contextual teacher/community interactions;
- no Method catalogue;
- no hidden POI counts;
- mobile/touch/keyboard disclosure remains truthful.

No Story/UX conflict is identified.

### Implementation-owned

Agent 40 should prefer validated authored content and existing generic primitives.

Story sees no need for:

- a new persistence ledger;
- Method-known flags;
- NPC-memory state;
- a new teacher subsystem;
- a new Survival subsystem.

Where new Story content is needed, prefer the appropriate `src/content/story/**` or existing validated content data rather than adding another `src/content/index.ts` story patch.

### Final Slice-9 reconciliation

Slice-9 implementation was still active during this Story handoff. Agent 00 must re-check the **independently accepted exact Slice-9 implementation** before declaring Slice 10 implementation-ready, particularly:

- Cold Spring water acquisition;
- Bellhollow travel provisions;
- physical resource reset semantics;
- Survival disclosure and route costs.

No current in-progress Slice-9 SHA is promoted to a long-lived Story dependency here.

---

## 17. Story acceptance

Story considers Slice 10 successful when a player can truthfully feel all of the following without new lore exposition:

- “I know where the useful water is.”
- “I do not have to search for that sword again.”
- “I know how this sentry watches, even if I still need the capability to exploit it.”
- “I know Bellhollow well enough to stop walking it like a visitor.”
- “Going to the village can solve several ordinary problems, but it costs route time.”
- “These people have lives and jobs; I am the one turning their ordinary routines into a plan.”
- “My next loop is better because I learned the place, not because the world remembered me.”

There is no Story-owned blocker.

**STORY READY**
