# Combined Tasks and Routine Compression

**Status:** Hollow sword-and-sentry compound action implemented

**Owner:** Agent 20 — Gameplay Mechanics & Balance  
**Related briefs:** `skill.md`, `survival.md`, `magic.md`

## First playable sequence

The Hollow offers **Retrieve the sword and face the sentry** once the player
knows the sword cache and has won three real sword fights in an hour or less
each. Only completed sword fights supply those wins. **Choose a single task**
opens the ordinary pickup and combat actions with their current approaches.
Running the whole sequence saves a little pickup time
by setting off toward the same encounter immediately. Combat uses the same
timing, lived danger and mastery as taking the two actions manually.

The two stages are the existing pickup and Swordplay methods. Cancelling
before picking up the sword stops the sequence. After a successful pickup,
the real fight begins if it is still available. The sword stays in hand if
the second step cannot start. A save during pickup resumes its pending
follow-up. The learned sequence survives a reset, while the sword and the
sentry’s physical state reset with the other contents of the Hollow.

## 1. Purpose

Loopbound should not ask the player to manually repeat a solved sequence forever.

Early loops are intentionally granular. The protagonist must learn where resources are, which actions are safe, which skills are required, how routes connect, how enemies behave, and which preparations matter. Once those individual problems are understood and repeatedly executed, the protagonist should be able to compress them into larger routines.

> **If the player is bored by repeating a solved sequence, the protagonist should eventually be capable of becoming bored by it too.**

Routine Compression is therefore progression, not merely a convenience feature. It represents the protagonist internalizing a sequence so completely that planning, setup, travel, and compatible work can be combined.

The physical world still resets. The learned routine does not.

---

## 2. Three levels of execution

### Atomic Action

A single authored task or method with its own cost, requirements, outputs, risks, and mastery.

Examples:

- fill a water pouch;
- hunt a pig;
- field-dress game;
- gather deadwood;
- cook meat;
- retrieve the old sword;
- follow a known trail;
- buy supplies.

Atomic actions are the level at which the player first learns the world.

### Compound Action

A small group of closely related atomic actions that the protagonist has learned to execute as one practiced operation.

Examples:

- **Prepare game** — field-dress + gather fuel + cook;
- **Refill water supplies** — retrieve containers + reach known source + fill them;
- **Prepare camp** — gather wood + light fire + basic food preparation.

Compound Actions should normally appear before full area routines.

### Routine

A larger known sequence across an area or route. It may contain travel, several compound actions, and multiple resource interactions.

Examples:

- **Gather food and water — Hollow**;
- **Prepare for the western route**;
- **Bellhollow morning circuit**;
- **Depart for Ashcourt** once the prerequisite route is deeply understood.

A Routine is not a teleport, a free resource generator, or a way to bypass unresolved danger. It is compressed execution of work the protagonist already understands.

---

## 3. Unlock contract

A routine should never unlock because the player clicked each component once.

Conceptually:

\[
Unlock(R)=\bigwedge_i Ready(A_i) \land K \land P \land RouteKnown
\]

where:

- \(A_i\) are required component actions;
- `Ready(A)` means the action is genuinely understood and repeatable;
- \(K\) is required persistent knowledge;
- \(P\) is any required skill/method prerequisite;
- `RouteKnown` means required locations and transitions are no longer uncertain.

A component may be considered ready only when the authored routine definition's requirements are satisfied. Possible requirements include:

- the action has been discovered;
- its required Skill has been unlocked;
- its required Method is known;
- relevant exact mastery exceeds a threshold;
- any required exploration/knowledge milestone is persistent;
- required resource sources are known;
- the action has succeeded enough times to be considered reliable;
- no mandatory unresolved branch remains inside the sequence.

Routine definitions should be data-driven. Do not infer arbitrary routines from action names.

---

## 4. Example: Gather food and water

The player may initially execute something like:

1. find/reach the pig route;
2. track or hunt a pig;
3. defeat/kill it if required;
4. field-dress it;
5. gather fuel;
6. cook the meat;
7. retrieve empty water pouches;
8. reach the stream;
9. fill the pouches.

