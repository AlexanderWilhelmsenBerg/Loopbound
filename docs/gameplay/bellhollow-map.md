# Bellhollow village map

Bellhollow is one region with a local map in World. Selecting a marker
or list entry shows that place's current scene. Action links focus the
existing World action rows. The map reads the same loop state as the actions
and browsing takes no game time.

## Production painting and placement

World uses the approved [Bellhollow village painting](../../src/ui/art/bellhollow-painted-village.webp)
as one lossless WebP at its original 1536 × 1024 size. It fills the existing
1152 × 768 map space without cropping or stretching. The background replaces
the ordinary tile layers; it does not draw another village over them.
[The placement pass](../../src/ui/maps/bellhollowPainting.ts) anchors the same
authored stop IDs, player, residents, lights and scene props to the painted
doors, paths and yards. The tiled village and its original positions still work
if the painting cannot be loaded.

The map keeps the public village shape visible. A closed shutter conceals the
bell until its loft is known; the Back Lanes route trace and Carter’s ledger
also require their existing discoveries. No artwork creates a new route or
makes an action available. Poll’s moving cart, the bedside scene, village
residents and lighting remain separate runtime layers.

The source image was `Loopbound-Bellhollow.png`, SHA-256
`4175de912d35c75a546570c413a7d36aa46d67855975c46cefe9b33b8229afeb`.
For a replacement approved separately, encode with FFmpeg's
`-c:v libwebp -lossless 1 -compression_level 6`. Compare decoded RGBA
frame hashes before committing and review every point at 100% and 400% zoom.

## Edit the Bellhollow authoring and fallback map in Tiled

Open [bellhollow.tmj](../../src/ui/maps/bellhollow.tmj) in Tiled 1.12.
The game reads this file on reload and bundles it in web and BookWave builds.
It still owns stop names, action IDs, discovery gates and resident schedules.
Its points govern fallback mode; when moving a stop or resident on the main
painting, also update its painted position. Save Tiled edits as a finite
orthogonal JSON map on the 32 × 32 grid.

| Layer | What to edit |
| --- | --- |
| `painted-terrain` | The village uses [one 1152 × 768 painting](../../src/ui/art/bellhollow-terrain.png) for its cobbles, farm tracks, bridge and stream. |
| `ground`, `farm-track`, `paths`, `yard-paths` | To revise the route plan, hide `painted-terrain` and show these four guides together. The first and third are tile layers. The others contain objects. Restore the painted layer after updating its image. |
| `forest`, `palisade`, `cropland`, `field-fences` | Paint cells with the atlas named by the layer’s `atlas` property. |
| `yards`, `buildings`, `furnishings`, `landmarks` | Drag tile objects or stamp more copies from **Bellhollow house and harvest sprites** and the furnishing palettes. |
| `points-of-interest` | Move or rename pins. Give each point a unique stable `stopId`. The optional `actions` string holds comma-separated action IDs. |
| `residents` | Set a unique point name, then give it an `actor` string matching a [cast recipe](../../src/ui/art/cast.json). The point sits at the feet. Optional properties are `facing` (left or right), `shift` (day, evening or always) and `poi` (discovery ID). |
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

## Fallback art kit and shared controls

- The 1152 × 768 pixel canvas fits its viewport. Zoom up to 400% and drag to
  reach any edge. Fit map brings the whole village back into view.
- The timber palisade has openings at the south gate, north road, east road,
  and west bridge. The market sits on the cobbled main street, with the
  grocer’s stall, produce cart and windlass well around its edges.
- Poll’s forge opens onto a workyard off the north market road. Its pin links
  to his existing charcoal errand. The southwest cart track reaches the
  watermill and bends around the barn’s west side before reaching its
  loading yard. The cobbled apron draws over the dirt where they meet. On the
  buildings layer, the mill wheel draws over the side wall and dips into the stream.
  Footpaths branch to the lower wheat plots and the east gate.
  Standing wheat and cut stubble frame the yard, with bales, loose hay and
  a scarecrow alongside the paths.
- The western houses and cooperage make a tight passage behind the street.
  Use the Back Lanes discovery to reveal the shortcut marker. The cottages
  and named buildings use the new original village sprites.
- Regenerate the original palisade, crop tiles, gate and lane surfaces with
  `python scripts/build-bellhollow-fieldwork.py`. The assembled buildings
  and harvest props use map-sized copies of the original ImageGen sprites.
- The standing character frame and palette are shared with the main sprite.
  The map places it by the entrance to signify being in Bellhollow, not at the
  currently selected stop.
- The Back Lanes and Bell Loft use separate reveal overlays and controls. The lanes
  shorten the route to Bellhollow. The loft holds Orren's bell repair. The
  existing discoveries survive a reset. At 70% survey the Carter’s Yard
  ledger marks the wagon route between the mill and forge.
- Maren’s spare bed appears only while Bram is resting or awake in the
  village. In both versions the bed anchors his figure. The bedside and yard notes
  reflect Bess’s charcoal and Orren’s clear passage for the current loop.
- Labels and touch/keyboard controls are outside the art. The numbered list
  duplicates map selection without relying on the graphic or on color.

The Routes screen uses the same zoom and drag controls with a list of known
destinations. Choosing another place brings it into view at the current zoom.
Use Center to return to the selected place after dragging away from it.
The Travel button starts the existing physical journey.

## Poll’s mill round

Bellhollow’s grain cart starts each loop on a block beside the mill. Poll
works at the forge until Day 1 at 14:00, then goes to the mill to repair
the hub. At 15:00 he returns to the forge and the repaired cart is parked
by the barn. The two clock boundaries settle even if the player is away.
The Mill Yard stop describes what can be seen there and follows Poll’s
current location when linking to his errands.

Reading the mill’s repair slate records his working hour under People in the
Journal. A later loop lets you use that knowledge to hand Bess’s charcoal to
him quickly at the mill. The ordinary handoff stays available. A handoff
already started can finish as Poll leaves. The grain cart is separate from
Bess’s cart on Forest Path.

Edit the carts in `furnishings` and Poll’s two points in `residents`;
adjust their painted anchors separately.
Keep the names `poll-at-forge` and `poll-at-mill` so the existing repair
events still select the correct position. Orren moves from `orren-at-market`
to `orren-at-loft` after the player learns about the rope guide and finds
the loft. Brandon requires the Back Lanes discovery. Toren leaves the market
while he is bringing Bram to Maren.

Day workers yield to the lamplighter when the map enters dusk. This visual
shift never switches off an action. All residents use the same regular idle
as the player. See the [character workshop](pixel-art.md#villagers-and-the-west-sentry)
to make a new outfit or add a resident.

## Bellhollow and Forest Path errands

Poll’s forge and the market are starting points for two optional jobs. Poll
needs Bess Orm’s dry charcoal for his forge. Fresh ruts lead to her snagged cart,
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
