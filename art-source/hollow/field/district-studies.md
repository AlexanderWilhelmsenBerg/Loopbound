# From district study to playable street

[Compare all 18 top views with the playable districts](../../../art-previews/hollow/field/studies/README.md). The current combination is a first pass. The images are design references. Godot loads the authored models, painted surfaces, sprites and placement data. The reference PNGs stay outside the game.

## What carries through

| Ward | Starting points | Field anchor (x, y) | Height change in the builder |
| --- | --- | --- | --- |
| Rag Row | A drying lines, B shared yard, C stepped cut | 2601, 2359 | 28 down from East Gate into the drainage hollow |
| Bell Court | A tower axis and C landing | 1137, 1982 | 36 above the market |
| Mill Quay | A finger piers and B cargo groups | 569, 2998 | 60 down to the deck at elevation 4 |
| Northfields | A lane and C ribbon fields | 737, 823 | 39 and 32 between the three farming levels |
| Well Market | A well and B striped bays | 1154, 2249 | A rolling middle slope south of the bell |
| High Lane | A green and B garden stairs | 2049, 615 | 33 above the lower cottages |

These are the local rises in [the terrain brush](terraces.mjs). The underlying hills also affect the final height. The journal scales down a separate painting of the same plan. The [overview](../../../art-previews/hollow/field/bellhollow-overview.png) shows the connections between all six wards.

## How to move a prop

