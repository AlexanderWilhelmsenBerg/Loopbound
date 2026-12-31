# Bellhollow from river to ridge

Agent 00 sets the scope. Story and visual design own the following residents and staging. Agent 40 owns the field implementation across art, travel and rendering. Agent 50 checks the playable routes and visual evidence independently. Changes belong to the Godot game. Leave the incremental game, save rules, story gates and rewards alone.

## A day on foot

Let the player learn a neighbour's route and meet them on the way. Story and gameplay (10, 20) keep the six neighbours' hours and the workers' occupations. Ada hosts supper, Rue takes her sewing to market, and Ivo returns for the night delivery. Show Toren and Bram only when the story allows. Follow moving characters with their prompts. Use outdoor thresholds for homes and the Copper Bell.

Implementation (40, cross-lane) uses the field clock for both feet and prompts. No extra timer, save data, travel fee or quest prerequisite. Design (30) keeps walking poses, shadows, depth, journal marks and local cues together. Independent review (50) checks complete paths against the streets and collision mask, timed encounters, a midnight crossing, Continue, a fresh loop and the Android build.

### Working and resting

[Watch a day in Bellhollow](../../art-previews/hollow/field/town-day/day.mp4) · [Morning market](../../art-previews/hollow/field/town-day/market.png) · [The stables](../../art-previews/hollow/field/town-day/stables.png) · [Mill Quay](../../art-previews/hollow/field/town-day/quay.png)

Give each resident four `duties` in [day.json](field/residents/day.json). At the workplace the morning task gives way to the afternoon task at noon. The market and inn have their own activities. At the stables Tavi works with a brush while the stable hand carries hay. Come back in the afternoon and they have swapped jobs. When the mill is repaired, Ada can serve bread.

[Livelihood](field/residents/livelihood.gd) picks an activity from the current stop, hour and known facts. Stagger the gestures and let a worker hold a tool between actions. Walking frees both hands. At home, the eleven background workers retire indoors. Neighbours with dialogue remain at their doorsteps. A continued game or a rewind derives all this from the existing clock, timetable and quest state.

[Turnarounds](../../art-source/hollow/field/trades.mjs) use the market, yard and household sheets in [residents](../../art-source/hollow/field/residents). The front, profile and rear poses share a boot pivot. Keep the original six household idle faces. The eleven trade rows use columns 0–5 for idle and 6–11 for work. Each of the 17 walking blocks contains eight headings with eight steps. Review the shoulder, hem and contact foot in every direction. Handheld props draw in the actor’s depth layer and leave the street mask unchanged.

The [Old Mill](../../art-previews/hollow/field/town-day/old-mill.png) has a single moving wheel. The trail material replaces the painted wheel with the millrace before the moving rim, buckets and stone support draw. Keep the field-space hub in [waterworks.gd](field/waterworks.gd) aligned with the recess in [trail.gdshader](field/trail.gdshader). The waterway test inspects the uncovered terrain and the catch before and after the repair. Bellhollow’s mill uses a separate mesh.

For a new tour run Godot with `--path games/hollow --resolution 640x360 --fixed-fps 30 --disable-vsync --script <absolute path to art-source/hollow/field/town-day.gd> -- <new absolute capture directory>`. Encode from the repository root with `node art-source/hollow/field/living-paths.mjs <capture directory> town`. The recording stages the repair and visits at specific hours. The actors follow their normal schedules.

### Supper outside the Copper Bell

[Watch the yard fill and see the raised town walls](../../art-previews/hollow/field/copper-bell/supper.mp4). Take the road west from the east gate and look for the striped awning and tankard. The street between the tables stays open for Ada. Eleven guests can sit at once around 19:25. Rue shares a table with Tavi and the student. Ivo and Serah take the ends of the garden table. The last seat change brings Nell in from the market.

Each entry in `village_bellhollow.supper_tables` in [areas.json](field/areas.json) gives the centre of a 60 × 24 trestle and its list of stool positions. Match a guest’s `inn` stop in [day.json](field/residents/day.json) to a stool. Set the inn duty to `meal` for a bowl of stew or `mug` for beer. Staff use standing stops. Only the table blocks travel. After moving furniture, rebake the districts and check the workshop camera, all approaches, timed meetings and seat turnover with `verify_districts.gd`. A meal here is a visual activity. Conversations and quest rewards follow the existing rules.

### Writing a route

Edit [the daily rounds](field/residents/day.json). Each of the 28 residents has a `home` doorstep, a `market` pitch and an `inn` gathering point in field pixels. The original heel in [areas.json](field/areas.json) is `work`. Give different people space to stand. Homes and the inn are exterior locations. The miller, teachers and healers also have daily rounds. Use `Journey.spot()` for their live positions.

Write departures in ascending 24-hour time. For instance, `[1105,"market"]` means leave at 11:05 and walk to market at `speed` field pixels per game minute. The final destination carries over into the next morning. Put a resident in place before a timed story opens. Ivo stays on the quay through midnight. Use `stops` in [local_life.json](field/local_life.json) when an encounter requires a particular place. Ordinary introductions follow the speaker. Use `journey.spot(id)` for a live prompt and `journey.sites[id]` for a fixed landmark.

The first visit builds a shared street graph. It samples the painted lanes every 24 pixels or less, connects clear neighbours within 32 pixels and checks the foot and four surrounding points against the player mask. Keep doorsteps within a clear 96-pixel approach. The Northfields landing needs a turn around the rail. Leave a missing connection as a build failure. Never draw a direct path through a wall. Each frame uses the saved daylight clock and distance along the path. The routes repeat across midnight, resets restore the original morning and Continue needs no new save fields.

