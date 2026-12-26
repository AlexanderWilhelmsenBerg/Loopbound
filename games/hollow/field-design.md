# Three places on the road to Wren

This is the design brief for the Godot field, building on [Act I](../../docs/story/acts/act-01-the-hollow.md). Agent 40 owns this cross-lane slice in the independent Godot game. Agent 50 checks traversal, visuals, story gates and regression tests. No changes to the incremental engine, saves or economy.

## Scale and composition

The existing field camera shows 640 × 360 world pixels. Keep Kestrel at his current size. The [Sea of Stars traversal references](https://sabotagestudio.com/presskits/sea-of-stars/#screenshots) suggest framing a destination past a foreground silhouette, making height readable and letting paths bend around a landmark before meeting again. Use Loopbound's art pieces and original geography.

Bellhollow now covers 3,456 × 3,600 world pixels, equal to 54 camera views. The camp covers 2,400 × 1,620, about 17 views. Connect the five approach scenes in a single 3,840 × 1,872 landscape. Roads, solid objects and the playable verges must agree. Leave walking space in front of entrances. Draw nearer branches and roofs over the party, letting the player see through obstructions.

## The orchard road

**History and people.** This was the cart route that carried the harvest into town. Workers left a stile for crossing the fence and laid stones at the shallow ford. Wren knows the orchard by its crows and the habits of the pickers. The raiders have chosen a road they can follow at speed. Their passing changes the meaning of familiar sights.

**Walk.** Start by a laden tree with Wren. A side trip to the picking baskets gives her a moment to talk before the raid. Turn west past the hedge, then north through the broken fence. Climb east into Briar Lane, where a tight passage and a longer sheltered track converge. Look for hoofprints on the near bank and crushed reeds beyond the stepping stones. Follow the rise to the lightning-split oak and the silver chain. The transition into the Hollow happens beyond the tree.

**Play.** Keep the same pursuit beats and journal progress with no loading cuts between landmarks. Let players backtrack along the same ground. Hold the pursuit at the fence and the ford until the relevant clues are read. A new area cannot be discovered from a map thumbnail or bypassed via the travel ledger.

## Bellhollow

**History and people.** A bell and a river mill drew the market to the crossing. A winter storm damaged the village. People still remember Vane paying for repairs. Orren keeps the storm bell working. Poll has a backlog at the forge, Bess needs charcoal, Maren tends patients, and Sema teaches at the archive. Serah and the watchkeeper train recruits by the north wall.

See [Bellhollow from river to ridge](village-design.md) for the new residents, districts and day cycle.

**Walk.** Enter from the south past the cart yard. A well anchors the market. Follow the river west to the mill and herbalist, walk north to the bell loft and watch, or take the east street to the archive and smithy. Smaller lanes between homes and stalls reconnect the districts. Give every outside road a distinct departure point.

**Play.** Serah teaches quiet footwork. The player can choose local errands and field trials in any supported order, inspect the old storm repairs and read a market direction board. The ledger shows current leads at their real positions. A resident with several jobs prioritizes the followed quest.

### Building pass

Agent 30 and Agent 40 Lane B own Bellhollow’s presentation. As Kestrel crosses a frontage, reveal its left wall, entrance and right wall in sequence. Preserve the pixel grid at his feet. Keep the main street, signs, quest sites and compass routes accessible. Use the same anchors for solid foundations, roofs, shadows and the journal. Replace the common bench throughout the three districts. The six new residents add local observations. Keep all quest discoveries and gameplay time independent of the visual sky clock. Agent 50 checks the walk, depth around the player, model sides and backs, and the transition to woodland.

The projecting storeys and gabled porch of [Lavenham Guildhall](https://heritagerecords.nationaltrust.org.uk/HBSMR/MonRecord.aspx?uid=MNA108464) inform the village centre. The [Horsham shop](https://www.wealddown.co.uk/buildings/medieval-shop-from-horsham/) suggests quieter tile-hung ends, service bays and a lower rear roof. Use Loopbound’s own shopfront paintings and fresh pixel materials.

## Bandit camp

**History and people.** A hauling site in a wooded hollow has become a temporary depot for a paid abduction. A timber stockade surrounds the cart road. The captain has claimed the high ground behind a second wall. The quartermaster's tents stand near the loads. A bowyer checks the string of a bow by the practice butts. The cook tastes the stew. A spearman and a shield bearer guard the eastern track. A lookout wants his share. A second hand has doubts about the captive. Neither knows the whole plan.

**Walk.** Pass between the western watchtowers. The fire marks the center of camp. Take the baggage lane past the bow racks or follow the cart ruts past the supply tents. Both lead to the south gate of the captain's private courtyard. Red standards, braziers and a worn runner lead to the red pavilion. The eastern gate opens onto the delivery track.

**Play.** Let the player overhear the captain assigning watches, hear the disagreement and inspect stolen goods. Reaching camp reveals no destination. The orders in the red tent unlock the delivery trail. The stolen scroll and witness slips remain separate investigations with their existing prerequisites. The two paths offer different clues without introducing an unrequested combat or stealth system.

## Character art and acceptance

Wren gets the same 64-pixel cells, heel anchor, eight headings and movement timing as Kestrel. Keep her auburn hair and green outfit. A high copper plait, white apple blossom, ivory scarf, split teal cape and amber pin distinguish her at walking scale. Match Serah's silver crop and red scarf and Maren's braided knots and lilacs to their portraits. The captain wears a fur mantle over crimson, the lookout a navy hood and the teamster an ochre wrap. Show portraits in field conversations, leaving the player's view and touch controls clear. Use her new design both before the raid and in the tower. Give the residents, watch, bandits and Vane individual faces, headwear and work clothes at the same scale.

Verify the route on foot, marker positions, all gated crossings, water and prop collisions, party depth, local lights, touch and keyboard controls, all 15 quest lines and the camp search and chest. Capture the three landscapes and a close view of Wren at native pixel scale. Test solid stockade segments, both outer gates, the single courtyard gate, and the captain's optional remark before searching the tent. Progress remains session-only.

## Building a scene from a painted map

The west gate and Ridge Beacon demonstrate two ways to animate an existing painting. For future maps, use a simple 3D blockout to check the camera angle, scale, elevations and shadows before finishing the ground, walls and vegetation in separate Aseprite layers. Keep the projected pixel grid fixed between exports.

1. Trace the open ground with the heel clearance included. Mark the walkable floor at each crossing. A trail across a bridge has a different elevation and drawing order from a trail under it. Wren's trail stores the floor with each footfall.
2. Identify which part of a feature hides the player. At Western Watch the lintel covers the approaching sprite while the open doorway stays clear. Only the staged passage uses the path beyond the regular collision mask. In a new district, export the roof, overhangs and near rails on their own layer for the same purpose.
3. Give each interactive prop a location in the same coordinate system as the sites in [areas.json](field/areas.json). Ridge Beacon's `fire.at` locates the basket. Its `lit_by` names the objective that lights it. The projectile, flame and local light all use that one point. The drawing of the unlit lamp stays in the background.
4. Check the view at playing size before decorating. Verify the floor beneath both characters, freedom from benches and door posts, and the full arc from hand to target. Revisit the scene after the quest to check persistent appearance. Keep motion local to the prop, light, water surface or foliage it belongs to.

The [map workshop](../../art-source/hollow/field/map-workshop/README.md) applies this process to the Hollow, Bellhollow and the bandit camp. Their existing painted ground and building assets stay in place. Projected relief, field details and the two new Hollow clearings are separate layers.

### Clues and locations in the Hollow

| Find | Where the player looks | What changes |
| --- | --- | --- |
| Amulet and shelter | Moss at the oak mouth, then the spreading west roots | The clasp leads to cover and the pack |
| Two caps | Fallen birch beside the river fork | The dimpled cap leaves first, then the silver-gill |
| Glassleaf and pulse-root | Wet southern verge and the spring bank respectively | Each plant disappears only after its own task |
| Slate | Broken fragment east of the court mosaic | The crack closes after Join |
| Dry wedge | Snapped limb under the willow | The bough is available for the mill once the path opens |
| Pale flake | Western lip of the flooded pit | The pale seam gives up one sample for the stone lesson |

The pack and spring reveal the thorn route. A matching boot at the bridge identifies the reeds. The split hoof at the drinking place ties the quarry chips to the track. Each distinct print counts once. Crossing a threshold gives the player a readable sign, and inspecting it reveals a walkable branch. The main rescue and the Lost Court retain their original requirements.
