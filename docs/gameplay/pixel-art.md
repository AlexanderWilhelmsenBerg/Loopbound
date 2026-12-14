# Act I pixel art

The World view has illustrated 1152 × 768 maps for the Hollow and Bellhollow.
Zoom and drag to look around. The pin list offers keyboard and touch access to
the same places. Browsing takes no loop time. Pins and landmark artwork follow
the protagonist's discoveries. The tavern, ordinary cottages, kiln, yards
and their furnishings are map scenery. They have no associated interactions.

## Sources

- [Cainos, Pixel Art Top Down – Basic v1.2.3](https://cainos.itch.io/pixel-art-top-down-basic)
  supplies the trees, grass, paving, and stone props. The Hollow uses the split
  stone ring, broken pillar, carved slab, and rubble already in the pack.
- [Tiny Tileset, Village LITE](https://tinytileset.itch.io/village-forest-tileset-free)
  supplies the cottages and village props. Loopbound adds custom layouts,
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
