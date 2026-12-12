# Act I pixel art

The World view offers illustrated maps for the Hollow and Bellhollow after arrival. Both maps use the existing action rows. The
map does not consume time or grant discoveries. Pins and landmark overlays
follow the current game's knowledge, and the list offers keyboard and touch
access to the same places. On touch, zoom first and then drag to other places.

## Sources

- Environment textures from [Cainos, Pixel Art Top Down – Basic v1.2.3](https://cainos.itch.io/pixel-art-top-down-basic).
  The composed layouts, roofs, market awning, herb bench and additional map
  details are specific to Loopbound.
- Character poses adapted from [Eris Esra, Character Templates Pack v4.2](https://erisesra.itch.io/character-templates-pack).
  Loopbound's clothing, amulet, hair palettes and item poses are drawn over the
  taller base. The source pack labels this base 16×32. Its actual v4.2 PNG cells
  have extra padding and are padded/cropped to the 32×32 game atlas here.

The creators allow use in games and restrict redistribution of their source
assets. Only the composed game artwork is included here. Keep the original
downloads out of the repo. For local art revisions, install Pillow and pass the
original ZIP downloads to the composition script.

    python scripts/compose-pixel-art.py path/to/cainos.zip path/to/eris.zip

The game uses the same atlas for the character panel and map marker. Ration use,
the authored tasting tasks, travel during the chase, sword use, and spell
categories select poses from existing game state. The bow poses are ready for
a ranged action category. The current Act I content does not award a bow.
Magic effects respect the selected school and reduced-motion settings.
