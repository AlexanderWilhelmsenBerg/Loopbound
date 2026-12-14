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

Both maps load independent ground, path and forest images. The paths include
water and crossing surfaces. Bellhollow adds a buildings pass, and each map
has a landmark pass drawn over the scenery. All passes use the same canvas,
and their pins use [locationMapLayout.json](../../src/ui/maps/locationMapLayout.json).

The Hollow's woods are assembled from individual tree sprites and a separate
forest floor pass. Trees that obscure paths leave the map once their survey
area is known. The [survey footprints](../../src/ui/maps/hollowSurveyAreas.json)
also define which paths are visible. The root clearing is visible on arrival,
and a completed survey reveals the full path layer. Existing survey and
Journal knowledge determine the view across loops.

## Sources

- [Cainos, Pixel Art Top Down – Basic v1.2.3](https://cainos.itch.io/pixel-art-top-down-basic)
  supplies the trees, grass, and stone props. The Hollow uses the carved
  slab, broken pillars, and rubble already in the pack.
- [Tiny Tileset, Village LITE](https://tinytileset.itch.io/village-forest-tileset-free)
  supplies village props. Loopbound adds the cobblestones, wheat, watermill,
  architecture, the market awnings, fences and furnishings where needed.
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
