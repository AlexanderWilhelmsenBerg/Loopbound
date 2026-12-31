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

## Check the approaches

Use the [route rule](worldbuilding.md#routes-and-elevation-on-every-map) before dressing a slope. Sketch the landings and mark the users of each route. Leave room for a loaded cart to turn and for water to drain downhill.

1. **Compare the climbs.** From the same fork to the same landing, divide the rise by the horizontal distance along each route. On a height map, sample the ground at the traveller’s feet through the bends. Compare short stretches too. A long flat approach can hide a final pitch as steep as the stairs.
2. **Read the fork at walking height.** In Bell Court, the steps should give pedestrians the shortest approach from Well Market. Keep the west lane low beside the retaining wall until it bends around the homes. The east cart road should gain height gradually. Follow the paired ruts past the drain and watch the exposed wall grow shorter toward the landing.
3. **Walk both ways.** Try the centre and edges of each route, including diagonal cuts beside the steps. Check that boots meet the surface, walls stop movement, and residents still reach doors and stalls. Repeat at dusk without markers. Ask a fresh player which route would take a grain cart and what gave it away.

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

### Walking surfaces and return roads

Add `return_via` on each destination in [areas.json](field/areas.json). It names the original departure site in its parent area, matching the quest's travel step. The return marker defaults to the arrival point. Set `exit` only to move it along an entrance path within reach of the spawn. Confirm both directions with touch controls visible. Keep intersections clear of competing quests. A return must never reveal an area the player has yet to visit. The sentry crossing keeps its own replay rules.

The nine small painted areas use the same 360 × 240 coordinates for sites, roads and the outlines in `walkable` and `solids`. Each outline is a closed ring of alternating x and y values. Omit a repeated last vertex. Overlap adjoining terraces at stairs, landings and traversable slopes. Leave a gap on opposite sides of a cliff. Include open yards, grass and decks. Subtract rocks, furniture, building bases, water, walls and the base of large machinery. [Footing](field/footing.gd) rasterises one single-channel image on arrival and removes the live tree trunks. The compass uses a five-pixel grid over that surface. The road lines still reserve space for traffic and props. The larger districts use their authored masks as before.

Run `verify_authoring.gd` to check polygon and road references. Run `verify_journey.gd` for the flood from each entry, quarry movement in both directions, the Places button and every return journey. `verify_world.gd` also checks open water on illustrated maps. `verify_autosave.gd` covers continuing from the former scale position and a legal upper shelf. Check the exit from the yard and the distant edges of the map with both touch and keyboard controls.

### Trade routes and field evidence

Use [traces.json](field/traces.json) for recurring marks. Each row has a material or print in `kind` and a flat `line` of x,y pairs using the same units as that area's sites. The Vale uses survey units multiplied by 12. The Hollow and painted districts with a `size` use field pixels. The nine smaller painted plans, including Forest Path, multiply survey coordinates by three. Project each footfall after placement. Check both wheels at corners.

Choose the restriction that fits the evidence. `need` checks a current-loop fact, `gate` checks a visible Vale destination, `trail` checks a discovered Hollow route, and `focus` requires active Focus. They combine. Keep marks from disclosing an unknown route during the orchard chase. Use [field details](field/field_details.gd) and [waterworks](field/waterworks.gd) for moving props. Read their state from existing facts so repair, release and rescue reset with the world.

Use a unique local observation with a visible time cost for optional stops. Keep the mouth on open ground and give each approach to one hidden path the same memory key. In [woodland.gd](field/woodland.gd), add a root to the coppice, its bed to the verge, a matching study entry and a discovery key in `NEEDS` if concealed. A locked bed should offer no interaction even if the hero stands within reach on the other side of the bush.

At the Orchard Road ford, `roads` follows the walkable tops of the stones. `ford_bed` records the underlying painted crossing and shares its width and endpoints. Adjust intermediate footsteps on the road line to keep the painted banks and the seeded tree placement stable.

The build runs [verify_traces.gd](field/verify_traces.gd) at one-pixel intervals along public road lines in the orchard and painted fields, along evidence lines and along the two new hidden trails. [The tour](../../art-source/hollow/field/living-paths.gd) uses controller input and real interactions to reach both beds. The clips stage separate quest states with the HUD hidden. To capture the same views, start in the repository root with an empty output folder outside the project and 1.6 GB for the temporary recording.

```powershell
godot --path games/hollow --resolution 640x360 --fixed-fps 30 --audio-driver Dummy --disable-vsync --script "$PWD/art-source/hollow/field/living-paths.gd" -- "$PWD/../field-tour"
node art-source/hollow/field/living-paths.mjs "$PWD/../field-tour"
```

### Forest Path

[The pass in Godot](../../art-previews/hollow/field/forest-path/pass.png) · [Alder Shelf](../../art-previews/hollow/field/forest-path/alder.png) · [Birch Glade](../../art-previews/hollow/field/forest-path/glade.png) · [The woodcutters’ yard](../../art-previews/hollow/field/forest-path/stool.png) · [Watch the courier and deer trails](../../art-previews/hollow/field/forest-path/tracking.mp4)

The old haul road climbs from the Hollow to Bellhollow. Its builders took a long bend around the rock and shored up the outer edge with stone. A stranded cart occupies the space beside the road where a wagon could pull over. At the top, a waypost marks the pass and stacked timber explains the east turn. The dry ravine below the split yew ends in fallen wood. Never draw steps or an open road into that edge.

The [rule for alternate routes](worldbuilding.md#routes-and-elevation-on-every-map) applies here. The narrow western spur reaches the dry shelter of the alders. On the sheltered ground below the rock, grass leaves room to pick out a limping trail to the yew. Keep the two routes visually distinct. Leave a clear sightline at the fork even when the tree crowns move. Fern Run loops south from the wagon road. A pole tally, chopping block and shelter belong together in Seven Winters Coppice. The burners’ shorter walk runs from the switchback to the upper road past a smoking mound and wattle hurdle. Deer take the narrow west opening below the wall to reach a fallen birch. All four study beds sit within reach of open ground beside tree roots. Check the camera at the split yew and below the bank so no bed appears to grow on a branch or cliff face.

The field and journal share the [forest artwork](field/places/forest_path.webp). The built-in ImageGen tool used the previous plate as a reference for [this art brief](../../art-source/hollow/field/forest-path-prompt.txt). The shipped WebP is lossless. Keep the ruts, charcoal, wool, footprints, mushrooms and Bram separate. Check before and after Bess’s lead, after reading the cart and after finding each destination. A player can explore the hollow independently of reading the trail.

In [areas.json](field/areas.json) one survey unit spans three field pixels. The 720 × 480 survey covers a 2160 × 1440 field. Its 180 × 120 footprint in Alder Vale meets the same west, north and east routes. After changing the footprint, update the connecting paths and rerun the Vale bake. The first two roads follow the wagon lanes. The remaining lines reserve room for the alder path, the cart, the meadow below the bank, Fern Run and the coppice. Each `hidden_paths` entry links a Tracking rank, observation sites at its mouths, a screen of foliage, a line of signs and additional walkable polygons. Paint these before subtracting solids and trunks. Rebuild the guide with the same ground when the route is learned. Edit the walkable polygons, solids, tracks and [tree roots](field/woodland.gd) together. The [height survey](../../art-source/hollow/field/forest-relief.gd) samples a 540 × 360 grid at four field pixels per texel. Keep the top road above the roots and the grass below them. The camera eases level at the nearest of the three valley openings.

Rebuild the relief after changing the grade. The APK checks compare it with the imported texture, test both wheel clearances and the incline, flood open ground and walk the courier trail, the deer run and the burners’ shortcut. Check all three crossings with the patrol clue learned, the study prompts with touch controls visible and the journal crop. To record a walk, use an empty output directory and allow 550 MB per temporary recording. Use `--hidden` for Birch Glade or `--cut` for Burners’ Cut. Give each walk a separate folder. Omit the flag to save stills.

```powershell
godot --headless --path games/hollow --script "$PWD/art-source/hollow/field/forest-relief.gd"
godot --headless --path games/hollow --import
godot --path games/hollow --resolution 640x360 --fixed-fps 30 --disable-vsync --script "$PWD/art-source/hollow/field/forest-path.gd" -- "$PWD/forest-walk" --walk
ffmpeg -n -f rawvideo -pix_fmt rgb24 -s 640x360 -framerate 30 -i forest-walk/walk.rgb -c:v libx264 -crf 16 -preset slow -pix_fmt yuv420p -movflags +faststart forest-walk/tracking.mp4
```
