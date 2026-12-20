# The Hollow · Skill and encounter specification

**Proposal 0.1 · Standalone JRPG only**

[Game design](hollow-jrpg-design.md) · [Implementation and tests](hollow-jrpg-delivery.md)

**Rule to keep** — Use a skill to get better at it. Choose a drill to improve that same skill safely at a cost in time. What you have learned survives a rewind.

**Values to test** — Four skills, two earned ranks, the XP amounts, costs and benefits below. These small numbers let us see the entire learning curve in a short playtest. They set no campaign cap and make no changes to [the incremental skill system](skill.md) or [its schools of magic](magic.md).

## What the save means

| Question | Example | On rewind |
| --- | --- | --- |
| What has the hero discovered? | A bare heel at the spring | Keep the fact and first observation |
| What method does the hero know? | The guard turns when the bridge creaks | Keep the method |
| How capable is the hero? | 8 XP in Tracking, rank 1 | Keep each skill’s XP |
| How efficient is a particular routine? | Repeatedly taking the same path | Reserve this for later action mastery. Award no separate mastery in this experiment. |
| What can the hero spend now? | 2 water, wrist guard, HP and time | Restore the initial physical state, enemies and local opportunities |

A new journey starts with zero XP in every skill. Never spend XP to buy a technique. A clue may suggest an exercise. Reading the clue, opening a skill page and accepting instruction alone grant zero XP.

## Resolve a use

Use the same calculation for an action in the field and a drill. An action definition supplies its skill, award, duration, conditions, effect and repeat policy. The amount shown is the amount the player can still earn.

| Stored XP | Rank | Journal |
| --- | --- | --- |
| 0–3 | 0 · Beginner | Show current XP out of 4 |
| 4–11 | 1 · Practised | Show total XP out of 12 and the next known benefit |
| 12 | 2 · Skilled | Show “Hollow limit reached” and the unlocked benefit |

1. Validate the offered action against the current location, known method, rank, resources, battle turn and remaining opportunity. Reject an invalid or duplicate command without charging time or awarding XP.
2. Preview the cost and outcome using the **starting** rank. If completion would be at or beyond minute 60, warn that dusk will interrupt. Allow backing out. Proceeding reaches dusk with no new effect, consumption or XP. A legal walk can also reach dusk.
3. Resolve a completed action once. Apply its world effect and `newXP = min(12, oldXP + award)` to its named skill together. Recompute rank. Newly earned benefits apply to the **next** command. A completed strike followed by a fatal blow still counts.
4. Save the result before replayable presentation. Display the actual gain and any new rank, including on the result screen after death. Closing a scene, resuming or rewinding cannot award the action again.

At the cap, ordinary play continues. Disable pure drills and redundant practice with an explanation. A still-useful action can always grant its world effect. No XP for idle time, walking, menus, loading, repeatedly inspecting a clue, drinking, refilling, a kill bonus or rewind itself.

## The four skills

Each field exercise below is available once per site per loop. Its prerequisite can be recalled from a previous loop. A duel command or completed bypass pays on each valid use. Each drill is a deliberate, repeatable **3-minute action for +2 XP** with a short pose and a result. A second attempt requires a new confirmation. No real-time waiting, random failure, offline timer or repeat queue.

| Skill | Field use and cost | Drill and prerequisite | Rank 1 | Rank 2 |
| --- | --- | --- | --- | --- |
| Tracking | Compare boot depths at the pack, 1 min +4. Read the heel at the spring, 1 min +4. Follow bent stems at the thorns, 2 min +4. | At the campfire, make and retrace your own prints. Available from the start. | See disturbed ground beside **known** clues. Follow stems with both clues. | With both clues, recognise the gap in the thorns. |
| Swordsmanship | Strike or Guard in the duel, 1 min +1 per resolved command. | At camp, rehearse the sentry’s stance after opening the sentry encounter. | Take 1 less damage from light blows when striking. | Strike deals 3 instead of 2. Keep rank 1 defence. |
| Sneaking | Match steps to rope creaks at the bridge, 2 min +4 after observing. Slip past the guard, 1 min +4. | At the bridge, practise shifting weight after observing the guard turn. | Sneak past at the gate if the rhythm is known. | Also approach under cover from the bridge, 2 min including traversal. |
| Evocation | Light a spent wick at the altar, 2 min +4 after attuning. Snuff the torches at the gate, 1 min +4. | At the altar or campfire, sustain a spark once the flame is known. | Cast at the gate if the flame is known. | Cast in 30 seconds. Show the precise saving. |

