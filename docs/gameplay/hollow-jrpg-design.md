# Loopbound · The Hollow

**Game design brief 0.1 · Standalone Android JRPG · Proposed for review**

> At the spring, Wren finds a bare footprint with a crooked little toe. At a wall of thorns, the same mark interrupts a line of broken stems. Wren kneels and lifts the lowest vine. The branches part just enough to show a stone step.

That is the standard for a level-up in The Hollow. The player should be able to point to something in the world they can now see or do.

**First decision** — Pause expansion at the three existing maps. Prove that a player can learn a skill in the field, choose to practise it deliberately, die and use that competence to take a different route. Start with Tracking. Keep the current art and playable build available for comparison.

[Skill rules and examples](hollow-jrpg-skills.md) · [Implementation plan, route timings and acceptance](hollow-jrpg-delivery.md) · [Act I story brief](../story/acts/act-01-the-hollow.md)

## The game we are making

Play as Wren or Kestrel. Your closest friend, the other protagonist, has been taken. Learn the forest well enough to reach them. The first playable chapter opens after the kidnapping. Passing the west sentry ends the demonstration. The rescue and the larger cause of the loop remain ahead.

| Commitment | Consequence for play |
| --- | --- |
| Every death teaches you something | After defeat, see a retained fact, a skill gain or a useful observation from that attempt. The world returns to its starting state. |
| You become good at what you do | Each skill grows through applying it or deliberately training it. There is no character level, general XP pool, unspent point currency or automatic growth with loop count. |
| The forest is readable | Give each route a landmark, a reason to investigate and an observable change when understood. Keep the thorns, footprints and opening in the same places across loops. |
| Time gives practice a cost | Spend a few minutes learning the guard’s rhythm or press on with a sword. Let the player succeed on a first attempt. A failed attempt must still be useful. |

The standalone chapter keeps its **60 in-game minutes** for the experiment. Movement charges actual distance. Committed actions charge their stated cost. Thinking, reading, watching a scene, backgrounding the app and standing still cost nothing. A skill can save time on a task. The deadline stays fixed.

The [incremental game](../../plan.md) keeps its own 48-hour baseline, progression, saves and web/BookWave releases. The Android game has its own local journey and a browser preview for development. The two can share story direction and original art. Neither reads the other’s save.

## A playable sequence

1. **Orient.** The camera frames the fire, abandoned pack and fork. A torn sleeve ties the pack to the missing friend. The large boot prints lead west. A smaller print leads east. Both directions are plausible.
2. **Choose a lead.** Pursue the boots immediately, or walk to Cold Spring for two flasks and another clue. Filling water cuts to the bank. When control returns, reading the wet print is a separate choice with a visible time cost and Tracking gain.
3. **Learn by doing.** Compare the tracks at the pack, read the print at the spring and follow bent stems at the thorn wall. A player who prefers preparation can practise on their own prints at camp. Neither route requires a trainer before exploring.
4. **Recognise a route.** With both clues and enough Tracking, a short trail of crushed leaves now ends at a gap. The player chooses to duck through. Only then does the journal name the Lost Court. The altar offers a new way to deal with the sentry. The chest offers protection for this loop.
5. **Confront the sentry.** On the Western Watch map the sentry is visible before contact. At the gate, cut to a side view with the same road, torches and actors. Show Fight immediately. Introduce Sneak past and Evocation through discoveries at the bridge and altar.
6. **Return with a plan.** A defeat, dusk, voluntary rewind or completed demonstration leads to a short account of what changed. On the next loop the player can skip solved investigations, use a newly learned approach or pursue the other fork. The sentry does not remember them.

**Example of a useful defeat.** Kestrel finds the pack and studies its boot prints. Two reckless strikes end the duel. The loop record shows Tracking 4, Swordsmanship 2 and the heavy blow that landed after the opening swing. Back at camp, the western route is familiar. Kestrel can try guarding the second blow, or follow the small print east. No free level or mandatory death is needed.

## What makes each place worth revisiting

| Place | First visit | After learning |
| --- | --- | --- |
| The Hollow | Fire as home bearing, pack and spring as leads, unbroken thorns at the northwest fork | Known western exit, optional practice, readable traces and a remembered gap. Water must be collected again. |
| Western Watch | Rope sounds, a turning head, a guarded road | Time footfalls to the bridge, read an incoming attack or extinguish the gate torches. |
| Lost Court | A sheltered clearing, ember altar and cedar chest | Return for spell practice or a wrist guard. A learned spell remains available away from the altar. |