1. Start at the foot of the drawing or the front sill of a building. Use the [road and destination coordinates](../../../games/hollow/field/areas.json) and the [48 house positions](bellhollow.json). Keep the route to the door, stairs and next turn visible. [The Level Design Book on metrics](https://book.leveldesignbook.com/process/blockout/metrics) and [Epic’s blockout guide](https://dev.epicgames.com/documentation/en-us/unreal-engine/designer-01-project-setup-and-level-blockout-in-unreal-engine) informed this order of work.
2. Give each group a purpose. A stack of cargo belongs beside its berth. A bench needs a view, room for feet and an approach off the street. Leave ordinary stretches of road empty so the next landmark reads. See [The Level Design Book on environment art](https://book.leveldesignbook.com/process/env-art).
3. In [ward-plan.mjs](ward-plan.mjs), allow 10 field pixels between the painted travel lane and the full rotated bench envelope. Keep wheat patch centres at least 54 pixels from parallel fences, with a 42-pixel side allowance. Reserve a 32-pixel approach at each front sill for the tested prop classes. These distances are specific to this game.
4. Each stair is defined once by its lateral limits, centre, top and bottom tread, clear half-width and drop. The painter uses those values for the wall opening, steps and blocking mask. The [prop kit](../../../games/hollow/field/prop_kit.gd) builds beams along the slope. The [renderer](../../../games/hollow/field/scenery.gd) anchors every post base to the projected ground plane so camera movement cannot pull a rail off the steps.
5. Follow the [bake and verification steps](../../../games/hollow/README.md). Run `node art-source/hollow/field/check-layout.mjs` on the exported placements. Walk the flights both ways with `verify_districts.gd`. Check actual camera projection and wheat motion with `verify_world.gd`. Review a full-size capture from either side of a landing. The numeric checks cannot judge every roof, prop silhouette or sightline.

## Field characters

The [official studio gallery](https://sabotagestudio.com/presskits/sea-of-stars/) informed the study of readable silhouettes, face highlights and separated colour groups at game scale. Kestrel and Wren keep their own costume designs and motion. Kestrel's brass pin and copper fringe move with the shoulder and head. Wren wears a blossom and a trailing braid. Her two ribbon tails follow the stride with a phase lag. Both [eight-way sheets](../../../art-previews/hollow/field/companions.png) use the same 64-pixel cells and 132 poses per heading. The [cast](../../../art-previews/hollow/field/cast.png) uses separate costume, face and accessory layers. Neighbours hold the closed-eye drawing for 0.10 seconds.

## Generation record

Built-in image generation, new opaque images, one request per study. Combine the common direction below with the corresponding paragraph. The studies are arranged A to C from left to right in each comparison.

A playable TOP VIEW district map for Bellhollow, an original medieval 32-bit pixel-art role playing game. One square map filling the whole image, no borders, no text, no title, no grid, no HUD, no people. Orthographic top-down JRPG map, north UP, mostly seeing rooftops looking steeply down at 72 degrees with just short south-facing facades visible. No sky or horizon, no perspective or isometric angle. Zoom out and show the ENTIRE district like a detailed map in a strategy guide, paths connecting beyond the frame, edges framed by leafy vegetation. Design every footprint intentionally. Complete chunky pixel tiles and vivid hand-placed highlights, clear colored pixel outlines, tiny flowers and seams, clusters of indigo shade and golden sunlight from the upper left. Warm plaster, mossy block stone, split timber, red tile and midnight-blue slate roofs. Deep emerald trees. Readable height differences, distinct levels with visible cliff walls. Staircases have equal parallel steps, both handrails slope with the flight. Use carts, sheds, lanterns and small storytelling props only at sheltered edges in functional groups. Empty space in front of each door. All roads and stairs completely free of objects. Benches in recessed pockets facing a view, never in the street. A coherent, beautifully composed, densely detailed yet legible in-game location in late summer.

### Rag Row and Swallow Lane

**[A](../../../art-previews/hollow/field/studies/slums-a.png)** Rag Row, the poor quarter. A sunken medieval workers' neighborhood of 10 tiny crooked cottages with patchwork roofs. A narrow east-west zigzag alley in a depression, two short stone stairs, one north passage between houses. Two small inner yards, draped washing lines exclusively in yards, a cobbler bench, tiny well, humble kitchen gardens, boards across gutter. Dense, humane and lived in.

**[B](../../../art-previews/hollow/field/studies/slums-b.png)** Rag Row, the medieval poor quarter folded around a long communal laundry yard below an upper masonry wall. Tenets of closely spaced small multicolour shacks, tiny patched tiled roofs, uneven lean-tos. A narrow track loops around the yard, exits east and west. Stairs to wooden upper walkway on north, water channel south, barrel cluster and repaired skiffs, laundry between posts inside yard.

**[C](../../../art-previews/hollow/field/studies/slums-c.png)** Swallow Lane, medieval slums climbing a hillside in a compact switchback. Narrow little patched-tile tenements crowding a north-south stair street with a tiny branching footbridge over a gutter to the west and a side escape alley to east. Shallow uphill doorsteps and private landings. Faded wash in tiny walled courts, boxes, rainwater barrels and stacked firewood flush against buildings. No stalls.

### Bell Court

**[A](../../../art-previews/hollow/field/studies/centre-a.png)** The civic heart of the village, high bell tower on a grass terrace north of an oval cobbled green. Broad worn central staircase. West and east lanes wrap a low walled linden tree garden with seats inside the wall and reconnect at south arch. 7 landmark buildings around it including watch lodge north and archive east. No stalls.

**[B](../../../art-previews/hollow/field/studies/centre-b.png)** The civic heart of the village, raised bell tower and clock court on a central rocky island, two parallel streets east and west, small fountain in a quiet planted alcove. Tall gatehouse at the bottom and a high watch court to the north. A split stair, recessed sitting terrace, five grand half timber landmarks, pennants above the road. No stalls.

**[C](../../../art-previews/hollow/field/studies/centre-c.png)** The civic centre around an offset rectangular upper square, tall bell loft in northwest and slate archive hall in northeast overlooking lower parade road. Sunken green at right, heraldic flags at corners. Side streets feeding a broad south gate, open stone plaza without vendors, clipped limes, asymmetric stairs to upper square under a tree canopy.

### Mill Quay

**[A](../../../art-previews/hollow/field/studies/docks-a.png)** Southwestern RIVER DOCKS. Deep jade river occupying the whole left half, two short parallel timber finger piers branching west from a long low boardwalk. Wide stone stair going straight north from the centre of the landing, flanked by tall mossy rock shelves, rises to a riverside inn on the high east bank. Fishing skiffs between piers, small stacks of cargo against shore edge only. Separate southbound towpath.

**[B](../../../art-previews/hollow/field/studies/docks-b.png)** Southwestern RIVER DOCKS around a small horseshoe-shaped inset harbor. Deep teal river to left. A long dogleg stone stair with a quarter-turn landing descends around a warehouse from high northeast to lowest timber wharf along a rocky bank. Single L-shaped wooden breakwater, three moored skiffs, net yard in upper right. Crates grouped beside storehouse door, clear plank lanes.

**[C](../../../art-previews/hollow/field/studies/docks-c.png)** Southwestern RIVER DOCKS with a raised watermill, millrace and bridge on the north edge, shallow stone ramp to an irregular broad low market pier on southwest extending into a turquoise river. T-shaped timber landing lined with rope posts. A steep separate rock-cut flight of stairs to east, boat repair shed on a spur, one sailboat against the south edge of the pier. Small fishing shack court with coiled nets.

### Northfields

**[A](../../../art-previews/hollow/field/studies/farmland-a.png)** The high NORTHWEST FARMS. Two main farmsteads. Three asymmetric long golden fields on stepped shelves. A big weathered slate granary to the northwest, cottage northeast. Narrow stream along left margin. Winding S shaped dirt road from south to barn between crops with stone stairs in two places, a secondary track climbing from east. Broad brown headlands separating every split rail fence from the wheat by at least one tile. Cart and sheaves grouped at barn.

**[B](../../../art-previews/hollow/field/studies/farmland-b.png)** The high NORTHWEST FARMS as a farmyard arranged around a windmill on the highest northeastern hill. Golden wheat in irregular fan-shaped contours, wider central dirt yard with threshing circle, orchard to west. Cart road enters southwest, forks around two fenced terraces, exits east. One entire strip of open ground between crop and fence. A stone stair cut between retaining walls connects upper homes and the threshing floor.

**[C](../../../art-previews/hollow/field/studies/farmland-c.png)** The NORTHWEST FARMS as ribbon fields stepping across the hillside. Lanes run left to right on three levels and are connected by staggered stone stair cuts at alternating ends. A fenced garden and a row of two small houses line the west, big red harvest barn right. A hay wagon parked off the track, a grain drying shelter, a tiny stone water channel cutting down through the fields. Full tile of open earth between every fence and the crop.

### Well Market

**[A](../../../art-previews/hollow/field/studies/market-a.png)** The village market. A large, legible crossroads framed by 8 alternating striped awnings gathered along the perimeter in recessed bays. Stone well in the corner of a small central island with flowers, wide tradesman's route left to right passing south of well, footpath north to bell tower. Unloading yard behind east stalls and tavern to the south.

**[B](../../../art-previews/hollow/field/studies/market-b.png)** A medieval market on two offset levels. Long covered timber arcade with a red tile roof on north level and several colorful canvas merchant pitches along one edge of lower long east-west cobbled street. Stone stair and a side slope, pots in sellers' bays. A shaded triangular public space by a fountain. Crates, handcarts and vendors' goods behind stalls, clear sidewalks.

**[C](../../../art-previews/hollow/field/studies/market-c.png)** The medieval market around a triangular stone commons with an oak on a raised plinth in the west. Asymmetric groups of emerald, cream, crimson and saffron traders' awnings under eaves at two sides. Two winding bypass roads, broad north steps, unloading yard behind the stalls and post inns facing the open plaza, little vegetable baskets tucked against stall counters.

### High Lane

**[A](../../../art-previews/hollow/field/studies/housing-a.png)** High Lane residential quarter of 9 cottages grouped around two shared green courts. A continuous narrow lane winds in from the south, divides around a mature tree and rejoins to the east. Low garden walls, berry bushes, shallow doorsteps, fenced kitchen beds, benches recessed within private hedges, cobblestones, two stone terraces.

**[B](../../../art-previews/hollow/field/studies/housing-b.png)** Uphill residential quarter. 8 charming timbered homes on staggered stacked narrow terraces with vegetable allotments behind them. A diagonal winding main lane up from southwest. A narrower staircase shortcut at right, small footpath branches to front door landings. Roofscape of slate, ochre and red mixed together. A sheltered tea bench under two trees in a garden.

**[C](../../../art-previews/hollow/field/studies/housing-c.png)** Quiet east residential neighborhood, two cul de sacs and a circular lane around a communal apple orchard. Six houses with varying orientations, garden plots, well shed, lamp hooks by front gates. Tiny raised herb garden to the east, back lanes with wood stacks and a little stone stair shortcut into the orchard court. Individual paved door aprons. Forest around edge.
