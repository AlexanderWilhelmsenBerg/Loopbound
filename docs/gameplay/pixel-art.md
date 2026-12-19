# Act I pixel art

## Hollow walking prototype

The Hollow uses front, profile, diagonal and back sprite views for Wren,
Kestrel and the west sentry. The player atlas reuses the right-facing views
mirrored for the three left-facing directions. Its second row supplies a
walking pose. The art lives in `src/ui/art/hollow-map-actors/`.

Map-focused arrow keys or WASD and the directional touch pad move the player.
Press E or **Inspect** near a discovered place to select its existing action
links. Walking is local presentation state. Survey, travel and actions
continue through the game simulation. To adjust where the player can walk,
edit the path centre lines and clearance radii in
[`hollowMovement.ts`](../../src/ui/maps/hollowMovement.ts). Each path can
use the same discovery ID as its survey artwork.

The World view has a local map for each of the 17 Act I regions.
Zoom and drag to look around or use the list of known places. Browsing takes no
loop time. Pins and landmark artwork follow the protagonist's discoveries.

## Local map authoring

Open **Maps → Act I · local maps** in the Godot workspace to inspect or edit
[areaLayouts.json](../../src/ui/maps/areaLayouts.json). The 14 outdoor layouts
share a 36 by 24 drawing grid. The Hollow, Bellhollow and the tower interior
keep their own artwork and controls. The gate and the grounds share a region.

- Use `columns` for the map width in 32-pixel tiles. Each coordinate pair is
  measured from the top left of the drawing grid. A prop’s anchor is its feet.
- Put the starting position in `hero`. Place a routine actor with `resident`.
  Each grove in `trees` has a centre x and y, two radii and a count. Scatter
  is deterministic. Allow space for the crowns above the grove.
- Set `terrain` to the exact filename of a 3:2 image in
  [terrain](../../src/ui/art/terrain). The outdoor sheets use 768 × 512 WebP
  files. Paint the permanent ground, roads, banks and water together. Leave
  clear sites for the buildings, trees, equipment and people.
- Put movable scenery in `props`. Its y coordinate sets the draw order. For a
  learned route, add an entry to `trails` with an SVG path in `d` and the
  discovery in `when`. The marks appear only after discovery. Use the same
  condition on related clues and stops. Keep these clues out of the background.
- Give each stop a stable `id`, a short `name`, a position and optional `actions`
  from the same region. Leave at least one stop visible on first arrival.
  Only actions currently visible to the player become links. Selecting a link
  focuses the existing task, including a task inside a group.
- [Scene conditions](../../src/ui/maps/areaState.ts) read surveys, journal
  topics, appointments and current-loop observations. When adding an art key
  or condition, update the [editor checks](../../src/ui/maps/validateAreas.ts)
  and the rendering code together. Use `npm run author -- check` before saving.

### Export the art

Run `npm run maps:export` with Playwright Chromium installed. Open
`output/Act-I-maps/index.html` to compare each background with its dressed
scene. The exporter starts Vite locally and uses a disposable browser profile.
Each of the 18 views has a pair of 1536 × 1024 PNGs with matching filenames
under `backgrounds` and `full`. Map controls, the player and the clock tint
are hidden. The full views include staged discoveries and residents, so they
contain spoilers. The ferry is docked, the hare is penned and the chamber
ritual is underway. These are reference exports. The game still renders
individual props and responds to the current loop.

The study’s cleared variant lives in
[map-sources](../../art-previews/map-sources/empty-study.png). The furnished
study and chamber retain their painted architecture. The chamber’s glyphs,
Vane and the captive are separate live layers.

### What to check in play

| Area | Check |
| --- | --- |
| Forest Path | The cloth is visible on arrival. The yew can be remembered. Bram’s condition requires a visit this loop. |
| Bandit Camp | Observing relief gives the optional supply timing. Crossing the watch opens the inner tent stops. The return road goes to Forest Path. |
| Witch’s Clearing and Ridge Beacon | At 15:00 the pen opens and the keeper takes his lantern downhill. The witch stays. The keeper returns at 18:00. |
| Old Mill and Birch Bell Relay | Trace the working race and the dry run separately. Check the tied boat at 19:00 and the closed hood at 22:00. |
| Slate Quarry and Charcoal Ring | Find the assay tray apart from the scales. The cold seal has two cuts and no resident teacher. |
| Orchard Row through the Fallen Oak | Keep pursuit above the map. The print beyond the ford requires reading the bank. The glint follows the drop scene. |

