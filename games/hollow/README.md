# The Hollow

[Explore five forests and the Dry Run](../../art-previews/hollow/field/greenroads/README.md) · [The missing peck and the timber roads](greenroads.md)

[See Aether Gate in game](../../art-previews/hollow/field/aether-gate/README.md) · [Act II and the city’s history](aether-gate.md) · [Teacher reactions](teachers.md)

[Compare character visibility behind scenery](../../art-previews/hollow/field/sightlines/README.md) · [Suno prompts for all 14 areas and six scenes](music-prompts.md)

## Walk the Alder

Follow the chipped hoofprints out of Orchard Road. At the west side of the Hollow follow them south, past the sentry road and over Gorge Bridge. Once you pass the sentry and read the patrol tracks on Forest Path, head north over Market Bridge for Bellhollow. The upper mill lies west along the north bank. Walk through an approach or use the entrance prompt. A first quest arrival charges its travel cost at the destination. Walking uses live field time. The journal still offers paid returns to places you have visited in this life.

[Walk between the original fields](joining-the-vale.md)

[See the valley survey, mill and playable region](alder-vale.md)

Read the [worldbuilding rules](worldbuilding.md) before adding a place, encounter or quest.

### The promise at Orchard Row

After choosing either friend on **New Game**, tap anywhere or press **E**, **Enter**, **Space** or controller **A** to turn the three pages. **Skip**, **Esc** or controller **B** goes straight to the orchard. The clock waits until the introduction closes. **Continue** resumes your page if interrupted. The story never restarts on death.

[See the garden question](../../art-previews/hollow/field/orchard-promise.png) · [Read the writer’s atlas and game review, with spoilers](atlas.md) · [Prepare voice lines for VoxCPM2](voices.md)

After finding the signed order, check the records again for a two-minute reading. This optional clue costs no health. Showing Vane the stone in the amulet journal is a separate, dangerous decision.

### The amulet and the first return

[Watch both heroes return](../../art-previews/hollow/field/amulet-return.mp4) in staged Godot scenes. [Read the skill audit and proposed combat rules](field-systems.md).

After the clasp clicks, open the fifth journal tab. Stand near Maren, Sema or the witch and open **Amulet** to ask for help. After the witch's lesson, look for green rings. Read a current with **Amulet → Magic Sense**. Each new source takes three game minutes. Reading the spring leaves the flasks empty.

**Unfasten it** and **Show Vane** each require confirmation and end this life. The second choice appears near Vane after finding the signed order and before the rescue. Giving him proof remains a separate field interaction. Close the journal to cancel a warning. During the death animation choose **Skip & wake** or press E or pad A. Once the summary appears, tap anywhere to wake. Only the first return begins with a question. Later memories still depend on what the hero witnessed.