Evocation is the specific discipline practised in this chapter. Discovering it gives no insight into other schools. Introduce Swordsmanship through the sentry, Sneaking through the bridge and Evocation through the altar. Show Tracking with its first available exercise. Keep unknown entries out of the book.

Drills give a player control over what to improve. Six consecutive drills can cap a fresh skill in 18 minutes once accessible. That is an intentional stress case for playtesting. Training supplies no clues, no passage and no gear. If players feel compelled to start every journey with this routine, revisit the costs and rewards before expanding the system.

## Tracking is the first playable test

Searching the pack takes 1 minute and identifies the western trail. The first 2-minute fill at Cold Spring reveals the heel and gives two flasks. Each fact persists, either can come first and neither automatically awards XP. Keep the clue visible for study when the hero already has full flasks. Once studied this loop the ground yields no second exercise until rewind.

| Situation at the wall | What the player gets |
| --- | --- |
| Neither clue, even with rank 2 | Interlocked thorns. No destination, map pin or route through the collision boundary. |
| Only the pack | The small print goes east. Suggest following that observed lead. |
| Only the heel | The print crosses a boot track. Suggest finding its origin. |
| Both clues, rank 0 | Show the two known places to study or practise at camp. |
| Both, rank 1 | Broken stems become visible. Offer “Follow bent stems · 2 min · Tracking +4” if unused. If still short, point to an unused study or camp. |
| Both, rank 2 | Show the gap. “Duck under the vines · 1 min” crosses the threshold and records the passage. Reveal the destination on arrival. |
| Previously crossed | Show the familiar gap on later visits. Crossing still costs 1 minute. |

**Field route.** Search, compare, fill, read, follow stems, cross. XP goes 0 → 4 → 8 → 12. Total 8 minutes plus travel. No drill required.

**Prepared route.** Search, compare, train twice at camp, fill, read, cross. XP goes 0 → 4 → 6 → 8 → 12. Total 12 minutes plus travel. A player can recognise the gap immediately upon reaching the wall. An already trained player needs only the missing evidence.

**Interrupted route.** Study the boot prints and fall in the duel. Wake with 4 Tracking XP and the pack clue. The spring and wall exercises can supply the remaining 8. Studying the boots again after a rewind is also allowed. Neither an empty flask nor the absence of a fresh pack search can hide a remembered clue.

After the second study, show one brief result.

> Tracking +4 · Rank 1 · 8/12
>
> I can follow a trail where the grass has been pressed flat.

After following the stems, describe the opening in the world.

> Tracking +4 · Rank 2 · 12/12
>
> The broken stems stop here. Something has worn the roots smooth.

## The sentry

The pack clue opens the western trail. Entering the Watch costs 1 minute. Walking costs time. Opening the decision once in range is free and records the encounter. Merely seeing the sprite from a distance gives no journal entry or drill. Until a method is discovered, omit it. Once discovered, show it even when blocked and name the relevant practice. No rolled success chance.

- **Fight** is always available at the gate. Start at the current HP, maximum 6, against 8 HP. Show light 2, heavy 5, alternating from light. Strike deals 2 at baseline. A finishing blow prevents retaliation. Guard blocks all damage and counters heavy for 2. Drink requires missing HP and water, restores up to 4, consumes one flask and allows the incoming hit. Each command costs 1 minute. Subtract 1 from unblocked damage with the wrist guard, then apply applicable skill defence, with a floor of zero.
- **Sneak past** requires observing the bridge for 1 minute and Sneaking rank 1. A gust and a turning head confirm the opening. The rank 2 bridge option uses the same gate outcome and one award, including the sentry encounter record. It skips the approach walk and plays the same cut-in. It cannot be launched mid-duel.
- **Evocation** requires attuning at the altar for 2 minutes and Evocation rank 1. Snuff the torches and slip through while the guard recovers. Changing scenes, learning the method and revisiting cold stone give no cast XP.

At rank 0, Strike → Guard → Strike → Guard wins in 4 minutes at 2 HP without gear and earns 4 Swordsmanship XP. Strike → Strike loses and retains 2 XP. At rank 2, Strike → Guard → Strike wins in 3 minutes at 5 HP. Repeated Guard is safe but slow. Measure whether players exploit it for practice.

All three successes end this demonstration. The recap distinguishes disarming the sentry, passing unseen and darkening the gate. Future consequences require separate story approval.
