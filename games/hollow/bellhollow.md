# Bellhollow on Mill Brook

## Field contract

Render the original 3,456 × 3,600 terraced field at native scale. Use the [village painting](../../art-source/hollow/settlements/Bellhollow.png) as a composition study. Group houses on shared lanes, give them productive gardens, frame the market, and keep the wheat terraces outside the settlement's timber wall. Leave the dock open to the river.

Keep the same character scale on both sides of each gate, the 28 residents' walks, moving conversation targets and story conditions. Keep water, boats, mill and chimneys alive. Preserve time, quest state and prices across the change. Relocate saves from the enlarged map safely.

The district brush owns the painting, perspective buildings, journal art, feet and collision. Run placement checks, walk the streets and gates, and inspect rendered views from player height before accepting a change.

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