A late-Act-1 protagonist may eventually unlock:

> **Gather food and water — Hollow**

Possible prerequisites include:

- the pig/game location is known;
- Hunting is unlocked;
- the local animal encounter is sufficiently familiar;
- food preparation is known;
- the stream is discovered;
- the water source is known to be usable;
- water containers have a known reliable source;
- the connecting route is sufficiently familiar.

The resulting routine grants the same authored physical outputs as its component sequence and still spends lived time.

---

## 5. Time mathematics

Routine Compression must not become a second enormous multiplier stacked on top of Mastery.

First calculate each component using its normal effective action time after Skill, exact Mastery, Method, equipment, and other ordinary modifiers.

For separate execution:

\[
T_{separate}=\sum_i (E_i+S_i+R_i)
\]

where:

- \(E_i\) = effective execution time of the component;
- \(S_i\) = setup/transition overhead;
- \(R_i\) = route/travel overhead that belongs to executing that task independently.

A routine should primarily save duplicated overhead:

\[
T_{routine}=\sum_i E_i + S_{shared} + R_{optimized}
\]

where shared setup and an optimized route replace repeated setup/travel.

A small practiced-sequencing bonus may then apply:

\[
T_{final}=T_{routine}(1-B_R)
\]

where \(B_R\) is deliberately modest.

Prototype targets:

- newly unlocked compound action: roughly **5–10%** sequencing savings beyond deduplicated overhead;
- practiced routine: roughly **10–20%**;
- deeply mastered routine: roughly **20–30%** only where the fiction supports genuine multitasking/route optimization.

These are prototype ranges, not universal constants.

The largest savings should usually come from removing duplicated walking, searching, setup, waiting, and bad sequencing rather than from making the physical component mysteriously faster.

---

## 6. Multitasking

Some routine savings are real because compatible work overlaps.

Examples:

- pick up deadwood while following an already-known animal trail;
- pass the pouch cache while travelling toward the stream;
- heat/cook food while performing another nearby preparation step;
- choose a route that visits several required sources without returning to a hub between them;
- prepare tools while another known passive step completes.

Do not claim simultaneous execution when the fiction does not permit it. A protagonist cannot safely fight two unrelated dangerous encounters at once merely because both are mastered.

---

## 7. Underlying costs and danger remain real

Compression must preserve the underlying physical consequences.

If a routine contains hunting:

- the animal is still physically hunted;
- relevant equipment/ammunition/resources are still consumed;
- expected Health risk still exists;
- the physical kill resets next loop;
- food output remains loop-local.

If a routine fills water:

- containers must exist;
- the source must be accessible;
- the resulting water remains a loop-local resource.

If a routine passes through a hazardous area, the hazard remains unless the protagonist has actually learned a method that neutralizes or bypasses it.

A routine must never grant resources or bypass danger that its underlying route could not currently produce.

---

## 8. Interruption and failure

Not every routine must be perfectly deterministic.

A routine containing a still-dangerous component may expose a risk rating. If a component fails, the routine should stop at the actual resulting state rather than pretending nothing happened.

Example:

> **Gather food and water — Moderate risk**

The boar injures the protagonist before the food-preparation stage.

The routine ends with:

- Health damage applied;
- consumed resources still consumed;
- any completed persistent learning awarded;
- completed physical outputs retained for this loop;
- remaining stages unfinished.

The player can then react manually or choose another routine.

This makes routines honest summaries of known execution rather than black-box macros.

---

## 9. Routine progression

A routine can itself have narrow persistent familiarity.

Suggested states:

1. **Candidate** — the player has discovered enough component relationships for the game to hint that a sequence could be combined.
2. **Unlocked** — prerequisite knowledge/mastery is sufficient to execute it as one action.
3. **Practiced** — repeated use improves sequencing and removes hesitation.
4. **Mature** — routine-specific gains have reached their finite practical ceiling.

Routine familiarity should have a modest finite cap. It represents choreography, not a new general Skill.

Existing component mastery continues to matter underneath it.

---

## 10. Routines can evolve

A routine is a known plan, not immutable content.