## Layout

- **The Hollow.** A continuous dirt trail runs from the south approach to the
  western watch. Branches take the player to the crossing, deer trail, shrine,
  campsite, and the spring and herb bank. The root hollow sits in a pocket
  beside the fork. The ruin pieces appear once the stones are known.
- **Bellhollow.** The palisade opens at the four through-roads. The south
  gate leads to the market well and grocer’s stall. Poll’s forge sits off the
  north street, and the clustered western houses enclose the back lanes.
  The southwest cart track connects the grain barn, mill and fenced wheat
  field. The abandoned Old Mill remains a separate destination.

Both maps keep forest and landmarks above the ground. Bellhollow’s
[Tiled map](bellhollow-map.md) uses a painted terrain sheet beneath editable
buildings, fields, furnishings and named points of interest. The four earlier
ground and road layers remain switchable layout guides.
The Hollow uses [locationMapLayout.json](../../src/ui/maps/locationMapLayout.json)
for its pins.

The outdoor maps follow the in-game clock. Daylight runs from 07:00 until
18:00, dusk deepens into night at 20:00, and dawn begins at 05:00. Bellhollow's
lanterns use editable light points. The tint applies to artwork and the
character, leaving the map controls and pins legible.

The Hollow's woods are assembled from individual tree sprites and a separate
forest floor pass. Trees that obscure paths leave the map once their survey
area is known. The [survey footprints](../../src/ui/maps/hollowSurveyAreas.json)
also define which paths are visible. The root clearing is visible on arrival,
and a completed survey reveals the full path layer. Existing survey and
Journal knowledge determine the view across loops.

## Vane’s tower

The Routes map places the tower silhouette once the approach is known. The
World view opens at the gate. Select **Grounds** to see the lower slope, field
library and surveyed landmarks. Inside, the room selector
shows the ritual chamber or Vane’s study. Browse them at any zoom without
advancing the clock. Study links follow the existing visibility of their actions.

The exterior and interior blue glyphs are independent SVG layers over the
[original room and tower artwork](../../src/ui/art/tower). The chamber reads the
engine’s terminal coupling state. The protagonist and captive share the tower’s
matching character designs. A girl protagonist finds Kestrel and a boy
protagonist finds Wren. The captive lies on the center pedestal and struggles
until coupling, when the figure goes still and the rings dim. A successful
rescue empties the pedestal. Both the system and game reduced-motion settings
stop the pulsing and captive animation.

The artwork was generated with built-in ImageGen. [See the prompts](tower-art-prompts.md).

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

## Playable characters

[Compare the animations](../../art-previews/player-animations/Loopbound-players.gif) or browse the [outfit and spell variants](../../art-previews/player-animations/Loopbound-layers.png).

Both the status panel and the local maps draw Wren or Kestrel from the
[same right-facing sheets](../../src/ui/art/player). The tower captive
retains a separate prone pose. Idle breathing, the chase, travel, drills,
combat, spell weaving, work and meals read the existing task or game event.
They never advance the clock. The game setting and the system reduced-motion
preference each select one readable frame for the current action.

[Preview the idle gestures and blades](../../art-previews/player-animations/Loopbound-gestures.gif).
The preview shortens the pauses. In game, after 12 real seconds of idle
time Kestrel brushes back his hair or Wren shifts her weight and blows a
kiss. After another 18 seconds of breathing, both characters throw up their
hands and shake their heads. The gestures alternate with 18 seconds between
them. A task interrupts the gesture. Dialogue, meals and reduced motion
suspend the idle sequence. The map and panel share one animation clock.

Once the campsite sword is known or carried, **Settings → Blade appearance**
offers the original steel design, a short sword, a knife, a bastard sword,
a long katana and a dark bastard sword with a ruby inset. The choice applies
to armed idle and combat. Serah still lends a wooden practice sword.
The save stores only the cosmetic preference in `settings.bladeStyle`.
Older saves and unknown styles use steel. The player must still recover
the sword each loop. These choices have no effect on progression or damage.

[`playerLayers`](../../src/ui/playerAnimation.ts) matches both sleeves to the
tunic. The near hand covers the grip, and the blade moves behind the body
during gestures. A bow is available for authored ranged actions. Act I does
not award one. The amulet appears after binding. The wardrobe and hair change
after 8, 20, 50 and 100 loops.