Edit [the stone's conversations and readings](field/story/amulet.json) using existing site IDs. A contact can require one current fact and be closed by another. Use a positive price and either a reply or the ending and last line. Never offer a lethal action in the ordinary quest slot. The amulet page is derived from existing facts, memories and completed returns. Old saves need no new fields. Run the practice, actions, authoring and autosave suites for changes here.

Edit the [binding poses and Bellhollow neighbours](../../art-source/hollow/field/focus/) in Aseprite. Each layer has one character. Keep the feet at (32, 56) in each 64-pixel row. From the repository root, run `aseprite -b --script art-source/hollow/field/focus/export.lua`. The field uses the same pose for shadow and figure. The worn stone stays beneath the scarf.

### A living Bellhollow

[Watch a day on the streets](../../art-previews/hollow/field/bellhollow-walks.mp4). Four six-second excerpts show Nell descending the Northfields steps, Rue arriving at Well Market, Ivo leaving Mill Quay and the supper crowd outside the Copper Bell. The clock jumps between excerpts. Each walk plays at game speed.

Follow Nell down from the wheat terraces just after ten. At midday, look for Rue beside the grain stall. After dark, head east to Ada for supper. You can speak to neighbours on the way. Their diamonds and journal pins travel with them. A shared meal needs a table, so catch Ada back at the inn. After eleven, try the quay again.

[Compare both routes and the two friends in the field](../../art-previews/hollow/field/living-road.png). These are staged checkpoints rendered by Godot with touch prompts.

Ask Bess about the cart. Learn Maren’s dressing, check below the split yew and bind Bram’s wound. The cost at the cart is 20 minutes. Recover Bess’s charcoal, take it to Poll and fit Orren’s rope guide before the trip to see what two strokes of the bell can do. Ask Orren about his work on a later loop. The road and bell reset even when the hero remembers the signal.

Watch for a short line under the status panel when you approach someone at work. Try the stables in the morning, the changing watch in the afternoon or Mill Quay after dark. Speak again after an introduction or when circumstances change. A new conversation records a note. Busy quest sites finish their regular business first. Visit Nell or Ada before and after fixing the mill. Look under the bowl after inspecting the cookfire in camp. After rescuing your friend, return together to Ada at the Copper Bell.

### Authoring local stories

In [local_life.json](field/local_life.json), each moment uses an existing site, a unique key, a verb, a positive minute cost and a journal note. The first eligible unread entry at a free site wins. An optional cue is visible nearby without conferring knowledge. Use hours as local start and exclusive end, wrapping at midnight. A moment can be witnessed once per loop. Need and unless check current facts. Remember requires a witnessed memory carried across a reset. Tracking and fungi are minimum skill levels.

Outcomes select the first matching variant of a quest step. Keep the original objective and prerequisites. A signal records the actual branch on completion. Only listed memories carry over at the amulet. Never infer a previous trip from a later repair. Build 29 saves without these new observations remain valid. Quest and note pages read the recorded outcome.

For a conversation, set scene and add both hero labels to [Road](field/dialogue/Road.dtl). Keep the journal summary intelligible if the player walks away. Run `node art-source/hollow/field/check-quests.mjs` and the Godot authoring, journey and autosave suites. Test the missed route before making a conversation a prerequisite.

### Setup

![Kestrel and Wren with the Bellhollow neighbours](../../art-previews/hollow/field/ensemble/green.png)

From a fresh checkout, run `node scripts/hollow/plugins.mjs` in the repository root before opening `games/hollow/project.godot` in Godot 4.8. Press F5 to play. The installer uses curl and tar, checks each pinned source archive against its SHA-256 digest and leaves existing installations alone. The APK includes the runtime data and works offline. For command-line play, run the following after installation.

```sh
godot --headless --path games/hollow --import
godot --path games/hollow
```

Choose **New Game**, then pick **Kestrel** or **Wren** by tapping a portrait, or use left and right and confirm with **E** or controller **A**. The other friend joins you in Orchard Row and becomes the captive. Walk with **WASD** or the **arrows**, hold **Shift** to run and press **E** to examine. **J** opens the field journal. **Esc** closes it or dismisses a message. **F** holds the scenery animation while daylight continues. On a touchscreen, drag on the left, push farther to run, tap **A** to examine and tap the book for the journal. Append `-- --touch` to show the touch layout on desktop.

## Android playtest

Download **Loopbound-Hollow-Godot.apk** from the summary of a successful **The Hollow • Godot APK** run on [GitHub Actions](https://github.com/AlexanderWilhelmsenBerg/Loopbound/actions). Sign in to GitHub first. The workflow runs on pushes to the field branch and main when the project, its field artwork, journal source or build scripts change. Artifacts expire after 30 days.

The standalone Android game opens in landscape with **New Game** and **Continue**. Drag on the left to move, tap **A** to interact and use the book at the top right to open Skills. When you reopen the game, Continue shows the saved hero, loop and location.

This build targets ARM64 phones and x86-64 emulators. Its application ID is `com.loopbound.hollow.godot`, separate from the earlier Android prototype and BookWave. Numbered builds now share a persistent playtest certificate. Install a newer build over the previous one to keep your local save. Earlier temporary-key builds have a different certificate. Uninstalling deletes the save. Keep the old install if you still need its progress.

The [export preset](export_presets.cfg) produces an unsigned package. The [workflow](../../.github/workflows/hollow-godot-apk.yml) uses the official Godot 4.8 templates, aligns the APK, signs it and checks the signature, both native libraries and the field data. The [playtest build guide](../../scripts/hollow/README.md) covers art exports, visual comparisons, emulator checks, signing and Firebase delivery.

## Continue a journey

The title defaults to **Continue** when a local autosave exists. **New Game** asks before replacing it. Choose **Keep save** or back out of the hero selection to leave your old journey intact. Choosing a hero after confirmation starts a new journey.

The game saves on important actions, every six seconds while exploring, every second in combat, and when you leave or close the app. Suspended time costs no game minutes. Continue restores the hero, the companion’s path, both bridge levels, the journal, current quest, items, learned skills, the clock, the oak checkpoint and any ongoing action, story picture, battle or death. An abrupt process kill may lose time since the last write. There is no cloud sync. Uninstalling the Android app deletes this save.

The first local format stores data in `user://hollow-0.sav` and `user://hollow-1.sav`. These are alternating copies of one journey. A size limit, checksum and version check precede restoring the selected generation. The reader accepts version 1 without companion trail or heading, and refuses to overwrite an incompatible save automatically. New serialized fields need old-record defaults or a versioned migration. Previews use independent state. The autosave test uses disposable paths.

[Walk along Mill Quay and the forest paths](../../art-previews/hollow/field/quay/Quay.mp4) or [compare the old and new dock and ford](../../art-previews/hollow/field/quay/Quay.png). At Mill Quay, walk out past Ivo and look under the front edge of each jetty. On Orchard Road, look for caps at the foot of trees beside Briar Lane and the ford. The colonies at camp and beside the birch remain the two field practice sites.

[Watch the waterways](../../art-previews/hollow/field/waterways/Waterways.mp4). Cold Spring is full on first sight, on the overview and after returning to the game. Dipping a flask sends a ripple across the pond immediately. The film visits the ford, Old Mill, Witch’s Clearing, the two hidden pools, Ridge Beacon, Birch Bell Relay and Bellhollow. The sky moves faster for the tour. Water runs at game speed.

[Watch the sun and moon cross Cold Spring](../../art-previews/hollow/field/sky/Sky.mp4). The clip compresses a full day to 18 seconds. For a normal-speed view, stand on the west or south bank. Look for a gold disc moving west, then silver light rising from the east. At twilight the reflections fade with the shadows.

Earlier studies show the water before this reflection pass. [Watch the empty pond fill](../../art-previews/hollow/field/basin/Basin.mp4), [compare the two cascades](../../art-previews/hollow/field/basin/Spray-comparison.mp4), [inspect the spray at 48 fps](../../art-previews/hollow/field/basin/Cascade.mp4) or [compare the shoreline before and after tuning](../../art-previews/hollow/field/basin/Shore.mp4). Only the [offline study](../../art-source/hollow/field/preview-fill.gd) loads the depth atlas and advances the filling sequence. To reproduce it, run `godot --path games/hollow --resolution 640x360 --fixed-fps 30 --script ../../art-source/hollow/field/preview-fill.gd -- /absolute/existing/output/folder`. Add `stills` after the folder for key frames.

[Watch the earlier waterfall at 48 fps](../../art-previews/hollow/field/falls/Cascade.mp4), [see the full game view](../../art-previews/hollow/field/falls/Cold-Spring.mp4) or [compare it with the previous drops](../../art-previews/hollow/field/falls/Falls-comparison.mp4). The close-up crosses the loop boundary at 2 and 6 seconds.

[Watch Cold Spring before and after the particle pass](../../art-previews/hollow/field/spray/Cold-Spring.mp4). Both views use the same Godot camera and field time. The first two shots frame the waterfall for inspection. At 11.5 seconds the game camera shows the flask interaction, followed by a wide shot in moonlight.

[Watch the currents, footfalls and mist](../../art-previews/hollow/field/riverlight/Riverlight.mp4) or [compare daylight and moonlight](../../art-previews/hollow/field/riverlight/README.md). Fill both flasks at Cold Spring and run across Creek Ford to see the surface react.

## Into the Hollow

[Watch the orchard raid, binding and first defeat](../../art-previews/hollow/field/Amulet.mp4). This Godot capture skips the walks between story locations and shows both playable leads.

Tap or confirm to advance the raid, the mounted rider losing the chain, and the arrival at the Hollow. At the roots of the great oak, **Search the moss**, then **Put on the amulet**. The green flash sets the start of the 48 hours and records where you are standing. The sun moves during the opening, but the catastrophe countdown begins only when the clasp closes.

After death or expiry, wake at the same spot wearing the amulet. Your next objective is to hide. The rescue is still in progress. Practice, recognition and the story through the binding carry over. You return with full health. You need to recover the pack and overcome the sentry again.

The [interlude atlas](field/story/memory.png) was generated with built-in ImageGen using the [story art prompt](../../art-source/hollow/field/story-prompt.txt). The top row shows the two possible captives. The bottom row shows the drop and arrival. To rebuild the combat sheet from the shared player layers, run `godot --headless --path games/hollow --script ../../art-source/hollow/field/blades.gd` from the repository root.

## Skills and the running clock

[Watch the sentry react to both heroes](../../art-previews/hollow/field/riverwatch/sentry-dialogue.mp4) · [Watch Kestrel’s first fight and Wren’s fourth attempt](../../art-previews/hollow/field/riverwatch/sentry.mp4) · [Compare Alder Vale before and after](../../art-previews/hollow/field/riverwatch/alder-vale.mp4) · [Inspect the Hollow bridges](../../art-previews/hollow/field/riverwatch/bridges.png)

The dialogue reel alternates Kestrel and Wren in staged Godot fights at 0, 20, 40 and 60 familiarity. The guard reacts to the stance and the blows he sees in the current fight. His text appears under the fighters while the clock runs. The earlier full fights show two separate journeys, with Wren starting at six Swordplay points and 60 familiarity. The [earlier combat reel](../../art-previews/hollow/field/swordplay.mp4) shows the previous outfits.

Press **K** or open **J → Skills**. Entries appear as your character finds a weapon, reads signs or studies mushrooms. The selected page explains the current effect and what to try next. Practice and recognition survive death and closing the game. Items, objectives and locations from after the binding reset on waking. Choose New Game on the title screen to start over.

| Skill | First practice | What changes |
| --- | --- | --- |
| Swordplay | Search the pack. Practise at the swinging sack or fight the boar south of camp. | Up to two contacts with the sentry each loop teach one point of general technique and ten points of familiarity apiece. Knowing his spear helps you time cuts against him. A drill or a watch shift teaches eight or nine transferable points. Serah unlocks progress past 66. |
| Tracking | Search the Old Stile for the first rank. Find the ash print at camp and wet print at Cold Spring for the second sign. Read the boots by the bridge. | Boot marks and broken twigs lead to the thorn passage and the reeds. Follow the split hoof in Willow Mere to read the chalk trail. Knowing a trail survives a reset. Supplies and quest finds must be collected again. |
| Sneaking | Slip past the sentry, read the patrol tracks or approach a hide in Hazel Glade. | Quiet footfalls carry less as you improve. Study with Serah to pass 33. |
| Mycology | Look west of the pack, beside the fallen birch or among the shaded roots on Forest Path. Inspect, make an ink test or risk a taste. Sema’s lessons also count. | Grey silhouettes gain spots, colour and gills. One new observation counts each loop. Come back for a different test after waking. At 75, Sema’s specimens take one minute to gather. At 100, a taste restores two HP once per patch per loop. Earlier tastes cost two HP and can be fatal. |
| Magic Sense | Show the amulet to the witch. Follow the slow pulse or read a new current. | Each rank increases the range of detection. Each location still has its own discovery. |
| Mana Control | Learn Magic Sense from the witch. Trace the wheel’s full circuit at the Old Mill. | MP starts at zero and stays hidden until the lesson. Magic Sense reveals one borrowed point. After learning the circuit, use Train to release the blue drop inside the gold arc. The wheel and the drill share one rank per loop. The four control ranks give capacities of 4, 6, 8 and 10 MP. Earlier study counts when the witch teaches you. |
| Parry | Beat the sentry, a boar or a fox. Train against a spear. | Against a foe you have beaten, a successful automatic parry prevents the hit and triggers a riposte. The chance rises to 12.5% at 25, then to 49% at 100. Show Serah your form to pass 25 and learn Power Slash to pass 66. |
| Hunting | Find the sentry’s weak bow or reach Hazel Glade. | Hunt from cover to reduce the sway of the red dot. Tell Toren about a sighting to pass 50. A score of 100 still leaves some movement. |

**Across loops.** All eight skills use a 100-point scale. The Swordplay page also shows how well you know the west sentry and your current seconds per cut against him. Combat, field work, teachers, manual lessons and Auto share the allowance for that skill. Replaying a capped exercise still costs time and counts towards learning Auto. Auto itself stops at the limit. An efficient route with the required teachers needs at least four loops for Mycology, Magic Sense, Mana Control and Hunting, and six for Swordplay, Tracking, Sneaking and Parry.

**Forest Path.** Speak to Bess, then head west from the fork below Bellhollow. Follow paired wheel ruts to the broken cart. Black crumbs lead to the alder shelf. A red scrap and a dragging heel lead east across the grass to Bram. A trail dressing from Maren’s quest lets you bind his wound before Toren moves him. You can also stumble on him after hearing Bess’s story. Look for mushrooms on the short western spur and under the tree east of the split yew.

**Practise on a phone.** After binding the amulet, open **Journal → Skills**, tap a discovered skill and choose **Train**. Hit two of three targets in two separate lessons to unlock **Auto** for that drill. Each tap of Auto buys one completed lesson at the regular price. Timed drills offer **Slow down**. The clock continues while you play. Continue restores a paid round and the same clue at a fork.

**Focus.** Ask Toren at the Bellhollow market for his first Tracking lesson. Tap the eye or press **Q** or the controller’s right shoulder. You get three seconds of highlighted tracks and sight cones, followed by twelve seconds of rest. Return after finding an animal for five seconds of focus and nine seconds of rest. Every 18 trail marks shorten that rest by a second. The Tracking page shows both times. Learn Magic Sense from the witch to see a diamond over a nearby magical current. Study it through the amulet as usual.

**Sneak past the sentry.** Wait for him to turn toward the falls, then hold up through the left side of the gate. The opening works before you meet Toren. A noisy step or walking into his line of sight starts a sword fight. A clean crossing teaches Sneaking once per loop. Evocation still provides a separate distraction.

**Slip through the Bandit Camp.** Read the patrol tracks, then open **Journal → Skills → Sneaking → Train**. Tap moss or flat stone as the footprints pass between the two lines. Two quiet landings pass the ten-minute lesson. Serah at Bellhollow’s watch yard raises the practice limit from four to twelve.

The hero crouches on entry. Toggle **Sneak** with a tap, **C** or controller **X**. Keep the ring around your feet clear of the watch while moving. Stop in cover when the scout passes. Focus reveals the watch cones and a dashed warning before a turn. The watch can always see you. At the east wagon, wait until the guards look away from each other, then cross the gap. Getting caught commits you to a duel. Even if you beat the first guard, reinforcements end the loop.

**Find Hazel Glade.** Speak to Toren by the market board in Bellhollow. Compare the prints at the abandoned pack and Cold Spring for Tracking 2, then pass **The broken trail** once. These steps work in any order. Head southwest from the pack and examine the bent hazel. Choose boar, hare or fox. Tap **Track** for a clue or pick one of three paths. Faint tracks can mislead you. A wrong path sends you back to the entrance, where you can try again. The eight forks lead to a clearing. Tap the grass to move or **Look closer** to read the animal’s sign, then step back to the left before the animal looks up. Return to Toren for the advanced lesson.

**Hunt in Hazel Glade.** Choose **Swordplay** to commit to an automatic duel. The boar charges and the fox can bite. Alternatively, defeat the sentry at the west gate first. Take the forest road back to the Hollow with his weak bow. Choosing Sneak or Evocation leaves the bow with him. Check your equipment under **Journal → Skills → Hunting**.

With the bow, choose **Hunt**. Tap **Step** or the next bush while the animal feeds. Turn off Sneak for a quicker, louder step. Walking too close makes the animal bolt even while it feeds. Wait behind brush to stay hidden. Finish moving before it looks up or it will bolt. From the first hide, shoot at 27 m or sneak closer to 21 m or 15 m. **Draw bow** switches to a close view. Drag anywhere beside the animal to adjust your aim and tap **Shoot** when the red dot is above your target. Arrows fall farther at longer ranges. On desktop use the arrow keys to aim and Enter to shoot.

A miss or a sighting during a step sends the animal running. You can follow its trail again. A successful hunt records the animal in Notes and ends that species’ hunt until the next loop. The bow resets with your other equipment. Your skill stays with you.

See [practice costs, teacher limits and trail rewards](field-systems.md#training-and-the-hidden-hunt).

[Watch the witch, the market, a camp patrol and a search](../../art-previews/hollow/field/roadfolk/Watch.mp4). On a phone, press the visible pad in the direction you want to move, or drag elsewhere on the left. The first movement happens on the first input frame. A full push keeps the lean into the run and reaches the first footfall in four movement ticks.

The prompt estimates the total game minutes for an investigation, including the live clock. For example, searching the command tent shows roughly 34.5 minutes. This includes 4.5 minutes as the animation plays and a 30-minute charge when you finish. Approaching the pack and reading the journal also take time. The gold bar counts down real seconds while your hero examines the evidence. The completion charges are 11 game minutes for the hedgerow, 12 for the creek bank, 15 for the moss, 18 for the pack and 30 for the command tent. Unpriced tasks default to five. The [day table](field/practice/day.gd) keeps the fee and duration together. Timed searches use the same pending quest step or observation site as the journal and autosave. Reopening the game resumes the remaining work.

A loop opens at ten in the morning and lasts 48 game hours. One real second advances one game minute, including time spent reading or making choices. Tasks charge their displayed minutes on completion and sword moves at commitment. Ordinary area changes take 15 extra minutes. Sneaking past the sentry or using Evocation takes eight. Running out of time cancels unfinished work. Judge the hour from the direction of the shadows, sunset and moonlight. From loop four a sun or crescent moves along a two-day line. The orange sections are daylight.

Choose **Fight** to commit to automatic battle until victory or defeat. **Sneak past** and **Evocation** remain separate options at the gate. Your hero cuts, can parry familiar foes and uses Power Slash once learned. With no other training, a plain cut at the gate costs 7, 5, 4, 2 or 1 game minutes at 0, 20, 40, 60 or 80 familiarity respectively. The opening pace holds until the duel ends. The boar keeps its one-minute cut price. Power Slash costs two minutes. The field clock also advances during the encounter. After the introduction the sentry strikes at 1.10, 6.55 and 12 seconds. The boar charges at 1.45, 5.90 and 10.35 seconds. Each unblocked hit takes two of your six HP. A new sentry has 13 HP. With no other training, expect three defeats and a narrow win on the fourth attempt.

### Try both versions of Kestrel

Open `field/practice_preview.tscn` and press **F6**. **T** reloads the current checkpoint with the other skill set. **F1** starts at the sentry’s choice, **F2** at the boar, **F3** at the birch, **F4** at the hidden trail and **F5** at camp. **N** advances the sky three hours in this preview. These shortcuts replace the checkpoint and are absent from the ordinary orchard scene.

```sh
godot --headless --path games/hollow --script res://field/verify_practice.gd
godot --headless --path games/hollow --script res://field/verify_autosave.gd
godot --path games/hollow res://field/practice_preview.tscn
```

## The two hidden trails

For a short playtest, open [maps_preview.tscn](field/maps_preview.tscn) and press F6. The checkpoint starts with Kestrel and Wren at the reeds, both material quests underway and Tracking 3. Press **E** or **A** to part the reeds, then walk north. The normal game still starts in Orchard Row.

![Willow Mere](../../art-previews/hollow/field/trails/willow-mere.png)

1. In the main adventure, search the Ember Camp pack and inspect the print at Cold Spring. Those two prints still open the Lost Court.
2. Read the boot prints at the east end of the western rope bridge. If you read them before visiting Cold Spring, the extra rank takes effect once you have both earlier prints.
3. At Tracking 3, follow the north bank west from Cold Spring. Part the reeds. Find a fallen willow bough on the western shore of Willow Mere. Read the split hoofprints by the water to reach Tracking 4.
4. Return south and look for chalk at the bend below Cold Spring. Follow the cart track east to the white seam beside the flooded pit. Crane Cut is part of the Hollow. The separate Slate Quarry is still the place to study the stone.

![Crane Cut](../../art-previews/hollow/field/trails/crane-cut.png)

Opening each path adds its actual terrain to Places. Gathering still needs the relevant quest. Both discoveries and opened paths persist in the autosave. The [map workshop](../../art-source/hollow/field/map-workshop/README.md) explains how to edit the three fields and test the trails.

## At the west gate

[Watch Kestrel and Wren at the gate](../../art-previews/hollow/field/ensemble/action-studio/west-gate.mp4) or open the [reunion preview](field/gate_preview.tscn) and press F6. The preview opens an in-memory checkpoint with both characters and both methods available. It skips story events for review. The normal game still starts in Orchard Row.

```sh
godot --path games/hollow res://field/gate_preview.tscn
```

- In the story, follow the riders and search the pack first. Observe the sentry at Western Watch. Interact again to choose **Sneak past**, **Evocation** or **Fight**. Use the arrow keys and E, a controller's D-pad and A, or tap a method. Back, Esc or controller B leaves the choice without committing.
- Sneak when the bridge creaks. For Evocation, study the blue ember at the Lost Court altar or restore Ridge Beacon. The fire draws the guard away. Progress waits until the crossing ends. These are field discovery checks. The prototype meters remain unchanged.
- You are alone on the first crossing. After the rescue, return to the Hollow through Places. Your companion follows you across the bridge and through the gate into Forest Path. Repeat visits preserve the first journal entry.
- Open Notes with J and Left to watch the party write. Closing Notes or Quests continues the gesture on the map. Move or interact to interrupt it. Reading still pauses the world.
- The seven schools also appear at their quest sites. Ridge Beacon lights when the shot reaches the lamp. Glyphs animate on the Lost Court inscriptions, and the other scroll repairs use their own school poses.

### Authoring an action

A quest objective in [quests.json](field/quests.json) may specify `pose` and a zero-based `variant` from [the action library](action_studio/spell.gd). The field checks prerequisites and any trial before playing a 16-frame gesture. It keeps that exact objective pending until completion, including any transition such as opening the tower door. `Write` has no spell. The west gate uses its own `crossing` data for the two labels, discovery requirements and journal text. Its [timing and staging](field/west_gate.gd) keep the unlocked doorway separate from free movement.

Run the full adventure and the dedicated action checks after editing these files. The second command also exercises the optional reunion checkpoint, failed unlocks, replay, both bridge floors, Notes, travel locks, all seven school effects and the fire at Ridge Beacon.

```sh
godot --headless --path games/hollow --script res://field/verify_journey.gd
godot --headless --path games/hollow --script res://field/verify_maps.gd
godot --headless --path games/hollow --script res://field/verify_actions.gd
```

## Kestrel and Wren action studio

[Watch the action showcase](../../art-previews/hollow/field/ensemble/action-studio/film.mp4) · [Review all eight directions](../../art-previews/hollow/field/ensemble/action-studio/turns.mp4) · [Edit the Blender and Aseprite sources](../../art-source/hollow/field/ensemble/action-studio)

Open [the studio scene](action_studio/studio.tscn) and press F6, or run the command below after importing. Choose **Follow action** for each school's default look. Select a spell or **None** to keep that choice while switching poses. The studio runs separately from the field and leaves the save untouched.

```sh
godot --path games/hollow --resolution 1024x640 res://action_studio/studio.tscn
godot --headless --path games/hollow --script res://action_studio/verify.gd
```

## Follow the riders

Meet your friend on Orchard Row. Walk east together to the picking baskets for an optional conversation before following the marker west to the hedge. Orchard Row, the Old Stile, Briar Lane, Creek Ford and Fallen Oak share a continuous 3,840 × 1,872 landscape. The compass follows the path around obstacles.

[See the pursuit before and after each search](../../art-previews/hollow/field/tracking.png). After the kidnapping, follow the riders through the gate. Walk up to the Old Stile for a short Tracking tip from the playable hero. Use **A** or **E** to search. Follow the rounded ends of the horseshoe prints up to Briar Lane and down to the ford. The marks stop at the water. Cross the stepping stones and search by the reeds for the same chipped shoe. Follow it along the high road to the broken branch.

The installer applies small compatibility changes to the pinned sources. Dialogic can inspect editor resources during headless export, and Pandora preserves UTF-8 in its release compressor and closes its main screen correctly. CI uses the export hooks without launching the panels. It reads back the skill database from the APK and compares it with the source.

### Editing quests

In the Godot FileSystem dock, open a resource under `field/quests/` in **Questify**. The Start name is the journal title. Objective descriptions supply the compass and journal goals. The order of the connecting edges is the playable order. Use one required objective per step and attach one Boolean condition of type `discovery`, value true. Its key must match a unique step ID in the same quest in `field/quests.json`. Sites, costs, gates, search effects and log entries remain in game content. Preserve existing IDs for saved games.

The game reads these graphs once. It selects the first unwitnessed objective from the current journey, including after a reset or an out-of-order discovery. Leave polling off. The authoring suite also plays each graph through Questify's own manager and compares its active objectives against the field. Branching dialogue and alternate ways through an encounter can share one discovery. This version supports linear quest graphs and checks for broken or extra links.

### Skills in Pandora

Open **Pandora → Skills**. The journal reads the entity name, training advice, milestones, and stage descriptions from `data.pandora`. The stable keys are `sword`, `tracking`, `fungi`, `magic_sense`, `parry`, `sneaking` and `hunting`. Changing a cap requires updating the corresponding combat or discovery rules and tests. Sword stages are the three blade tiers and Power Slash. Tracking stage 0 is the orchard lesson, followed by the four Hollow ranks. Mycology uses the recognition count. Magic Sense counts the witch’s lesson, completed drills and distinct readings up to four. Parry unlocks after a victory against an attacking foe. Hunting improves through practice in Hazel Glade. Edit drill fees, instructions, Toren’s dialogue and quarry paths in [lessons.json](field/practice/lessons.json). Each animal needs eight choices indexed from zero for the left path. Each playthrough stores progress separately. Keep the generated category ID file alongside the database.

In [areas.json](field/areas.json), each fixed post in `bandit_camp.watch` needs a matching worker, a sight range and a sequence of directions starting at north (0) and increasing clockwise to northwest (7). The scout follows the existing circuit. Keep `duel_sites` on clear ground for both fighters and the reinforcement wave. Run the authoring, practice, autosave and journey suites after changing routes or guard timing. See [Quiet steps and the camp watch](field-systems.md#quiet-steps-and-the-camp-watch) for tuning and save rules.

### Dialogue in the field

Open **Dialogic → Orchard**. Each label pairs the playable hero with an encounter. The field uses Dialogic's character resources, native text events, translation keys and variable substitution. Limit these short field exchanges to labels and spoken lines. The game draws its own portraits, advances automatically, and lets you tap a reply or press A/E between interactions. The clock keeps moving. The quest notes are short journal summaries. Editing a spoken line only requires editing the timeline.

[See both heroes and their later memories](../../art-previews/hollow/field/orchard-dialogue.png). Try the baskets before the kidnapping. Watch the sentry and reset at the amulet. The hero can remember the fourth crow on waking. Skip the baskets and only the sentry's tell is remembered. These memories are separate from current quest facts. Existing saves can use witnessed events on their next reset. The HUD does not store a second save or reload an interrupted line.

To author another pursuit segment on Orchard Road, add a discovery ID and a pair of site names to `horseshoes` in `field/areas.json`. The sites must lie on the same road in travel order. Split trails at water. Add an optional `tracking_tip` label suffix with matching Dialogic labels for both heroes to the corresponding rescue step in `field/quests.json`. The lesson appears on approach and the marks use the existing discovery in the save. The district test walks both banks and checks that the prints appear on open, dry ground.

![Kestrel crossing Creek Ford](../../art-previews/hollow/field/ford.png)

Follow the amulet clue, take cover and search the abandoned pack at Ember Camp. Your hero steps around the bedroll and turns away. The gold bar and seconds remaining follow the four-second search. Opening the journal holds the search animation while the loop clock keeps running. The pack opens the western trail. Cross the high bridge east of the oak to find Cold Spring. Learn both prints to read the passage through the thorns northwest of the oak. The chest east of the Lost Court mosaic holds a copper wrist guard. The stone path south leads back through the thorns.

![Searching the pack](../../art-previews/hollow/field/search.png)

## Beyond the watch

Read the [area plan](field-design.md) for the history, residents, landmarks and paths through each district. [Bellhollow](village-design.md) now covers 3,456 × 3,600 world pixels, or 54 screens at the base zoom. The bandit camp covers 2,400 × 1,620 at the same zoom.

[Watch a walk across the village and sunset at the quay](../../art-previews/hollow/field/village-day.mp4). The recording speeds up the sky at the quay. A full day now takes 24 minutes of idle play. Work and travel also move the sun.

[Compare the 18 top views with the six playable wards](../../art-previews/hollow/field/studies/README.md). The [placement notes](../../art-source/hollow/field/district-studies.md) explain how to keep the roads, stairs and doorways clear. [See the Bellhollow overview](../../art-previews/hollow/field/bellhollow-overview.png) or compare the [two background studies](../../art-source/hollow/field/background-study.md) with the playable landscape.

![Nell at the northwest wheat terraces](../../art-previews/hollow/field/northfields.png)

**From the Copper Bell**, walk east to the gate and follow the lane south to Rue’s washing line. Go north from the inn for the barracks. From Watch Yard, follow the northwestern lane up two flights of steps to Nell’s fields and the harvest barn. A longer loop through High Lane brings you back to the barracks. South Gate opens onto the stables and common. Follow the mill road south and descend the stone stair between the mossy rock shelves to find Ivo at the landing.

![The stone stair down to Mill Quay](../../art-previews/hollow/field/quay-stairs.png)

![Moonlight at Mill Quay](../../art-previews/hollow/field/mill-quay.png)

![Poll at the Bellhollow forge](../../art-previews/hollow/field/bellhollow.png)

[Watch Kestrel cross three streets](../../art-previews/hollow/field/bellhollow-walk.mp4). The stone sills stay fixed as the sides of the houses come into view. Walk east past the west cottage, follow Smiths’ Row and double back behind the forge to see the roof fade over Kestrel. The camera keeps its heading. The rear views below are from the model viewer.

![Street and rear elevations of the inn, mill, lane cottage and bell loft](../../art-previews/hollow/field/bellhollow-elevations.png)

To start beside the new bench at the inn, run this standalone preview from the repository root. The normal game still begins on Orchard Row.

```sh
godot --path games/hollow --script "$PWD/art-source/hollow/field/preview-bellhollow.gd"
```

![Bench outside the inn](../../art-previews/hollow/field/bellhollow-inn.png)

In Bellhollow, follow the market road north past the well to find Serah. Visit the riverside, smithy and archive for other leads. In the bandit camp, enter between the western watchtowers and listen to the lookout. Follow the practice range past the baggage line or take the southern lane between the sleeping tents. The cookfire marks the central junction. Find two red pennants north of the fire and walk between them into the captain’s court. The captain’s orders to the guards give a hint. Read the papers in front of the pavilion to learn where the cart went. Nineteen optional observations across the three maps add notes without skipping quest steps.

To review just the stockade in a local checkout, launch the separate preview below. It starts a temporary session at the west gate with the journal filled through the journey from the orchard. The normal start and quest gates are unchanged.

```sh
godot --path games/hollow --script "$PWD/art-source/hollow/field/preview-stockade.gd"
```

![The western stockade](../../art-previews/hollow/field/stockade.png)

![The bandit camp fire](../../art-previews/hollow/field/campfire.png)

![The inner court](../../art-previews/hollow/field/command-tent.png)

![Overhearing the captain](../../art-previews/hollow/field/captain.png)

## Read the journal

Press **J** or **M**, or tap the book. Switch tabs with **Left / Right**, choose an entry with **Up / Down** and press **E** to confirm. On touch, tap the tabs, rows, page links and green button. Close with **Esc** or the wax seal.

- **Quests** shows the next objective, its location and the last clue. Follow one to put a direction arrow on the field. A check mark means the quest is complete.
- **Places** opens on the current area. Choose **Back to …** to return from anywhere in the area, even if the return destination is on another page. Other discovered stops still offer **Travel**. In the field, approach a gold-ringed arrow and press **A** on touch or controller, or **E** on a keyboard. A left arrow leads back, a right arrow reopens a road you have already used. Both ways cost 15 game minutes. Finish any active interaction first. The red dot marks your hero and gold diamonds mark leads.
- **Slate Quarry** opens onto the southwest mine entrance. Head north past the spoil heap, follow the ramps to the upper ledges or explore the work yard. After reading the marker, return to Bellhollow at the mine or through Places. Find the flake in the Hollow, then return through Places or follow the road in Smiths’ Row. Cut the sample at the covered workbench east of the scales.
- **Skills** records the three disciplines and shows illustrated advice for the next lesson.
- **Notes** keeps discoveries in reverse order. The six scroll trials ask you to choose a method from the evidence. A failed attempt explains what went wrong and lets you try again.

![The parchment quest journal](../../art-previews/hollow/field/journal.png)

The Godot adventure adapts all 15 quest lines in the incremental journal into 96 exploration objectives across 13 maps. Four skills have playable ranks. General equipment, school aptitude and the other four skill tracks remain outside this prototype. The web and Bookwave versions keep their own rules and saves.

### Authoring and checks

[quests.json](field/quests.json) uses the incremental quest IDs. Each step names a unique discovery and an interaction site. A quest’s `requires` controls when it can be offered. A step’s `needs` and `blocked` define an explanation for missing prerequisites. Only a successful interaction records the discovery or opens a new `to` destination. Trials reference an earlier clue, two methods, the correct index and a retry lesson.

[areas.json](field/areas.json) registers each arrival and site. The Hollow and the three maps with a `size` use native field coordinates. The remaining paintings use 360 × 240 coordinates projected at 3×. Each road is `[radius, x1, y1, x2, y2, ...]`. On the new maps these guide the terrain brush. Runtime footing comes from the red channel of each mask, green encodes foreground depth or water, and blue marks foliage. The compass grid uses this same terrain. Keep the story crossings in `Journey.open_trail` aligned with the physical gaps. Each optional observation uses a site key, verb, note and any discovery conditions. Keep those keys distinct from quest discoveries.

The district brush uses Loopbound's village, location and forest pieces plus the [timber walls, equipment and canvas](../../art-source/hollow/field/stockade) selected from the project’s siege and medieval sets. The camp has 19 sleeping and supply tents plus the red pavilion. The walls use continuous collision lines. Keep the two outer passages and the opening at the south end of the red runner clear when placing props. Rebuild in an empty scratch directory from the repository root. The pack pass writes lossless fields, masks and smaller journal maps.

```sh
scratch="$(mktemp -d)"
brush="$PWD/art-source/hollow/field/districts.gd"
godot --headless --path games/hollow --script "$brush" -- "$scratch" "$PWD" sources
node art-source/hollow/field/districts.mjs "$scratch"
godot --headless --path games/hollow --script "$brush" -- "$scratch" "$PWD" pack
godot --headless --path games/hollow --import
godot --path games/hollow --resolution 1280x720 --script res://field/verify_architecture.gd
```

### Bellhollow exteriors

[The Blender-compatible village](field/places/bellhollow.glb) has [62 placements](bellhollow.md) sharing 16 meshes. The brush rebuilds it from [the building list](../../art-source/hollow/field/bellhollow.json) and [joinery.mjs](../../art-source/hollow/field/joinery.mjs). Each placement is `[type, sill x, sill y, scale]`. The model origin is at the street edge. Keep scale and depth in sync with the mask. The brush exports the [upright atlas and placements](../../art-source/hollow/field/scenery.mjs) with the terrain. Buildings and lifted props stay out of the ground painting. The journal uses a separate illustrated pass at the same coordinates.

The elevations use the existing village art for doors and shopfronts. Window glass, tile courses, lime plaster, masonry and timber share a nearest-filtered atlas. The pack step regenerates the GLB, so keep independent Blender edits in a separate file. Import the GLB in Blender to inspect the assembled town or select one building and enter local view.

[The field renderer](field/architecture.gd) mounts one transparent perspective viewport for buildings and nearby [scenery](field/scenery.gd). Each model pitches around its front sill. A unit of model depth covers 0.64 field pixels at the sill. The lighting pass projects the eaves and chimneys along the party’s sun vector. The shoe mask and compass stay in field coordinates. There are no building interiors or free camera controls.

[Prop recipes](field/prop_kit.gd) construct shared meshes for benches, railings, gates, waymarks, horses, grain, boats and smaller details. Tree crowns, hedges and stockades stand on upright planes. Edit their placements in [the district brush](../../art-source/hollow/field/districts.mjs) or [the woodland list](field/woodland.gd). Check the walking mask after moving a root. Place woodland trunks on existing solid ground.

[Mill Quay](field/quay.gd) builds the landing and both piers as fitted 3D boards, beams, braces and piles. The district brush supplies the edges, support axes and two berths. It writes the deck to the red walking channel while preserving moving water in green below the boards. The journal keeps a flat plan. The 3D stage locks the plank tops to the walking plane during camera movement. After moving a pier, rerun the district brush and current baker, then run the layout and world checks.

Use the [illustrated asset placement guide](asset-placement.md) to choose a habitat, leave travel routes clear and separate a study point from the mushrooms it reveals.

The brush checks the width, height and wind margin of hedges against the natural riverbank and paths before placement. It checks scattered rubble against the same boundary. Each mushroom row in the woodland list names a tree by its root coordinates and gives the offset from the trunk. The world check looks for that tree, verifies dry footing, checks the roads and makes sure both practice sites have visible specimens in reach.

[Landform](field/landform.gd) projects the original art onto a subdivided ground mesh. Its [height function](field/terrain.gdshaderinc) follows the Hollow terraces and riverbanks. Bellhollow uses the [terrace brush](../../art-source/hollow/field/terraces.mjs) to bake one elevation sample every four pixels. The shader and the walking controller interpolate the same data. The quay is four units above the water, the market is on the middle slope and Granary Rise is over 200 units high. Each tier defines its stone face, clear stairs, handrails and collision limits together. The [sky](field/sky.gd) moves opposing solar and lunar lights around the camera. Their direction controls slope shading, cast shadows and reflections. Water follows the authored masks on the large maps and the channel boundaries baked into the small paintings’ current maps. Lanterns brighten at dusk. The ritual chamber stays sheltered.

The [eight Bellhollow rigs](field/residents) share a 36-bone skeleton and eight movement clips. Each has a personal idle. Open [the ensemble in Blender](../../art-source/hollow/field/ensemble/Bellhollow.blend) or watch [the turntable in Godot](../../art-previews/hollow/field/ensemble/rigs.mp4). The [ensemble guide](../../art-source/hollow/field/ensemble) covers the Aseprite sources, GLB exports and camera setup. Play uses the painted 64 × 64 cells. The [group walk](../../art-previews/hollow/field/ensemble/green.mp4) stages the eight people together for review. In the story the six residents keep their own locations.

```sh
godot --headless --path games/hollow --import
godot --path games/hollow --resolution 640x360 --script res://field/verify_world.gd
```

To record the new tour, run `godot --path games/hollow --script "$PWD/art-source/hollow/field/preview-village.gd" -- /absolute/path/to/empty-folder`. Encode `frame%04d.png` at 30 fps.

To regenerate the earlier exterior previews, append `-- "/absolute/path/to/an/empty/folder"` to the standalone preview command. It writes two field stills, an elevation sheet and three continuous 30 fps runs. Encode the sequence from that directory with `ffmpeg -framerate 30 -i step%04d.png -c:v libx264 -preset slow -crf 17 -pix_fmt yuv420p -movflags +faststart bellhollow-walk.mp4`.

![Meeting Wren](../../art-previews/hollow/field/ensemble/wren-dialogue.png)

![The eight character portraits](../../art-previews/hollow/field/ensemble/portraits.png)

[Wren](../../art-source/hollow/field/ensemble/Wren.aseprite) and [Kestrel](../../art-source/hollow/field/ensemble/Kestrel.aseprite) use 1,056 poses each. [Neighbours](../../art-source/hollow/field/ensemble/Neighbours.aseprite) holds six gestures per Bellhollow resident. [Dialogue](../../art-source/hollow/field/ensemble/Dialogue.aseprite) holds all eight faces in the order used by `FACES` in [field_hud.gd](field/field_hud.gd). The [friends](field/places/friends.png) and [outlaws](field/places/outlaws.png) strips supply the remaining speakers. The journal uses Almendra Bold and Crimson Text Semibold with their [font licenses](field/type).

[Roadfolk](../../art-source/hollow/field/roadfolk.mjs) draws the witch, Sema, the market and camp workers and an eight-direction walking scout on the same 64-pixel grid. From the repository root, run `node scripts/hollow/art.mjs town` with Node 22.2 or later and the locked packages in `scripts/hollow` to rebuild [the sheet](field/residents/roadfolk.png) and [walks](field/residents/walks.png). See [Working and resting](village-design.md#working-and-resting) for duties, art sources and the field tour. The scout follows the camp’s `circuit` in [areas.json](field/areas.json). Enter each corner once in walking order. The last point connects to the first. Each stride covers 26 ground pixels. The district check walks every segment and tests both the still and moving cast. The scout keeps watch without starting a fight or discovering a route for the player.

[Cast](../../art-source/hollow/field/Cast.aseprite) holds the earlier 22 cycles including workers and other story characters. The `workers` in [areas.json](field/areas.json) have no objective or interaction. Run the following in a fresh scratch directory to update only that cast. Keep the Wren and resident products of this older script in scratch.

```sh
aseprite -b --script-param dir="$scratch" --script-param hero="$PWD/art-source/hollow/Kestrel.aseprite" --script "$PWD/art-source/hollow/field/field-cast.lua"
cp "$scratch"/Cast.aseprite art-source/hollow/field/
cp "$scratch"/people.png games/hollow/field/places/
godot --headless --path games/hollow --import
node art-source/hollow/field/check-quests.mjs
node art-source/hollow/field/check-layout.mjs
godot --headless --path games/hollow --script res://field/verify_districts.gd
godot --headless --path games/hollow --script res://field/verify_journey.gd
```

## Scale and depth

The [full designer view](../../art-previews/hollow/field/overview.png) reveals hidden terrain. The Hollow spans 3,840 × 2,304 native pixels, or 120 × 72 design tiles at 32 pixels. The desktop window opens at 1,280 × 720 for a clean 2× scale. The base camera shows 640 × 360 pixels at 16:9 and expands for other aspect ratios. The forest, cliffs and rivers frame walkable paths. [Sabotage Studio’s traversal shots](https://sabotagestudio.com/presskits/sea-of-stars/#screenshots) guided the camera framing and silhouette scale. The layout and dimensions are Loopbound’s.

![The two-level crossing](../../art-previews/hollow/field/high.png)

The 2.5D effect combines projected heights, grade-adjusted steps, a sagging bridge, foreground rails, depth-sorted trees, parallax, contact shadows and local lighting. The high crossing and the path below have separate walking surfaces. Only the two ends of the bridge connect to its deck. Kestrel moves in eight directions using the same finished poses as the study below. Fractional motion is snapped at the camera and sprite.

Sunlight drifts through the canopy across the world, including Kestrel, the sentry and the raised deck. Trees and characters project shadows from their sprite shapes. The bridge casts a separate shadow on the lower route. The campfire and both gate torches flicker independently, the altar pulses blue and light ripples at Cold Spring. The journal and controls are drawn after the light pass.

The outdoor field camera softens the near and far edges by up to one native pixel. The middle band, both actors, the tracked site and close-ups stay sharp. In the Hollow, four samples of crown coverage and terrain height along the light direction control shafts of sunlight through low mist. The same pass uses weaker silver light at night.

Alder Vale feeds the shallow-water solver from its survey texture. Green marks the water and blue encodes the downstream bearing. A bridge can carry a walkable red channel above the current. The crown atlas contains palette variants. Wind moves each crown around its own trunk with the palette fixed for that tree.

In the Hollow, the west rope crossing draws the painted front rope and mooring posts over the hero. South Crossing and High Crossing have braced timber decks and near and far rails. The high deck and the path below it use separate collision checks. A saved heel on an old post moves to the clear lane on Continue.

The four large maps and both optional clearings have [current maps](field/water) at one sample per four ground pixels. Red and green encode the velocity vector and blue controls foam at falls and obstructions. The [water shader](field/water/current.gdshaderinc) crossfades two moving samples to avoid stretched textures. Four temporary rings share the scenery clock and disappear on travel. Only the original water mask can display them. On the four small paintings with waterways, each field pixel has its own sample. Black marks dry ground. The baker follows each stream along a path and excludes bridges, rocks and plants using the painting’s colours. The trail and large terrain shaders share the same water and sky functions. Collision, the quest clock and saves are unchanged.

[Cold Spring spray](field/water/spring_spray.gd) uses the scenery clock for the waterfall flipbook, ballistic splashes, drifting foam and rising mist. Gusts move the smaller droplets farther than the heavy spray. A 224 × 144 density texture lets the [lighting pass](field/field_light.gdshader) scatter the current sun or moon through the moving plume. Airborne spray runs only around Cold Spring in the normal field view. If the waterfall moves, realign the impact point, lip height and spray bounds with the painting. The particle effect never changes the water mask or the game state.

For the offline study the [basin baker](../../art-source/hollow/field/bake-basin.mjs) starts dry and steps a two-dimensional shallow-water grid 480 times per second. Each of 30,304 native water pixels has its own cell. The 32-bit RGBA artwork uses eight bits per channel and nearest-neighbour sampling. The grid also extends above the visible stream, behind the trees. An outlet under the north face of the boulder on the right drains water above a fixed level. The baker checks mass, wet coverage and final discharge against the inlet over a 22-second run.

In the study, [the fill shader](field/water/basin.gdshader) uses the first wet tick and 118 depth samples per cell to reveal the moving water over [a stone bed](field/water/basin_bed.png). The last two tiles of [the depth texture](field/water/basin_depth.png) hold the arrival ticks. Red and green in [the cell lookup](field/water/basin_cells.png) address the depth tiles. Blue and alpha hold the settled velocity, which keeps steering surface highlights in the full pool. Only the study sets a changing water level. The effect adds no save state, collision or time costs.

The [shore shader](field/water/basin.gdshader) reads live height and velocity from the same grid as the floating foam. Small wind ripples keep distant banks moving as the first wave crosses the pool. The bed texture’s alpha encodes distance to dry land around the rim. The animated foam shifts by less than one native pixel in either direction. A thin film of water extends one to two pixels over the south beach. The walking mask stays fixed.

At Cold Spring the inlet, shelf, waterfall and pool are transparent cutouts in the exported floor. The [offline particle simulation](../../art-source/hollow/field/bake-cascade.mjs) follows one continuous stream over a curved channel. It models gravity, pressure, viscosity and drag in two dimensions. Both drops lose their lateral constraints as they leave the stone. The projected particle density determines the width of the free sheet and reveals a rock face behind it. Some particles leave the sheet at the first impact and the lower lip. They carry sideways momentum, fragment on the ledges and can cross dry cliff pixels. The inlet repeats every four seconds. The baker discards a warm-up cycle and blends an extra 36 frames of flowing water across the loop boundary. It exports a [1536 × 1920 image](field/water/cascade.png) containing 192 frames at 48 fps and [matching impact values](field/water/cascade.gd). The uncompressed RGBA texture uses 11.25 MiB.

Godot reads a 96 × 160 frame from the sheet, with trailing foam overlapping live pool particles. The [terrain pass](field/water/spring.gdshaderinc) reads the composite and applies flask ripples and reflections to the pool. The overview and nearby journal map use the same water. The surface sleeps off camera.

The [pool simulation](field/water/spring_flow.gd) runs a linear shallow-water model at 30 steps per second on a 50 × 42 grid. The spring mask closes the faces along rocks and banks. The pool samples the baked impact curve to drive the jet at the foot of the falls and two return currents. Foam follows the flow. Dipping the flask pushes nearby water outward, and the resulting waves reflect from the shore. The particle and reflection passes read velocity and height from the same grid. The small contact ring is drawn separately.

The [sky](field/sky.gd) projects the active light across the open strip between Cold Spring’s two boulders with a small offset as the camera moves. The [water shader](field/water/spring.gdshaderinc) bends the reflected disc and its trail with local wave slopes, currents and flask contact. The field lighting pass preserves the brightest highlights under the canopy. The [other waterways](field/water/waterways.gd) use the same reflected disc and broken trail. Each narrow stream and small pool fits the arc between its banks. Open water at Bellhollow follows the camera. Rocks and docks mask the reflected light.

A second 50 × 42 grid covers the view and a small margin. It uses the [same wave equations](field/water/shallow.gd) as the spring. A moving camera shifts the grid by whole cells and carries the overlapping heights and currents forward. Local currents, wind, foam zones and ford contact drive waves. The shader samples their slope to bend the painted water, foam and sky. This grid sleeps on dry maps. Opening a hidden trail updates the boundaries immediately. The two drops and airborne spray at Cold Spring retain their dedicated particle pass.

The grid models surface motion only. It has no effect on pathfinding, water levels, time costs or saves. A long camera cut or rewind rebuilds the previous 24 ticks to bound the cost of returning to Cold Spring. The lighting checks exercise wave propagation, damping, blocked faces, conservation of volume, frame-rate independence and the flask interaction.

To measure cost, first import the project. Then run this [benchmark](../../art-source/hollow/field/profile-spring.gd) from the repository root with a display and VSync disabled.

```sh
godot --path games/hollow --disable-vsync --resolution 640x360 --script ../../art-source/hollow/field/profile-spring.gd
```

The first timing covers 360 individual solver ticks after warmup. Each includes foam advection and the texture update. The two frame timings compare live water against reusing the previous water buffers with the rest of the field still running. They include rendering and scheduling. The benchmark totals the four textures used by the running spring, excluding render targets, import overhead and driver allocations. The spring simulation sleeps away from the spring. Moving the camera away does not unload those images.

The [water mask](field/water/spring.png) marks the pool, main drop and upper shelves in red, green and blue. To change the shoreline, edit [bake-spring.gd](../../art-source/hollow/field/bake-spring.gd), export the full forest floor from the original Aseprite layers and rerun the cutout step below. The baker removes the water pixels from the game texture and writes the matching mask, leaving the original art, walking mask and heights intact. If the falls move, realign the channel projection in the baker and the spray origin too. To regenerate the animations, run the following from the repository root with Node.js 22 or newer and FFmpeg on PATH, then reimport the game. Keep the atlas, impact curve and three basin textures together.

```sh
node art-source/hollow/field/bake-cascade.mjs games/hollow/field/water
node art-source/hollow/field/bake-basin.mjs games/hollow/field/water
```

After changing riverbanks, waterfall placements, relief or the tree atlas, update the centre lines and spray zones in the [map baker](../../art-source/hollow/field/bake-currents.gd) as needed. Run from the repository root with Godot 4.8 and commit the resulting PNGs with their import settings.

```sh
godot --headless --path games/hollow --script ../../art-source/hollow/field/bake-currents.gd
godot --headless --path games/hollow --import
```

The original Loopbound Hollow, Western Watch and ruins illustrations in [the terrain source folder](../../art-source/hollow/field) and the sentry came from the earlier JRPG prototype. The terrain brush composes the field from these illustrations, seeded foliage, stone and dirt. The matching surface mask stores passable ground in red, water in green and moving leaves in blue. The runtime adds heel clearance, tree roots, story gates and the upper deck. Edit [terrain.mjs](../../art-source/hollow/field/terrain.mjs) and [route.gd](field/route.gd) together when moving a landmark.

[roads.json](field/roads.json) describes each trail as `[radius, [x, y], ...]` in native map pixels at boot level. The terrain brush clears a corridor around each line before applying the final prop footprints. The movement tests follow those same lines. When changing a road, check both the rendered dirt or stone and the walkable surface. The two approaches to the high bridge meet through the separate raised deck.

### Finish the forest in Aseprite

Open [Hollow.aseprite](../../art-source/hollow/field/Hollow.aseprite) at 100%. The locked **Forest floor** holds the terrain. Two path layers repair the spring bend and western fork. A separate fern layer dresses the verges. Each foreground tree has its own cel in **Trees**, including the root shadow and plants. Move the whole cel to reposition a tree. Its layer's User Data holds the root offset in pixels from the cel's upper left corner. Update that pair if repainting changes the cropped bounds.

[Export the forest](../../art-source/hollow/field/export-forest.lua) with Aseprite 1.3. The exporter bakes the ground without foreground trees and writes the atlas and matching root positions together. Godot anchors collision and depth sorting at the same points. Upper leaves shift slightly with the camera while the trunk stays fixed.

```sh
aseprite -b --script-param source=/repo/art-source/hollow/field/Hollow.aseprite --script-param out=/repo/games/hollow/field --script /repo/art-source/hollow/field/export-forest.lua
godot --headless --path /repo/games/hollow --script /repo/art-source/hollow/field/bake-spring.gd
node /repo/art-source/hollow/field/bake-cascade.mjs /repo/games/hollow/field/water
node /repo/art-source/hollow/field/bake-basin.mjs /repo/games/hollow/field/water
godot --headless --path games/hollow --import
godot --headless --path games/hollow --script res://field/verify_field.gd
godot --path games/hollow --resolution 640x360 --script res://field/verify_light.gd
godot --path games/hollow --resolution 640x360 --script res://field/verify_waterways.gd
godot --path games/hollow --resolution 640x360 --script res://field/capture.gd -- /absolute/path/to/empty-folder
```

### Edit the search and chest animations

[Interactions.aseprite](../../art-source/hollow/field/ensemble/Interactions.aseprite) contains six tags with separate layers for the character, props and finds. Keep the character's feet at (32, 56) in the 64-pixel cells. Kestrel faces north at the pack and northeast at the chest. The pack and lid overlays line up with the painted objects. The last lid frame remains visible after opening. The [field scene](field/hollow.gd) plays the cels at 15 frames per second. [Route](field/route.gd) checks the approach against the boot collision mask and records each discovery at the end of the action.

```sh
aseprite -b art-source/hollow/field/ensemble/Interactions.aseprite --script-param out=/repo/games/hollow/field/actions.png --script art-source/hollow/field/export-actions.lua
```

Reimport in Godot and run the field checks and captures above. Inspect `search.png` and `chest_open.png` for hand placement and alignment with the terrain.

### Rebuild the terrain beneath the paint

The game includes the exported files. Only rebuild the underpainting after editing [terrain.mjs](../../art-source/hollow/field/terrain.mjs) or [roads.json](field/roads.json). Use Godot, Node.js 22 or later and Aseprite. Supply absolute paths and an existing scratch directory. The first command creates a new floor and surface mask there. The second updates the locked background in the Aseprite source and exports the composite, keeping the painted layers. Copy the matching mask into the game, then rerun the import and checks above.

```sh
godot --headless --path games/hollow --script /repo/art-source/hollow/field/bake.gd -- /repo/art-source/hollow/field /scratch /scratch
aseprite -b --script-param source=/repo/art-source/hollow/field/Hollow.aseprite --script-param out=/repo/games/hollow/field --script-param refresh=/scratch --script /repo/art-source/hollow/field/export-forest.lua
godot --headless --path /repo/games/hollow --script /repo/art-source/hollow/field/bake-spring.gd
node /repo/art-source/hollow/field/bake-cascade.mjs /repo/games/hollow/field/water
node /repo/art-source/hollow/field/bake-basin.mjs /repo/games/hollow/field/water
cp /scratch/surfaces.png /repo/games/hollow/field/surfaces.png
```

The headless check walks the collision grid from camp and inside the court, exercises both heights of the crossing, tests the gates and simulates keyboard and touch movement. It follows all 19 trails in both directions and runs a continuous eight-way circuit through the main landmarks. The lighting check and capture command need a display driver. The lighting check compares fixed poses under moving sunlight, isolates each local light and verifies the freeze control, HUD, focus, canopy lighting, currents, foam, spray, wind-driven mist and interactions at Cold Spring and Creek Ford. The lighting check also substitutes solid magenta terrain to catch any bleed into the spring and checks coverage against every pixel of the cutout at five instants. It checks full coverage from first sight and on rewind, variation in the width of the falling sheet, shoreline motion, side spray and immediate flask contact. The waterways check tests the other maps, both hidden areas, dry-map sleep, continuity when moving the camera and the response to a step in the ford. It compares the final transition with the average frame change through the inlet, shelf, lip and lower drop. The capture command saves 18 camera views including both interactions and a map overview.

---

# Kestrel · Eight-way walk and run

![Kestrel starting, walking, running and braking in eight directions](../../art-previews/hollow/kestrel-walk.gif)

This standalone Godot 4.8 study alternates between walking and running in eight directions. It starts on the Aseprite finish over a shared 3D skeleton. Use **R** to compare the final pixels against the matching live rig. The default game, the Android prototype and the map editor are separate projects.

## Run the study

Open `study.tscn` in the editor and press F6. A fresh command-line checkout can import and run from the repository root with the following commands. Replace `godot` with the path to the Godot executable if needed.

```sh
godot --headless --path games/hollow --import
godot --path games/hollow res://study.tscn
```

| Input | Result |
| --- | --- |
| Walk or Run | Start that gait and keep moving until another command |
| Stop | Plant the next leading foot and gather the trailing boot |
| Hold W or Shift | Walk or run until released |
| A or Auto | Resume the alternating demonstration |
| Click a view, or press 1–8 | Enlarge that heading, clockwise from north |
| Left and right arrows | Rotate the view in 45° steps |
| Space | Pause or continue |
| R or the mode button in the header | Switch between Aseprite and the Blender rig without changing the pose |
| Comma and period | Step one pose backward or forward |
| Click the large view or press Escape | Return to the eight-way sheet |

A quick tap completes the first step and closes the stance. Changing gaits goes through a stop and a fresh start. The automatic preview shows two walk cycles, then three run cycles. Use Stop mid-stride to see the opposite lead foot.

## Reuse the character

- [Humanoid.blend](../../art-source/hollow/Humanoid.blend) contains the 36-bone armature and eight actions without Kestrel's geometry. Save a copy for another character. In **Rest Position**, align the mesh to the bones and bind it. Return to **Pose Position** to preview. Preserve the hierarchy, axis conventions and bone names. Different leg lengths require retuning the stride and checking the foot plant.
- [Kestrel.blend](../../art-source/hollow/Kestrel.blend) adds six skinned mesh groups. They use rigid weights for a cutout-like silhouette in 3D. Edit the `Palette` colour attribute for clothing and skin. `Grip.L`, `Grip.R` and `BackSlot` are attachment bones. The original Blender generation scripts are archived in the Text Editor for reference.
- [kestrel.glb](kestrel.glb) contains the renderable model, skin and all eight sampled actions. In Blender 4.5 LTS, export glTF Binary with +Y up, skinning, active vertex colours, all bones and sampled actions. Export each complete action including its closing key. The player omits that last sample and takes the first sample of the next clip. Keep Godot’s animation optimizer off for this GLB to preserve the handoff on the right-foot strike.
- [Kestrel.aseprite](../../art-source/hollow/field/ensemble/Kestrel.aseprite) is the editable source for the finished [game sheet](kestrel-walk.png). Each direction has eight tags. The atlas packs 132 poses per heading into 22 columns and six bands of eight rows clockwise from north. The projected origin is (32, 56) in each 64 × 64 cell. See [motion.gd](motion.gd) for the frame order and cell addresses.

## Rendering and movement

In rig mode all eight views share the same model, action library and fixed orthographic camera. For readability the East and West profiles turn the head 31.5° toward the camera. The southern diagonals turn it 16°. Godot aligns the head to the pixel grid as one piece to keep the eyes and jaw steady as the body moves. The Blender walk itself faces forward.

Preserve the two-digit mesh prefixes when re-exporting. The face and hair (00 and 01) share a material. The scarf (02), tunic (03), legs (04) and arms (05) use separate surface IDs. The Compatibility renderer packs the ID into the high bits of blue in an intermediate viewport. The final shader restores the blue ramp, shades overlapping edges and selects one pigment per pixel using a 3 × 3 coverage test. The transparent sheet has hard edges and nearest-neighbour display. The stage shadows are contact marks for review. The model has no baked outdoor shadow.

The six Scarf bones and four Fold bones bend independently from the nape. The wave moves outward along each chain and falls away after braking. Crest drives the upper locks separately from the head. The painted fringe trails the crest by a frame while the face stays anchored.

| Blender action | Poses at 30 fps | Footwork |
| --- | --- | --- |
| WalkStart, RunStart | 12 each | Both boots begin together. The left foot steps out. The running start pitches the body forward and pushes off. |
| Walk | 24 | Left contact on 0, right on 12. Advance 26 design pixels per cycle. |
| Run | 18 | Left contact on 0, right on 9. Six frames of stance per step followed by flight. Advance 45 design pixels per cycle. |
| WalkStopL, WalkStopR | 15 each | Plant the named foot and close with the other. |
| RunStopL, RunStopR | 18 each | Brace on the named foot, sit back, recover and let the fabric settle. |

The study plays in place. At 32 pixels per world unit, [the field controller](field/route.gd) compensates for the planted foot using the curves checked in [verify.gd](verify.gd). For the first 12 frames of a start, advance by a cumulative `d * (frame / 12)^p` pixels. For a stop use `d * (1 - (1 - frame / 12)^p)` and hold after frame 12. Walking uses d = 6.5 and p = 2. Running uses d = 7.5 and p = 4. Collision and travel belong to the map controller.

## Edit the painted clips

The [original Kestrel file](../../art-source/hollow/Kestrel.aseprite) preserves the motion study and its hidden raw render. The [current field master](../../art-source/hollow/field/ensemble/Kestrel.aseprite) separates the registered clothing and trim from the new head. Save manual edits in the native document and export to a fresh filename. The exporter checks timing, tags and clear edges.

```sh
aseprite -b art-source/hollow/field/ensemble/Kestrel.aseprite --script-param out=review.png --script art-source/hollow/export-walk.lua
```

Inspect the result, replace `games/hollow/kestrel-walk.png` with the new PNG and reimport. Keep the texture import settings. When changing a contact cel, edit the identical first frame of the corresponding stop as well.

To regenerate after editing the rig, use a display driver and an empty capture folder. The [capture script](paint_source.gd) writes both source layers plus the snapped head anchors, crest position and timing in `head.csv`. The [rebuild script](../../art-source/hollow/sheet-to-aseprite.lua) creates a fresh Aseprite document from those files and the directional drawings. Reapply any later manual edits before replacing the original document.

```sh
godot --path games/hollow --script res://paint_source.gd -- /absolute/path/to/capture
aseprite -b --script-param dir=/absolute/path/to/capture --script-param out=rebuilt --script art-source/hollow/sheet-to-aseprite.lua
```

## Verify and capture

```sh
godot --headless --path games/hollow --script res://verify.gd
godot --path games/hollow --resolution 1024x640 res://study.tscn -- --capture /absolute/path/to/empty-folder
```

The first command checks poses, seam continuity, foot contact, release timing, secondary motion, atlas bounds and controls. The second requires a display driver. It writes the full `kestrel.png` atlas and 191 frames of automatic playback. Use `--capture-rig` to export the live model. From the capture directory, build the preview GIF with the following command.

```sh
ffmpeg -framerate 30 -i motion%03d.png -filter_complex "[0:v]split[a][b];[a]palettegen=reserve_transparent=0[p];[b][p]paletteuse=dither=none:diff_mode=rectangle" -loop 0 kestrel-walk.gif
```