Later discovery can improve or replace parts of it.

Example progression for **Gather food and water — Hollow**:

- first version uses pig + stream;
- Foraging reveals a reliable food patch on the same route;
- Tracking reveals a faster prey route;
- Wayfinding reveals a shortcut;
- better containers reduce required refill stops;
- Life/preservation knowledge changes food preparation;
- a later route or portal may make the entire old provisioning routine unnecessary for some goals.

Updates should be authored and explainable. Do not silently rewrite a player's routine because a numerically better hidden route exists.

Where multiple viable variants exist, the player should retain meaningful choice.

---

## 11. Relationship to other systems

### Discovery and Knowledge

Discovery tells the player the components and routes exist. Knowledge can reveal a better sequence or new component.

### Skills

Skills unlock capability and can make a routine possible. For example, Hunting may be required before a food-gathering routine can include game.

### Exact Mastery

Exact Mastery makes individual components reliable and fast enough to compress. It remains separate from routine familiarity.

### Methods

A routine may require specific methods and may have alternate variants using different methods.

### Survival

Routines consume real lived time, so faster routines reduce Hydration/Satiety drain naturally. Food/water routines create supplies; they do not bypass Survival.

### Magic

Later magic may unlock radically different routine variants, but magical shortcuts still obey their mana, knowledge, danger, and school prerequisites.

---

## 12. Persistence

The following are persistent:

- routine discovery/unlock;
- routine familiarity/mastery;
- knowledge of its route and sequence;
- improvements that represent learned planning.

The following remain loop-local unless another system explicitly says otherwise:

- gathered food;
- filled water containers;
- hunted/killed creatures;
- prepared camps;
- purchased physical supplies;
- wounds and other physical consequences.

A routine is remembered choreography, not persistent physical state.

---

## 13. Presentation

The player should understand what a combined task represents.

A routine surface should be able to show:

- expected time;
- important required inputs;
- expected outputs;
- meaningful risk;
- whether it can be interrupted;
- an expandable list of included steps when useful.

Do not require the player to inspect every component every time.

Routine unlock/familiarity is persistent progression and should follow the persistent visual language defined in `survival.md`: accessible color treatment plus icon/text, never color alone.

The UI should make clear that the routine is **compressing known actions**, not creating an unexplained resource button.

---

## 14. Pacing examples

Early loops remain granular:

> Hunt pig → prepare pig → find pouches → walk to stream → fill pouches.

Later Act 1 may become:

> Prepare game → Refill water.

Then:

> Gather food and water — Hollow.

A deeply optimized later loop might compress a larger morning sequence into:

> Prepare western departure.

Much later, a familiar inter-regional sequence might become:

> Depart for school.

Behind that final action may be many steps the player once performed manually.

The compression itself is part of the feeling of growth.

---

## 15. Anti-patterns

Do not:

- unlock routines after a single execution;
- use them to reveal hidden knowledge;
- let them bypass unresolved hazards;
- grant free resources;
- stack huge arbitrary speed bonuses on top of existing Mastery;
- compress meaningful unsolved decisions into one button;
- build a universal player macro editor before authored routine semantics are proven;
- create so many routines that the player is merely choosing between opaque automation buttons.

A good routine compresses **solved execution while preserving unsolved decisions**.

---

## 16. Acceptance targets

A first implementation slice should prove that:

- the player performs a meaningful sequence manually across multiple loops before compression appears;
- the unlock depends on persistent knowledge/mastery rather than click count alone;
- the combined action produces the same legitimate physical outputs as its components;
- resource costs and risk are preserved;
- time saved can be explained by shared setup, route optimization, or believable multitasking;
- the routine itself gains only modest finite familiarity;
- failure can interrupt the routine into a truthful current-loop state;
- later knowledge can unlock an improved or alternate routine;
- a mature player performs materially fewer repetitive clicks **and** spends less lived time than a novice because the protagonist has genuinely learned the choreography.

The intended fantasy is:

> **What once required conscious planning becomes habit. Habit becomes choreography. Choreography becomes a route the protagonist can execute almost without thinking.**
