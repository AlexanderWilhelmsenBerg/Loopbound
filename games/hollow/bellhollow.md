# Bellhollow on Mill Brook

## Field contract

Render the original 3,456 × 3,600 terraced field at native scale. Use the [village painting](../../art-source/hollow/settlements/Bellhollow.png) as a composition study. Group houses on shared lanes, give them productive gardens, frame the market, and keep the wheat terraces outside the settlement's timber wall. Leave the dock open to the river.

Keep the same character scale on both sides of each gate, the 28 residents' walks, moving conversation targets and story conditions. Keep water, boats, mill and chimneys alive. Preserve time, quest state and prices across the change. Relocate saves from the enlarged map safely.

The district brush owns the painting, perspective buildings, journal art, feet and collision. Run placement checks, walk the streets and gates, and inspect rendered views from player height before accepting a change.

## Bell Court approaches

[Watch both climbs together](../../art-previews/hollow/field/court/approaches.mp4) · [Stairs](../../art-previews/hollow/field/court/steps.png) · [Cart bend](../../art-previews/hollow/field/court/bend.png) · [West lane](../../art-previews/hollow/field/court/west.png)

Bell Court stands 36 field units above Well Market. Someone hurrying to the bell can climb straight up the 75-unit flight between the banners. A grain wagon needs a gentler slope. Its paired ruts turn east, follow the drain around the end of the retaining wall and return to the upper landing. On the west side the cottage lane stays low in the shadow of the wall and rises farther north. The [route rule for every map](worldbuilding.md#routes-and-elevation-on-every-map) explains when to keep separate approaches.

The [district brush](../../art-source/hollow/field/bell-court.mjs) takes the ruts and lane from the town roads. Check the walk mask and height texture together after any change. The placement check sweeps a 32-unit cart corridor and tests both wheel tracks and the centre. The [field test](field/verify_districts.gd) walks all three routes in both directions and checks that the wall stops shortcuts.

Both recordings start at the market fork (1160, 2112) and use the same walk input at 30 ticks per second. First arrival at the landing (1160, 1980) takes 4.3 seconds by stairs and 18.9 by road. The traces plot ground height against elapsed time on the same scale. The village keeps moving after arrival. The labels and graphs belong to the comparison only.

To repeat the walk, use empty output directories and allow about 1.2 GB for the temporary files.

```powershell
godot --path games/hollow --resolution 640x360 --fixed-fps 30 --disable-vsync --script "$PWD/art-source/hollow/field/climb.gd" -- "$PWD/steps" --steps
godot --path games/hollow --resolution 640x360 --fixed-fps 30 --disable-vsync --script "$PWD/art-source/hollow/field/climb.gd" -- "$PWD/cart" --cart
node art-source/hollow/field/compare-court.mjs steps cart court
```

## Walking camera

The earlier camera study below shows the village before the Bell Court road works.

[Watch both cameras on the same walk](../../art-previews/hollow/field/camera/climb.mp4) · [Quay steps](../../art-previews/hollow/field/camera/steps.png) · [Bell courtyard](../../art-previews/hollow/field/camera/bell.png) · [High fields](../../art-previews/hollow/field/camera/terrace.png)

The street camera looks down at 52° above horizontal. It eases toward the overhead view at open valley exits and near the limits of the field. [BellView](field/bell_view.gd) gives the terrain and architecture the same perspective. Use `anchor(heel)` when drawing a sprite or its marker and use the plan position for travel, interaction and depth order. Keep the map plates in overview mode. The lighting and occlusion passes use the inverse projection to locate painted features.

To repeat the comparison, run these commands from the repository root with Godot and ffmpeg available. Use three new output directories. The two lossless streams need about 5.4 GB together. The recorder starts once on the pier, drives the field controller at 30 ticks per second and hides the HUD. The encoder checks that every tick has identical coordinates and height in both runs.

```powershell
godot --path games/hollow --resolution 640x360 --fixed-fps 30 --disable-vsync --script "$PWD/art-source/hollow/field/climb.gd" -- "$PWD/before" --level
godot --path games/hollow --resolution 640x360 --fixed-fps 30 --disable-vsync --script "$PWD/art-source/hollow/field/climb.gd" -- "$PWD/after"
node art-source/hollow/field/compare-climb.mjs before after comparison
```

## From the quay to the barn

[Watch the field walk](../../art-previews/hollow/field/hillside/bellhollow.mp4) · [Android controls](../../art-previews/hollow/field/hillside/android.png) · [Barnyard on Android](../../art-previews/hollow/field/hillside/barn.png)

| Mill Quay | Swallow Lane | Northfields |
| --- | --- | --- |
| ![A net between the piles at dusk](../../art-previews/hollow/field/hillside/tide.png) | ![Washing over the drain](../../art-previews/hollow/field/hillside/lane.png) | ![The first harvest terrace](../../art-previews/hollow/field/hillside/wheat.png) |
| ![The long wharf steps](../../art-previews/hollow/field/hillside/bank.png) | ![Raised kitchen gardens](../../art-previews/hollow/field/hillside/high.png) | ![The upper shelf](../../art-previews/hollow/field/hillside/shelf.png) |

The river is the zero of the height survey. The tested route starts on the deck at 4 field units, passes Well Market at 81.5, then climbs past Nell at 174 to the threshing yard at 247. These are internal field units. Walk across the grain ridge toward the orchard to feel it dip, or stand above the quay and watch the lower shelf cool in the distance. The editor shows the sampled height beside the local time.

Edit [the grades](../../art-source/hollow/field/terraces.mjs) and [the occupied sills](../../art-source/hollow/field/hillside.mjs) before running the district brush. Packing now writes the same height samples to the survey and workshop. The walking controller, ground mesh, light pass and editorial height readout share that surface. The lighting pass uses height difference for aerial perspective. Leave a dry footpath in front of every detail. Test all six flights and the gap alongside the hanging net.

Each scheduled household has one [detail mesh](field/households.gd). Add its household ID, sill offset and recipe together. Check the doorway at home and on returning from work. Keep the satchel hidden until Bram arrives and remove it at reset. The register supplies the author notes. Only existing encounter conditions can give the player knowledge.

### Visiting without a save

For the local preview, run `godot --path games/hollow -- --bellhollow-preview` or set the Android custom feature `bellhollow_preview` in a staging copy. Use the separate package `com.loopbound.hollow.godot.hillside` for the locally signed preview. The regular campaign preset and signing workflow stay unchanged.

Tap **Visit Bellhollow** on the title screen. Drag the pad to walk or run. **Next district** cycles through eight stops and **Change light** advances six hours. **Title** returns to the normal menu. The walk uses a temporary character, supports exploration only and has no save slot. **New Game** and **Continue** use the ordinary campaign in that installation. Record the eight native excerpts with `godot --path games/hollow --resolution 640x360 --script "$PWD/art-source/hollow/field/preview-village.gd" -- "$PWD/out-hills" --hillside` using an empty output folder.

## The market road

Start with the [household register and local history](bellhollow-life.md). Story (10) owns the register, Design (30) the sightlines and Implementation (40, cross-lane) the editor, field art and collision. The aim is to recognise the pull-in from the gate, find the bell through the market, and see the guide change after repair. Carry one worn road between them. Keep both heroes, resident rounds, skill and quest conditions, route costs, time, saves and resets intact. Review (50) checks the approaches, previews, time changes and a return visit at walking scale.

[Walk the market road](../../art-previews/hollow/field/market-road/bellhollow.mp4) · [Field workshop](../../art-previews/hollow/field/market-road/editor.png)

| South Gate | Well Market | Bell Court |
| --- | --- | --- |
| ![Gate bay](../../art-previews/hollow/field/market-road/gate.png) | ![Traders](../../art-previews/hollow/field/market-road/market.png) | ![Stairs](../../art-previews/hollow/field/market-road/court.png) |
| ![Lit arch](../../art-previews/hollow/field/market-road/lanterns.png) | ![Shutters](../../art-previews/hollow/field/market-road/evening.png) | ![New guide](../../art-previews/hollow/field/market-road/mended.png) |

## Open the workshop

From the repository root, use Godot 4.8 with the [usual field extensions and import](README.md). The tool runs its own preview scene with no player save. In PowerShell run

```powershell
godot --path games/hollow --resolution 1424x884 --script "$PWD/scripts/hollow/bellhollow-editor.gd"
```

* Jump to a stop or click clear ground. Pan with right drag and zoom with the wheel. The gold frame matches the field camera. The plan uses the journal overview. The adjacent preview renders the current imported 640 × 360 game, including the actual cover, light, people and props. Turn on collision for the red blocked areas. Sills show the house envelopes and door approaches.
* Pick a household and show Routes to trace its day. The cyan markers use the live resident clock. Use the slider, Home, Work, Market, Inn and Now to inspect a stop. History and Economy are author notes. Repair switches simulate story outcomes only in the preview. The mill switch compares a visit to the damaged Old Mill with a repaired mill.
* In Move fixture mode select a trade, cart or rope guide and click its new foot position. Use Undo to reverse a move. Save plan writes [the street source](../../art-source/hollow/field/bellhollow-street.json). Each row has a recipe, foot X, foot Y, and household ID. Grain and fruit stay pinned to their Blender anchors. Keep each vendor just in front of their counter. For larger moves edit their market stop in [the daily rounds](field/residents/day.json) and reopen the tool.
* Draft outlines update on the plan. The preview, journal, navigation and player collision all change together **after rebuilding**. Run the district brush and pack steps below, refresh the [valley edge](joining-the-vale.md) and reopen the workshop. The APK checks replay the brush, verify stops, stalls, clocks and repairs, then walk the resident paths. Run the editor command with `--headless` before `--script` and `-- --check` at the end for the workshop checks alone.
* [Market art](field/market.gd) uses a daily opening and closing hour per stall. Booths shutter at 18, 19 and 20. This affects scenery only. A repair changes the cart pennant, the rope and pulley, or the flour and loaves. No timing, interaction or inventory rules are attached to the meshes.

## Optional planning tools

Run `node scripts/hollow/export-village.mjs ../Bellhollow-notes` with a new destination. Open the exported Bellhollow.tmj in Tiled to trace alternate plans over the native field. Open the folder in Obsidian or start with Bellhollow.md in a Markdown reader. Each household has its own note with trade and position properties. The snapshot includes spoilers and the last exported terrain. Changes to a sketch or a note stay in that copy. Transfer approved changes into the street source, register or daily rounds. The incremental game's Tiled coordinates belong to a separate map.

## Editing the live village

[Watch the field walk](../../art-previews/hollow/field/vale/bellhollow.mp4) · [Open the village plan](../../art-previews/hollow/field/bellhollow-overview.png)

* Edit [building sills and palisade runs](../../art-source/hollow/field/bellhollow.json) in field pixels. A gap between runs is an opening. The millstream protects the west side. South Gate leads to the common and stable, and the quay has a separate stair. The north road climbs to the farms.
* The [district brush](../../art-source/hollow/field/ward-plan.mjs) places fences, beds, hay and trees. The [joinery](../../art-source/hollow/field/joinery.mjs) gives the houses their own flower boxes, ivy and chimney mouths. Keep the mill axle normal to the stream in [Mill Brook](field/mill_brook.gd).
* Follow the [field rebuild instructions](README.md) and [refresh the valley edge](joining-the-vale.md) after changing the ground or skyline. Run the placement audit, district, architecture and world checks. Inspect at 640 × 360 with a character in frame.
* Edit [residents' rounds](field/residents/day.json) with [their street rules](village-design.md). Quest knowledge stays separate from the daily clock. Layout 3 regroups older village saves at the gate or pending interaction, with the clock and progress intact.
