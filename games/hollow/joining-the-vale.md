# Joining the original fields

[Bellhollow in motion](../../art-previews/hollow/field/vale/bellhollow.mp4) · [Earlier valley walks](../../art-previews/hollow/field/vale/walk.mp4) · [Full map without labels](../../art-previews/hollow/field/vale/fields.png) · [Roads and crossings](../../art-previews/hollow/field/vale/routes.png)

![Twelve exteriors in Alder Vale](../../art-previews/hollow/field/vale/settlements.png)

## On foot

The survey covers 24,576 × 16,128 game units. One 640 × 360 screen shows a stretch of lane. Hold the stick along the road to cross into a field. The former valley covered a ninth of this area. The valley has twelve bridges. The camera eases out as you approach [Bellhollow](bellhollow.md) on any of its three roads.

| Reach | What to look for |
| --- | --- |
| [West](field/west_reaches.json) | Follow hoofprints south from the orchard. The chipped shoe leads past the sentry fork while the high path leads to the picking yard and willow beds. |
| [North](field/north_reaches.json) | Look for a wagon’s brake shoe on the descent from the quarry, then follow the grain carts to the mill bridge. Bellhollow has west, south and east approaches. |
| [Southern woods and east bank](field/south_reaches.json) | Smoke above the kiln marks the turn off the charcoal track. Flood Oak and the post by the ferry tell you how high the river gets. |

![The rider’s trail](../../art-previews/hollow/field/vale/chase.png)
![The charcoal kiln](../../art-previews/hollow/field/vale/kiln.png)

## One crossing in the game

![Approaching Bellhollow from the west](../../art-previews/hollow/field/vale/approach.png)
![Across the boundary in Bellhollow](../../art-previews/hollow/field/vale/town.png)

## Scope and acceptance

Agent 40 owns the cross-lane runtime, saves, art pipeline, integration and testing on the existing Godot branch. Three map authors own western, northern and southern landscape data. Agent 50 reviews the assembled journey. The incremental game keeps its existing maps.

The first valley put destination icons in the shape of buildings on a small travel field. Keep its drainage and original crossings. Put the original twelve exterior fields in real ground footprints, with walking approaches at 12 game units per survey cell. Keep the tower chamber inside the tower. Between the detailed fields provide short branching routes, distinctive places and evidence of work. Keep the orchard chase and sentry challenge, story locks, both casts, clock, paid journal returns and arrival costs. Support already visited destinations and migrate a hero standing in the smaller valley.

Test the mouths in both directions with ordinary movement. Reject roads through water, disconnected stops, scenery in footpaths and premature entry to the hidden locations. Verify both the chart and the traveller’s camera and the old survey coordinate conversion. Compare the fields in Godot at their gameplay zoom. Verify the 96 objectives and an installed Android update.

## Field notes

[The Level Design Book on wayfinding](https://book.leveldesignbook.com/process/blockout/wayfinding) describes the roles of paths, junctions and landmarks. Give junctions a visible reason to exist and let short paths reconnect. Its [landscape chapter](https://book.leveldesignbook.com/process/blockout/massing/landscape) links elevation, exposure, moisture and plants. Woodland should thin with altitude and end in a broken edge.

Raymond Schlitter’s [plant life study](https://www.slynyrd.com/blog/2019/3/7/pixelblog-15-plant-life) favours recognisable leaf clusters at small scales. His [wind examples](https://www.slynyrd.com/blog/2021/7/16/pixelblog-33-wind-effects) stagger motion through foliage. Keep trunks and rock faces still. Show the same passing gust through separate ticks on the crowns, individual blades.

[Mobius Digital on wandering](https://www.mobiusdigitalgames.com/news/the-intentionality-of-wandering) describes how to draw attention at a fork. The pursuit uses the rider’s shoe on dry ground, with gaps across the timber decks. The junctions borrow details from [basket willow](https://www.woodlandtrust.org.uk/trees-woods-and-wildlife/british-trees/a-z-of-british-trees/osier-willow/), [wagon brakes](https://www.reading.ac.uk/adlib/Details/collect/1196) and [charcoal hearths in old woods](https://www.gov.uk/government/publications/identifying-and-protecting-archaeological-features-in-woodland/identifying-and-protecting-woodland-archaeology).

## Authoring another connection

1. Trace the stream past both edges of the local art before laying a lane. Match bed heights at the outlet. In [vale.json](field/vale.json) give each field a footprint in survey cells. Its width and height times 12 must equal the original playable extent. Put its gate on an outside road. Set a landing in local game units on the tested boot mask. Additional entrances reference the same field through `secondary`.
2. Each reach file adds roads, stops, props and district names. A district has a name, centre and radius in survey cells. Place a stop on a lane beside its prop. Keep the line of sight clear from the south. Rebuild with `node scripts/hollow/vale.mjs` and run it again with `--check`. The bake rejects stranded sites, overlapping fields, rising streams, misplaced props and unbridged roads.
3. One field runs at a time. Approaching a boundary shows a still view of the adjacent exterior. The game switches to the original scene with its own collisions, people and lighting when you walk into the lane. It keeps the hero’s stride. Story entrances can take control for a scene. Old regional saves convert from the earlier survey scale. If new ground has covered the old position, move to a safe approach without awarding a visit.
4. Run the following from the project root with an imported Godot project and an empty output directory. Use an absolute output path. After changing a large district, review the three boundary renders before copying the `*-edge.webp` files to `games/hollow/field/places`. Bellhollow uses its master painting and gate shader directly. Reimport the files before capturing the chart. The chart includes hidden fields and belongs only in author previews.

```sh
godot --path games/hollow --resolution 640x360 --audio-driver Dummy --script "$PWD/scripts/hollow/field-plates.gd" -- "$PWD/out"
godot --path games/hollow --import --headless
godot --path games/hollow --script "$PWD/scripts/hollow/field-chart.gd" -- "$PWD/out"
godot --path games/hollow --headless --script res://field/verify_journey.gd
godot --path games/hollow --headless --script res://field/verify_autosave.gd
```
