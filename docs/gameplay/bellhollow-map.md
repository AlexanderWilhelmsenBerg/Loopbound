# Bellhollow village map

This is a presentation-only (Lane B) prototype inside World after ordinary
travel to Bellhollow. Bellhollow remains one region. Selecting a marker or
list entry browses the place; choosing an action link focuses the same World
action row the player already uses. The map doesn't start actions, change
travel costs, set save flags, or model who is physically present at a site.

## Edit Bellhollow in Tiled

Open [bellhollow.tmj](../../src/ui/maps/bellhollow.tmj) in Tiled 1.12.
The game reads this same file on reload and bundles it in web and BookWave
builds. Save edits as a finite orthogonal JSON map on the 32 × 32 grid.

| Layer | What to edit |
| --- | --- |
| `ground`, `paths`, `forest`, `yards` | Paint, move, copy, or erase cells with the atlas named by the layer’s `atlas` property. |
| `buildings`, `furnishings`, `landmarks` | Drag tile objects, or stamp more copies from the **Village buildings and furnishings** tileset. |
| `points-of-interest` | Move or rename pins. Give each point a unique stable `stopId`. The optional `actions` string holds comma-separated action IDs. |
| `player` | Move the single entrance point to set where the standing character appears. |
| `lights`, `effects` | Add points for lantern glow using a positive `radius`, or for animated `smoke` and `glint` using the `effect` property. |

Use a `poi` string on a point and its matching artwork when they should
appear together after discovery. The value must be a Bellhollow survey
milestone ID. Keep Back Lanes and Bell Loft on their existing IDs. The
map checks current survey results and the persistent journal. Action links
come from the currently visible World actions.

The runtime supports native uncompressed CSV tile arrays, top-left-aligned
tile objects and ordinary layer offsets. Keep tiles in their assigned atlas
and orientation. The game does not use Tiled’s collision, infinite maps or
extra group formats. Run `npm test -- tests/bellhollow-tiled-map.test.ts`
and preview the map in World when changing its geometry or references.

## Art kit

- The 1152 × 768 pixel canvas fits its viewport. Zoom up to 400% and drag to
  reach any edge. Fit map brings the whole village back into view.
- The cobbled main street connects the south gate, market square, and north
  road. Smaller lanes reach the study hall, Maren's bench, and residential
  yards. A cart spur leads to the west mill yard and the wheat field gate.
  The tavern, houses, field, and watermill are scenery.
- The standing character frame and palette are shared with the main sprite.
  The map places it by the entrance to signify being in Bellhollow, not at the
  currently selected stop.
- The Back Lanes and Bell Loft use separate art groups and controls. The lanes
  shorten the route to Bellhollow. The loft holds Orren's bell repair. The
  existing discoveries survive a reset. The Carter's Yard remains a survey
  note, with no place marker. Add an address when an authored action, route
  or later quest uses it.
- Labels and touch/keyboard controls are outside the art. The numbered list
  duplicates map selection without relying on the graphic or on color.

The Routes screen uses the same zoom and drag controls with a list of known
destinations. Choosing another place brings it into view at the current zoom.
Use Center to return to the selected place after dragging away from it.
The Travel button starts the existing physical journey.

## Bellhollow and Forest Path errands

The market is the starting point for two optional jobs. Poll needs Bess
Orm's dry charcoal for his forge. Fresh ruts lead to her snagged cart,
while flecks of charcoal point to the sheltered load. Following the wrong
trail spends time and still teaches where to look. Bess takes the load
herself at 16:00 if the protagonist has left it on the shelf. A late visit
can still teach the landmark. A load already collected can be handed over
later. Poll shares one ration when he gets the actual sack.

Orren Pike needs the storm bell to carry along the north road. He takes
the protagonist to the loft to inspect the rope guide. The player can
rework the old wooden guide, use a piece of carried wood, or fit Poll's
quicker offcut after bringing his charcoal. Orren tests the repaired
bell and shares water from his jar. His memory of Vane is local history.

Finding the shelf and understanding the rope guide carry across loops.
The freight, the handoff and the fitted guide belong to the current loop.
The village map reflects either a walked survey or a visit to the loft
with Orren. These are optional errands alongside the rescue, authored
with the existing action, inventory, event and journal rules.

## The split yew

Bess notices torn coat cloth while looking for her cart pin. If you take
Poll's sack, she points out the roots below the bend and offers a spare sack
that Toren can use as a sling. You can also follow the drag mark and help
Toren lift the traveler with what you find on the path.

Loading has to finish before Day 1 at 18:00. If the traveler has already
died, the climb back reveals how the shelter sits directly below the alder
shelf. The journal keeps that approach and the clue to bring a dressing.
On the next loop you can reach the split yew in two minutes. The rescue,
Bess's spare sack and the repair of Orren's bell have to happen again.

Toren takes twenty minutes to reach Bellhollow. If Orren's bell already
works, the road watch can signal for a clear wagon lane and the trip takes
ten minutes. If you reach the market first, Toren’s place is empty until
the cart arrives. His lessons and the tusk trade resume once Bram is with Maren.
After Bram arrives, the village acknowledges the people who
helped. Poll brings coals to heat Maren's wash water if you delivered the
charcoal, and Orren keeps the lane open if he cleared it for the cart.

Bram rests at Maren's bench until a full 24 hours have passed and Wren or
Kestrel is rescued in this loop. On Short Clock the friend's rescue still
has to finish before 17:00, and it buys the additional time Bram needs. In
Standard, a successful rescue after the first day can also let Bram wake.
His first conversation leaves a courier lead for Ashcourt.
