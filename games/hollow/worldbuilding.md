# Loopbound worldbuilding rules

These rules govern new stories and places in the Godot JRPG. The [story contract](../../docs/story/acts/act-01-story-contract.md) governs reveals and the [gazetteer](../../docs/story/areas/act-01-gazetteer.md) distinguishes existing places from proposals. A design in either document alone does not mean a scene ships.

## What belongs in this world

1. **Begin with ordinary life.** Give each settlement a reason to be where it is, a livelihood, a neighbour it relies on and a disagreement. In Bellhollow, grain comes down from Northfields to the mill. A wet sack matters to both a grower saving seed and an innkeeper feeding strangers.
2. **Draw three periods of history.** Establish an older use, a more recent disturbance and today's response. Show a worn joint, a changed material or a detour. Let someone remember who paid for a repair. Consult the [placement guide](asset-placement.md) before placing a physical clue.
3. **Give residents work, loyalties and limits.** Write what each wants today, what they can observe and what they will risk. Give them relationships independent of the hero. Local habits and vocabulary distinguish districts. At least one scene should be worth seeing for its own sake.
4. **Let time change a decision.** Show activity before the player acts. Tie it to the same field clock as travel, reading and battle. Provide a visible cue for important sounds. A missed routine may cost an opportunity. Preserve a route through the main story at every hour, with no compulsory waiting or dialogue grind.
5. **Connect causes across locations.** A repaired tool should change another person's work. Let the player see the difference and its cost before choosing. Every local shortcut needs a credible alternative. Never silently extend the catastrophe deadline.
6. **Let skill change perception.** A novice sees the disturbed ground. A tracker recognises which way the animal limps. Give each clue a source in the scenery and a practice route. Keep discovery, aptitude, execution speed and bodily survival distinct.
7. **Protect the order of evidence.** A stable hand can identify a shoe. Only the signed orders open the tower road. Let new evidence change how earlier testimony reads. Keep Vane's help real, his victims' objections real and later revelations out of early dialogue.
8. **Write both friends as people.** Try every scene with each hero. Give the captive something they do, a choice after rescue and a chance to spend reclaimed time together. Never require an optional encounter before the amulet for a later solution.
9. **Reset the world honestly.** The hero retains witnessed knowledge and learned skills. People, supplies, gates, repairs and rescues start over. An old memory can suggest a question. It cannot repair the bell, prove today's events or give a stranger foreknowledge.
10. **Revisit before expanding.** Give the return journey a new question. Connect a new territory through a person, an object and a travel reason. A letter to Ashcourt can establish a relationship before the city is playable. Keep ordinary places worth coming back to after the mystery is solved.

## Routes and elevation on every map

**Give every change in height a cause and every alternative route a purpose.** Apply this to existing maps as you revisit them and to every new map. What formed the slope or made someone build the terrace? Who made each path, where were they going and what did they carry? Show the answer from the fork. In a forest, a deer trail can cut straight up a bank while the timber road follows a contour. In a village, worn steps can lead to the bell while wheel ruts turn away to find an easier grade.

If two paths climb the same bank side by side, explain why both survive. A former road might end at a washed-out bridge. If neither the terrain, local history nor daily traffic explains the split, merge the routes or change the ground. [Check the approaches in play](asset-placement.md#check-the-approaches).

**Leave a clue where a traveller can act on it.** At the edge of a concealed trail, show the first few prints or dropped pieces of cargo on reachable ground. Let Focus call attention to them. After discovery the sign should continue along walkable ground to its source. Keep required errands on public paths. A learned cut can save distance, or a side trail can reveal a quiet resource worth returning to. Test the return trip with each trail open on its own.

## Working landscapes

**Start at the destination and walk back.** Mark where a load is cut, carried, stored and used. Leave coarse evidence at a turn and fine evidence at the source. A load of roof slate sheds chips on the quarry road. Its hoist tally belongs up on the shelf. Make each clue visible from legal ground. The [Whitman’s Hill survey](https://htt.herefordshire.gov.uk/media/1112/ha307-whitmans-hill-survey-report.pdf#page=17) links charcoal platforms with trackways. In Alder Vale, charcoal flecks on a known road lead to the cooling clamp and its records.

**Give wildlife a reason to stay and a way out.** The [Woodland Trust’s orchard guide](https://www.woodlandtrust.org.uk/trees-woods-and-wildlife/habitats/orchards/) describes the shelter and food provided by trees, grass, scrub and flowers. Place the four crows where the conversation puts them, three at the fruit and one high enough to watch. Show the witch’s hare at the injured foot of the spell, then let it leave prints on the way to the pen. Use damp, shaded roots for mushroom beds. Keep the study allowance shared.

**Work out who keeps a tower running.** [English Heritage’s account of Conisbrough](https://www.english-heritage.org.uk/visit/places/conisbrough-castle/history/description/) describes a well and separate service spaces. Ask how water, petitions and meals reach a guard or a scribe. Vane’s water carriers take a worn bank route to the cistern. A bucket, a waiting list, ribbons in the oak, a cold meal and sealing wax each answer a different question. The bank must leave the chained door and its story requirements intact.

**Make signals readable at both ends.** The [Armada Beacon record](https://historicengland.org.uk/listing/the-list/list-entry/1019850) describes smoke by day and fire by night. A skyline signal needs a visible fuel supply and a way to reach it in bad weather. A ferry call needs a visible vessel and a separate response from the flood alarm. After the repair, change the moving parts so the player can recognise the outcome without opening Notes.

These are design references. The people, marks, routes and magical mechanisms belong to Alder Vale. See the [Act I field tour](../../art-previews/hollow/field/living-paths/tour.mp4) for the implementation.

## First field pass

Story (10) owns the dialogue and reveal order. Gameplay (20) owns time and persistence. Design (30) owns readable local cues. Implementation (40, cross-lane) keeps the field state authoritative. Review (50) checks routes, saves, cues and both roles. This pass uses existing districts, the existing 48-hour deadline and current spell and skill rules.

Keep all 15 incremental journal IDs. Use Questify for the required path, authored encounters for optional moments, Dialogic for conversations and Pandora for skill definitions. Reuse a shared ID only for the same event. Port a quest by comparing its sources, costs, ways to solve it, loop consequences and later uses. Run the journal comparison and play the route in Godot. A matching ID is only the first check. Never copy the incremental clock, save format or UI into this game.

First prove the relationship between Bess, Poll, Orren, Toren and Maren. Either road delivers Bram. A repair in this loop saves ten minutes. The next loop may recall how the wagons moved. It must still have a worn guide. Other errands, the raid and the rescue remain independent of this shortcut.

## Acceptance for the next place

Record the local need, the actors, the visible evidence, when it changes, the missed alternative, any cost and the exact memory earned. Play it early, late, after a reset and after Continue. Reverse the order of two discoveries. Check what an unprepared player could reasonably infer. Then ask a playtester to predict one event on the next loop and explain why they care.
