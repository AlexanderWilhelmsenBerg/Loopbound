# Bellhollow on Mill Brook

## Field contract

Render the original 3,456 × 3,600 terraced field at native scale. Use the [village painting](../../art-source/hollow/settlements/Bellhollow.png) as a composition study. Group houses on shared lanes, give them productive gardens, frame the market, and keep the wheat terraces outside the settlement's timber wall. Leave the dock open to the river.

Keep the same character scale on both sides of each gate, the 28 residents' walks, moving conversation targets and story conditions. Keep water, boats, mill and chimneys alive. Preserve time, quest state and prices across the change. Relocate saves from the enlarged map safely.

The district brush owns the painting, perspective buildings, journal art, feet and collision. Run placement checks, walk the streets and gates, and inspect rendered views from player height before accepting a change.

## Editing the live village

[Watch the field walk](../../art-previews/hollow/field/vale/bellhollow.mp4) · [Open the village plan](../../art-previews/hollow/field/bellhollow-overview.png)

* Edit [building sills and palisade runs](../../art-source/hollow/field/bellhollow.json) in field pixels. A gap between runs is an opening. The millstream protects the west side. South Gate leads to the common and stable, and the quay has a separate stair. The north road climbs to the farms.
* The [district brush](../../art-source/hollow/field/ward-plan.mjs) places fences, beds, hay and trees. The [joinery](../../art-source/hollow/field/joinery.mjs) gives the houses their own flower boxes, ivy and chimney mouths. Keep the mill axle normal to the stream in [Mill Brook](field/mill_brook.gd).
* Follow the [field rebuild instructions](README.md) and [refresh the valley edge](joining-the-vale.md) after changing the ground or skyline. Run the placement audit, district, architecture and world checks. Inspect at 640 × 360 with a character in frame.
* Edit [residents' rounds](field/residents/day.json) with [their street rules](village-design.md). Quest knowledge stays separate from the daily clock. Layout 3 regroups older village saves at the gate or pending interaction, with the clock and progress intact.
