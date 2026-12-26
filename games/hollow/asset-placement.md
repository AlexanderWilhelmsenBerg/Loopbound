# Asset placement in the Hollow

**Start with what belongs here.** For a mushroom, find a sheltered root or a fallen log where damp leaves would collect. For a bench, find a level spot where someone would stop to rest. Leave the ground bare if there is no convincing reason to put anything there.

## Ember Camp

![Godot view of Ember Camp. Two mushrooms sit on a moss bed to the left of the trunk. The study point is on the verge. The dashed line follows the two roads.](../../art-previews/hollow/field/placement/camp.png)

**The plant and the player need different positions.** The two study mushrooms used to sit in the junction. Now the silver and copper caps grow together left of the trunk. Kestrel can examine them from the trail. The gold dashes mark road centres. The mint box shows the ground reserved for moss and stems.

| Ground position | Purpose |
| --- | --- |
| Tree foot `(1663, 1595)` | Anchors the group and shelters it under the crown |
| Bed centre `(1634, 1602)` | An offset of 29 pixels left and seven down keeps the caps clear of the trunk |
| Study point `(1665, 1630)` | Walkable ground within reach of both stems |
| Fork `(1668, 1641)` | Stays open for travel and still brings up the study prompt |

## Dress a patch of ground

1. **Walk it empty.** Trace both sides of each road, the inside of bends, bridge landings, gate openings and the route to each door. Reserve turning room for the party and patrols. Check the footpath after a hidden route opens, too.
2. **Set the large shapes.** Start with banks, rocks, buildings and tree trunks. Place each at its ground contact. Match solid objects to the walking mask. A crown can hang over a lane if the trunk stays clear and the player remains readable underneath.
3. **Find the sheltered side.** Look for a hollow between roots, leaf litter below a bank, a decaying log or the shaded foot of a boulder. Use a little moss to tie a group to that surface. Skip exposed, trampled and sun-bleached ground for these woodland mushrooms.
4. **Break up the rhythm.** Put different-sized caps close together, leave some trees bare and vary which side has cover. Follow a damp seam for a short stretch, then stop. Avoid evenly spaced pairs along the trail.
5. **Walk it dressed.** Check from both directions at game scale. Pause at each prompt and try it. Look again in bright light and moonlight. Check the silhouettes before and after learning Mycology, including the grey caps.

## Pick a place for each asset

| Asset | Look for | Keep clear |
| --- | --- | --- |
| Woodland mushrooms | Mossy root pockets, damp leaf litter, sheltered side of a fallen birch | Bare road, wheel tracks, fire ring, exposed slabs, open water |
| Moss and ferns | Rock seams, shaded roots and the bank above the waterline | Walked stair treads, cut timber faces and planked decks |
| Grass and flowers | Sunlit clearings, field margins and irregular tufts tapering toward the road | Trampled centres, thresholds and the space a clue needs to read |
| Bushes and hedges | Dry bank above the high water edge, gaps between trunks, field boundaries | River channel, bridge ends and the full width of paths, even at maximum sway |
| Reeds and river rocks | Shelves at the waterline, shallow margins, eroded bends | Main channel and boat approaches. Only deliberately aquatic or submerged pieces cross the waterline |
| Fences, crops and rails | Headlands outside the moving wheat, posts on firm ground, rails following the stair pitch | Stair landings, gates and harvest access |
| Benches, signs and stalls | Level pockets beside a route, a view for a seat, a visible turn for a sign, room to queue | Through traffic, door swings and patrol corners |
| Docks and piles | Low approach, connected deck surfaces and supports extending into the water | Gaps in the walking surface, berths and turning space |
| Clues and characters | Where the event happened or the person works. A dropped item can mark a chase route | Hidden prompts, blocked approaches, scenery that looks like a second copy of a quest item |

Shade and moisture are **art decisions**. Use lasting shelter and signs of damp ground. A passing shadow alone is a poor reason to place a colony. The game moves the light during the day and has no soil moisture simulation. A dry-ground check means the bed is above water. It can still look damp.

## What stops an APK build

The [Hollow workflow](../../.github/workflows/hollow-godot-apk.yml) runs the [district audit](../../scripts/hollow/placement.mjs) before export. It replays the brush in a temporary folder, including objects painted into the ground. It compares the submitted scenery, collision masks, atlas, ground paintings and journal maps to the replay, then checks the building transforms in the shipping model. Native image pixels must match exactly. Only the resized journal thumbnails allow one colour step per channel for platform rounding. Rebuild the [districts](README.md) from the edited sources.