### Authoring a layer

1. Edit the key poses or named variants in
   [the sprite compiler](../../scripts/build-player-sprites.mjs). Each frame
   uses a 64 × 64 cell with a foot anchor at (24, 57). A pose stores joint
   positions and hand sockets. Its timing array gives each frame's duration
   in milliseconds and `still` selects the reduced-motion frame.
2. Add the matching appearance in `playerAnimation.ts`. For a selectable
   blade, register its stable ID in `BLADE_STYLES` in `src/model/types.ts`
   and its label in `bladeNames`. Put each variant on its own grid with
   the same frame order in every layer. Keep the sheet dimensions within
   the compiler's 4096-pixel limit.
3. Run `node scripts/build-player-sprites.mjs` with the project dependencies
   and Playwright Chromium installed. Check in the PNGs and `clips.json`
   together. The compiler checks for edge contact. The game loads the packed
   sheets directly and needs no sprite compiler at runtime.
4. Run `npm test -- tests/player-animation.test.ts` and
   `npm run test:e2e -- tests/e2e/player-animation.spec.mjs`. Check the hand,
   scarf tails and boot contacts in motion, including at phone width.

The [profile inputs](../../scripts/player-profiles) use the tower cast as
references. [ImageGen prompts](player-art-prompts.md) record both profiles.
The articulated poses, costumes, equipment and magic are original pixel
art authored in the sprite compiler.

## Villagers and the west sentry

Run `npm run dev` and open [/scripts/cast-workshop.html](http://localhost:5173/scripts/cast-workshop.html)
on the development server. The workshop uses the game's `CastFrame`. It is
a separate development page and is omitted from the shipped game.

1. Pick an existing character. Swap the head, headwear, outfit, outer layer
   and equipment. Flip the preview to check the silhouette. Facing belongs
   to the map placement and stays out of the costume.
2. Enter a stable ID and use **Export character**. Merge that single entry into
   [cast.json](../../src/ui/art/cast.json). Reuse a speaker ID to enable a
   dialogue portrait and a remembered face after a conversation. A note
   mentioning someone by name alone doesn't create a portrait.
3. Add the new ID to a point in [Bellhollow’s residents layer](bellhollow-map.md)
   or an appropriate encounter. Keeping an appearance in the registry alone
   never creates a meeting, task, discovery or save field.
4. Select a frame to pause playback and adjust its hold. **Export timing**
   writes the milliseconds array for the sprite compiler's shared `breath`
   setting. Changing this affects all regular idles, including the protagonist.
   The workshop edits only its own tab. Reloading discards unexported changes.

[Cast parts](../../scripts/cast-parts.js) are original pixel drawings on the
player's idle keys. The same outfit and sleeve sheets serve every character.
The compiler also packs one six-frame strip per head, hat, coat and prop in
`cast.png`, plus hands for each complexion in `hands.png`. A character uses
a handful of strip names. Adding another combination needs no new image.
When adding new art or changing timing, regenerate as described above.
Check `npm test -- tests/cast.test.ts tests/bellhollow-tiled-map.test.ts`
and `npm run test:e2e -- tests/e2e/cast.spec.mjs`.

The west sentry faces into the Hollow once his watch route is known. His
portrait also appears during the forced encounter. Defeating him or slipping
by clears his position for that loop. The game keeps other unnamed bandits
anonymous. The witch, Bess, apprentice, assayer, watchkeeper and ferryman
appear alongside their local scenes. Bram lies still at the yew or in Maren’s
bed when present. His standing sprite requires the awake state.

## Sources

- The local scenes use selected sprites from the supplied medieval and siege
  camp collections. Only the selected PNGs are staged in the game art folders.
  The field equipment and changing clues use small SVG drawings. Check the
  collections’ redistribution terms before distributing a build.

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
  supplied the earlier 32 × 32 character atlas. The legacy composition
  script still supports that artwork.

The artists allow use in games and restrict redistribution of their source
assets. This repository ships the composed game art and a 32 × 32 character
atlas. Keep the original downloads outside the repository. Install Pillow and
pass the three original ZIP downloads to regenerate the game art.

    python scripts/compose-pixel-art.py path/to/cainos.zip path/to/eris.zip path/to/village-lite.zip