Run the Godot district, authoring, world and autosave checks after editing. The district check traverses every segment, checks painted widths, arrival times, occupied stops and walking cels. Regenerate both street sheets with `node scripts/hollow/art.mjs town` from the project root after installing the locked packages in `scripts/hollow`. Keep the six named rows in the order of `RESIDENTS`, then the worker rows from baker through brewer. Review the art manifest and compare the market and quay captures before accepting a new reference.

## People before costumes

- **Nell, the grain grower**, counts out seed by touch and is proud of a straight furrow. She keeps seed back even in a poor year. Give her straw-blond plaits, a tawny mantle, green sleeves and a little seed bag.
- **Tavi, the ostler**, speaks quietly to people and sings to nervous horses. His sister left him her brush. A chestnut forelock, blue waistcoat, russet boots and a brush at the belt identify him.
- **Ada, innkeeper at the Copper Bell**, remembers every guest’s breakfast. She makes an extra place each night for a late arrival. Dark swept hair, cream apron, plum skirt and warm brass accents.
- **Ivo, the wharf hand**, jokes about the current but checks the moorings twice. A blue knitted cap and striped sash stand out against the weathered boards. He works on the bank while the ferryman is upstream.
- **Rue, a mender in the back alley**, resents the name outsiders give her street. She mends neighbours’ coats on credit and stitches a different bird inside each one. Black curls, a plum hood, coral scarf and patchwork hems.
- **Garran, the quartermaster**, has a list for everything except the stray dogs he feeds. He hates wasting lamp oil. Iron kettle helm, a short blue watch mantle, ledger and leather straps. Serah keeps her role as instructor.

Build them on the existing humanoid skeleton. Their personal details should read on a small screen. Encounters are local observations and never prerequisites for the pursuit.

## Walk

Take cues from [Brisk’s branching port streets](https://www.digitaltq.com/port-town-of-brisk-sea-of-stars-walkthrough-part-4) and [Rippletide’s working docks](https://gamefaqs.gamespot.com/switch/204212-octopath-traveler/faqs/76066/coastlands-towns). Bells and market awnings orient the centre. The public route connects the inn, barracks, dock and gates. A tight back alley through the poor quarter rejoins the main route. The south gate opens onto the horse common. The wheat terraces lie northwest of the watch. The upper lane loops back to the barracks.

## Depth and time

Each character has a separate drawing surface. In 3D areas, a second camera shares the live meshes and supplies the ground row of each visible surface. Its extra visibility bit selects the row output in the scenery and joinery shaders. Keep the two cameras in sync. An opening in a canopy must leave the same opening in the row image. Painted props use their existing foreground channel. A character farther up the road disappears wherever a closer surface covers them. The controlled hero alone keeps a soft silhouette. The [before and after frames](../../art-previews/hollow/field/sightlines/README.md) show how to check an overlapping roof, the trestle and a trunk.

For a new prop, set its origin at the foot of the object. When several seats share a mesh, mark their separate row offsets as in [supper.gd](field/supper.gd). Long wall sections interpolate the ground contact along the bay. Walking surfaces such as the pier deck keep a clear row. Run [the architecture test](field/verify_architecture.gd) with the Compatibility renderer after changing any of these conventions.

The nine runs in [bellhollow.json](../../art-source/hollow/field/bellhollow.json) define the palisade. The brush records each bay’s two footings and marks the thicker gate posts. The journal keeps the small painted palisade. In the street view [stockade.gd](field/stockade.gd) fits the rails to both terrain heights and keeps the trunks upright as the wall turns. Verify both gate openings and all bay ends in `verify_world.gd`.

To record the supper and wall tour, run [town-day.gd](../../art-source/hollow/field/town-day.gd) with an empty absolute output directory and `--supper` after Godot’s `--`. Pass the same directory and `supper` to the [video encoder](../../art-source/hollow/field/living-paths.mjs).

Lift field scenery without losing foot registration, including upright fences and stockade sections. Let trees and props stand in front of the party. Give wheat patches physical depth and wind. Forest detail includes moss, mushrooms and passing birds. The unseen sky clock is local to the JRPG session. It drives shadows, reflections, night colour and lamplight, with no deadline or quest consequences. Hold it during the journal and freeze. Check multiple times of day, solid objects, every new stop, both main gates, stockade access, earlier quest routes, and the existing camera, touch and lighting tests.

## From the high fields to the river

The visual design pass (30) and cross-lane implementation (40) keep the old town's routes, exterior doors, quest facts and time rules. From the new northwest granary a player can descend through two wheat terraces, cross the Watch Yard to the existing market, then follow the mill road down the long quay stair to Ivo. A second path loops through the upland cottages. South Gate leads to the horse common. Nell and the harvest carts move with the crop. The raised banks and walls must stop feet while the treads and the landing carry them.

Use one authored height field for the ground mesh and movement. Keep the art studies separate from the shipping map. Judge each resident at field scale by their silhouette, gesture and value separation. Independent acceptance (50) should check the route network, stair collision and elevations, residents, mobile framing and existing quest flow.

## District design pass

Review three top views for each ward before dressing the playable lanes. Use the selected ideas in a first composite that keeps the existing residents, story order, quest costs and journal facts. A reference image guides the footprints and height changes. The field still uses its own collision map, models and pixel art.

The visual designer (30) owns silhouettes and dressing. The implementation owner (40, cross-lane) keeps the elevation samples, stairs, prop footprints, journal and renderer in agreement. Independent review (50) checks both directions on each flight, clear approaches, road clearance, crop setbacks, usable doors, conversations and the existing journey. Keep the web and Bookwave versions unchanged.