| Check | Rule |
| --- | --- |
| Roads | Use the full painted road width for trees, bushes, wheat, seats, cargo, signs and loose equipment. Check furniture footprints against the walking lane. For fixed structures that frame a street, protect the lane at their supports or centres and check access in Godot. |
| Water | Ground props need land under their feet. Cargo over water needs a deck. Boats need an open berth. Check bank rocks, bridge rails, moorings and piles according to their use. |
| Buildings and farms | Keep an approach outside the sill, stairs between their rails, moving grain away from fences, and solid objects registered on the walking mask. |
| Quest props | Keep Blender pins and their story conditions in sync with the [layout](../../art-source/hollow/field/map-workshop/layout.json). Check for missing or extra props, including multiple instances of one sprite. |
| Characters | Keep a walkable approach and a distinct place for the actor to stand. Use `actor_offsets` in [areas.json](field/areas.json) for a narrow bank or doorway. Offsets are in ground pixels from the conversation site. Check the full patrol against painted objects as well as solid ground. |

The [Godot world check](field/verify_world.gd) visits every entry in the area list, including the tower interior and quarry where there is no scenery layer. It checks starting points, interaction positions, actors, woodland roots and site approaches. The journey and district tests exercise the routes in story order. When a moved solid covers an old save position, Continue chooses nearby clear ground on the district guide grid, respecting story locks. The save format is unchanged.

For a failed build open **Hollow-review → logs**. Read `paintings.log` for stale artwork, `placement.log` for district geometry, `world.log` for game positions and `districts.log` for roads and patrols. Reproduce the district check from the repository root in PowerShell. It writes only to a new temporary directory.

```powershell
npm ci --prefix scripts/hollow --ignore-scripts
$scratch = (New-Item -ItemType Directory -Path (Join-Path $env:TEMP ([guid]::NewGuid()))).FullName
$brush = (Resolve-Path art-source/hollow/field/districts.gd).Path
godot --headless --path games/hollow --script $brush -- $scratch $PWD sources
node art-source/hollow/field/districts.mjs $scratch --audit
node scripts/hollow/placement.mjs $scratch
godot --headless --path games/hollow --script $brush -- $scratch $PWD verify
```

When you add a staged prop, define its ground contact in `contacts()` and add a failing example in `rejectionTests()`. Give painted props a footprint in the district brush. Use the [review gallery](../../scripts/hollow/README.md) to check the result at native scale. The tests cannot identify individual objects inside a single background painting, judge artistic intent or guarantee visibility from every camera position.

## Mushroom authoring and checks

Use ground pixels, increasing east and south. Measure from the trunk at soil level. In the [woodland list](field/woodland.gd), a row is `[root_x, root_y, dx, dy]`. For example, Ember Camp uses `[1663, 1595, -29, 7]`. Start about 20–28 pixels from a root. If a bed crowds a path, try the other side of the tree, choose another tree or leave it out.

- **Scenery** uses the woodland list and [district brush](../../art-source/hollow/field/districts.mjs). The [prop kit](field/prop_kit.gd) builds the moss and caps. See the [Bellhollow layout notes](../../art-source/hollow/field/district-studies.md) for streets and structures.
- **Study sites** also use [interaction points](field/route.gd). The [camp sprites](field/practice/signs.gd) share the moss bed so a second set of caps does not appear there. At the river, keep the two painted specimens beside the fallen birch. Move those pins in the [field atlas](../../art-source/hollow/field/map-workshop/README.md) and re-export them.
- **Roads** come from [the Hollow's own path list](field/roads.json) and [the other areas](field/areas.json). The walking mask includes accessible grass. Walkability alone cannot tell you where a road ends.

The [world check](field/verify_world.gd) verifies a real trunk within 33 pixels of each woodland bed. It checks the whole 47 × 19 bed and a 17 × 9 ground footprint for each painted teaching cap against map bounds, water and road segments, leaving four extra pixels at the road edge. Each teaching cap must be within 17 pixels of its moss or log and within study range of a walkable approach. The [practice check](field/verify_practice.gd) exercises the prompts and recognition. Inspect shade, visibility, wind clearance and the irregular painted edges by eye.

Run from the repository root with Godot 4.8. The world check and guide capture use a display.

```powershell
node art-source/hollow/field/check-layout.mjs
node art-source/hollow/field/check-quests.mjs
godot --headless --path games/hollow --import
godot --path games/hollow --resolution 640x360 --script res://field/verify_world.gd
godot --headless --path games/hollow --script res://field/verify_practice.gd
```

To refresh the example after a layout change, run the [annotated capture](../../art-source/hollow/field/preview-placement.gd) and inspect the result before committing it.

```powershell
$preview = (Resolve-Path art-source/hollow/field/preview-placement.gd).Path
$output = (Resolve-Path art-previews/hollow/field/placement).Path
godot --path games/hollow --resolution 640x360 --script $preview -- $output
```
