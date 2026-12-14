# Act I pixel art

The World view has illustrated 1152 × 768 maps for the Hollow and Bellhollow.
Zoom and drag to look around or use the list of known places. Browsing takes no
loop time. Pins and landmark artwork follow the protagonist's discoveries.

## Layout

- **The Hollow.** A continuous dirt trail runs from the south approach to the
  western watch. Branches take the player to the crossing, deer trail, shrine,
  campsite, and the spring and herb bank. The root hollow sits in a pocket
  beside the fork. The ruin pieces appear once the stones are known.
- **Bellhollow.** The south gate opens onto a cobbled street from the market to
  the north road. Smaller lanes lead to private yards and named destinations.
  The millstream on the west edge powers the working watermill, and the cart
  lane reaches the mill yard and the gate of its fenced wheat acre. The mill
  and wheat are scenery. The abandoned Old Mill remains a separate destination.

Both maps have separate ground, path, forest and landmark layers. The paths
include water and crossing surfaces. Bellhollow also has editable buildings,
furnishings and named points of interest in its [Tiled map](bellhollow-map.md).
The Hollow uses [locationMapLayout.json](../../src/ui/maps/locationMapLayout.json)
for its pins.

Both location maps follow the in-game clock. Daylight runs from 07:00 until
18:00, dusk deepens into night at 20:00, and dawn begins at 05:00. Bellhollow's
lanterns use editable light points. The tint applies to artwork and the
character, leaving the map controls and pins legible.

The Hollow's woods are assembled from individual tree sprites and a separate
forest floor pass. Trees that obscure paths leave the map once their survey
area is known. The [survey footprints](../../src/ui/maps/hollowSurveyAreas.json)
also define which paths are visible. The root clearing is visible on arrival,
and a completed survey reveals the full path layer. Existing survey and
Journal knowledge determine the view across loops.

## Modular village tiles

Open the [original village palette](../../src/ui/maps/authoring/loopbound-village.tsj)
or the [assembled sample map](../../src/ui/maps/authoring/village-sample.tmj)
in Tiled. Each part occupies one 32 × 32 cell. The slate and moss roofs
have caps, courses and eaves with left, center and right pieces. Extend a
building horizontally using the center pieces. The clay gable uses its
three columns in order. Place the roof on a layer above the wall. Use
the stone, plaster or timber corners to finish the facade, then fit a
window or door from the same family.

The kit includes meadow, cobbles, dirt edges, fence joins, crops, workshop
props and a four-part well. Bellhollow has the palette embedded. For a
new tile layer there, use the `atlas` string property with the value
`Loopbound Modular Village`, and paint on that layer with tiles from the
palette. Keep discovery markers on their own existing object layer.

Run `python scripts/build-village-tileset.py` to regenerate the original
atlas, standalone palette, and sample without third-party art downloads.

## Sources

- [Cainos, Pixel Art Top Down – Basic v1.2.3](https://cainos.itch.io/pixel-art-top-down-basic)
  supplies trees, grass and stone props. The Hollow uses the carved slab,
  broken pillars, and rubble. Bellhollow uses the same forest foliage and
  incorporates Cainos barrels, crate details and fieldstones into its yards.
- [Tiny Tileset, Village LITE](https://tinytileset.itch.io/village-forest-tileset-free)
  supplies the red flower clusters.
- Loopbound's village architecture uses original roof planes, stepped slate
  edges, timber fronts and pale masonry. The tavern table, herb-drying rack,
  well, market awnings and other furnishings are separately placed sprites
  in [the village art folder](../../src/ui/art/village).
- [Eris Esra, Character Templates Pack v4.2](https://erisesra.itch.io/character-templates-pack)
  supplies the base character poses. Loopbound adds clothing, the amulet, hair
  palettes and item poses. The padded 16 × 32 source poses fit a 32 × 32 game cell.

The artists allow use in games and restrict redistribution of their source
assets. This repository ships the composed game art and a 32 × 32 character
atlas. Keep the original downloads outside the repository. Install Pillow and
pass the three original ZIP downloads to regenerate the game art.

    python scripts/compose-pixel-art.py path/to/cainos.zip path/to/eris.zip path/to/village-lite.zip

The character panel and map use the same atlas. Ration use, authored tastings,
chase travel, sword use and spell categories select poses from game state. The
atlas contains bow poses for ranged actions. Act I does not award a bow.
Magic effects and map animation respect the game's reduced-motion setting.