A larger forest should make route choices richer. Before adding land, draw its entrances, sight lines, walking costs, blocked edges and the route that changes on a later visit. An empty extra minute of walking earns no skill progress.

## Encounters and feedback

Keep deliberate turn-based combat. Show the sentry’s next light or heavy attack with posture, an icon and a short label. Show the predicted hit, Guard response and available water before a command. Let the player consider it indefinitely. The first test requires no timed button presses. [The skill rules](hollow-jrpg-skills.md#the-sentry) set the numbers.

Each cut-in has three beats. Show the situation, play the chosen action, then show its consequence. At the spring a flask dips, fills and comes back up. At the gate a gust hides a step or blue fire takes the torches. Return to the same place and facing for a continuing interaction. Allow a repeat scene to be shortened without replaying its reward.

Keep the full-screen field, eight-direction stick, tap-to-walk, contextual action and journal. A movement input stops when a menu opens. The HUD shows the hero, HP, water and remaining time. Show skill changes beside the action briefly. Reserve the detailed ledger for the book.

| Journal page | Question it answers |
| --- | --- |
| Quests | Who am I looking for, and what lead have I actually found? |
| Skills | What can I do, how far to the next rank, what did I practise, and where have I seen a way to train? |
| Notes and People | What did I observe, where, and in which loop? |
| Loops | What ended this attempt, what carried over, and what did I lose? |

Never print an unknown location, command, teacher or spell in a locked slot. Once a method is known, explain any missing competence and a discovered way to gain it. A player with no progress still gets an honest account of the last attempt. Never invent a discovery for the recap.

## How a skill can grow beyond the opening

Before adding more ranks, give the same competence a new use. For example, at a later crossroads a trained tracker might read which cart was loaded most heavily. Only someone who has learned what the kidnappers were carrying could identify the cart worth following. This is a design example, pending story approval.

For each future skill, specify a field use, a deliberate exercise, a second situation where practice transfers and a decision that changes when the hero improves. Keep teaching, discovery and equipment as separate requirements where the fiction needs them. A new rank should change the player’s options or the cost of a meaningful action. A bigger number on the journal page alone is insufficient.

## Art direction for a 32-bit pixel JRPG

Use “32-bit” as art direction for richly coloured, deliberately placed pixels. It sets no hardware or file-format requirement. [Sabotage Studio’s description of Sea of Stars](https://sabotagestudio.com/presskits/sea-of-stars/) highlights dynamic lighting, traversal and visible threats. Borrow those design principles. Use Loopbound’s own cast, landscapes, interface, combat rules and staged encounter scenes.

| Element | Direction and acceptance reference |
| --- | --- |
| Composition | Frame one landmark and at least one walkable exit at ordinary camera scale. Cool, quieter distant foliage frames warm paths and faces. A solid rock reads as solid before the player walks into it. |
| Cast | Preserve Wren, Kestrel and the sentry. Use the same hair masses, fabric colours, equipment side and proportions from portrait to field to stage. Make the face and weapon readable at phone size. Use local shadow colours on edges, broken highlights on lit edges and a grounded foot shadow. Avoid a continuous black rim. |
| Pixel grid | Begin with the prototype’s 1536 × 1024 fields, two world units per terrain pixel, 73-unit heroes and 87-unit sentry. Test one crop at actual device size before redrawing anything. Author clusters and silhouettes at their intended resolution. Snap camera and actors consistently and use nearest-neighbour display. Keep text at display resolution. |
| Motion | Preserve eight facings and twelve distance-driven walking poses. Plant the supporting foot, vary the shoulders and let cloth follow. Compare idle, turn, diagonal walk, guard and strike against the same character sheet. |
| World | Separate fixed ground, hidden backing art, moving foliage, water, actors, foreground occluders, light and HUD. Roots, trunks, moss and rocks stay still. A gust reaches blades, shrubs and crowns at different times. Move the current over the streambed. Animate the hearth with flame poses, embers and local light. |
| Continuity | Carry palette, landmark direction, time of day and light source into the close-up. Keep the title scene in the same visual language. Still-scenery mode preserves every clue and attack tell through static shapes and text. |

**Art approval sample** — Compare the same hero at the fire, against dark thorns, in sun at the spring and in the sentry close-up. Capture both heroes and the guard in motion and at rest. Review at 844 × 390 landscape and at 400 and 320 CSS pixels wide in the browser preview. A reviewer should identify the actor, direction, foot position, path and next action without zooming. Fix the failing crop before commissioning a replacement set.
