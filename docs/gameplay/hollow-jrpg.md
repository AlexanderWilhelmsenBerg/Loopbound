# Loopbound: The Hollow

This standalone Android chapter starts just after the kidnapping. Its development build runs
in a browser for playtesting. The repository's default Vite entry, save slots, web releases
and BookWave archives remain the incremental game.

## Download a playtest on Android

Sign in to GitHub, open [Build Hollow Android APK](https://github.com/AlexanderWilhelmsenBerg/Loopbound/actions/workflows/hollow-apk.yml)
and select a successful run for the branch you want. Tap the download link in
the summary or select `Loopbound-The-Hollow-debug.apk` under **Artifacts**.
The file is an APK you can open directly. The download expires after 30 days.

The workflow runs on changes to the game or its build inputs on `codex/hollow-android`
and `main`. Once the workflow reaches the default branch, **Run workflow** also lets
you choose a branch and build on demand. Each clean runner generates a debug key.
Android can reject an in-place update signed with a different key. Uninstalling
deletes that installation’s local save.

## Run and build

From the repository root, install the locked dependencies with Node 22.23.2 or newer
and `npm ci`. Use `npm run jrpg:dev` for the local game on port 4190. The production
bundle lives in `jrpg/dist/`. Run `npm run jrpg:test` with Playwright Chromium installed
for touch, keyboard, save and battle coverage. The ordinary `npm test` suite includes
the character routes, gates and time-loop rules.

With JDK 21, Android SDK platform 36, build tools and ANDROID_HOME configured, run
`npm run jrpg:apk`. The command generates or syncs only `jrpg/android/`, applies the
landscape launcher and immersive activity, then writes `jrpg/Loopbound-The-Hollow-debug.apk`.
Treat that native directory as generated. Keep native edits in `jrpg/MainActivity.java`,
`jrpg/pendant.xml` and `jrpg/android-build.mjs`. This is a locally debug-signed playtest.
The application ID is `com.loopbound.hollow`. No server is needed to play.

## Controls and saves

Tap the path, drag the stick in one of eight directions, or move with WASD or the
arrow keys. A glint can be tapped to walk closer. Use A or E within reach. Open the
book or press J or M to open the journal. Quests shows the next lead. Skills, Notes
and People reflect discoveries, and Loops lists current supplies and the last twelve
completed loops. Sound, rewind, title and resume are always available in the footer. The clock
advances with actual distance and actions. Standing still and reading cost no time.

The native game uses Capacitor Preferences. Browser previews use the platform adapter’s
browser storage. The only campaign key is `loopbound.hollow.jrpg.v1`. When reading an
older v1 save, `readSave` restores entries from existing knowledge without guessing the
discovery date. A save on newly blocked terrain resumes on nearby ground in the same
area. Rewinding keeps memory, first encounters and recent loop summaries. It resets
supplies, gear and injuries. Starting a new hero replaces this game's local journey
after confirmation.

## Field layout

The Hollow, Western Watch and Lost Court are separate 1536 × 1024 fields with a
following camera. The Lost Court stays hidden until the player finds the passage.
Author exits, clues and dialogue in `src/jrpg/content.ts`. Trace walkable ground
in `src/jrpg/ground.ts` with an outer outline and interior cutouts for solid props.
Check the hero’s footprint along every stick, keyboard and tap route.

### Editing the map layers

The original field illustrations in `src/jrpg/art/` supply every pixel at rest.
Use the same 1536 × 1024 dimensions when revising them. Keep the walkable
outlines, effects and interactions aligned with their landmarks.

- Edit the selections in `src/jrpg/maps/layers.ts`. Trace the silhouettes at
  half size. Later selections take priority. Named solids such as the pack,
  bridge and altar stay anchored. Colour selections inside the foliage and
  water regions preserve bark, stone and foam.
- The decoder separates each selection into an independent cutout. Each one
  stores its original pixel colours and positions. Change its motion or
  amplitude to tune that layer. Use `LEAVES` for potential wind targets, `POOL` for ripples,
  `CURRENT` for river flow, `FALL` for cascades and zero for fixed surfaces.
  `landmarks.ts` records fire and spray origins in full-size coordinates.
- Each `behind-<zone>.webp` is a full-size painting of the scenery beneath
  the moving layers. Keep the camera, lighting, cliffs and landmarks aligned
  with the original. Paint the branches under the canopy, ground under the
  grass, riverbed behind the current, wet rock under waterfalls and dark
  wood beneath flames. Never bake the moving feature into its own backing.
- When a cutout moves, `effects.ts` samples the exposed background at the
  screen pixel's original world coordinates. The backing stays still. The
  animation cache holds two scenes. Loading and reduced motion draw the
  original directly without requesting extra artwork.

### Animating the title and fields

The title and field share the same Hollow painting and animation cache.
Keep the title's cover crop and the menu separate from the scenery. Use
the following controls to tune a scene without editing the original WebPs.

- Mark plants in `maps/groves.ts` with centre and radii measured at 768 × 512.
  In `wind.ts`, each bed splits into small sprays with fixed roots, individual
  timing and a common passing gust. Set the reach and flexibility by plant.
  Leave turf, moss and trunks outside the moving beds.
- Keep hearth positions and water anchors in full-resolution coordinates.
  The 12 poses in `fire.ts` form a pixel sprite above the unlit painting.
  The core, sparks and smoke have independent timing. With missing backing
  art the original flame stays in place and receives sparks and light.
- Trace river bends in `maps/landmarks.ts` as horizontal travel per unit
  downstream. `effects.ts` keeps a still bed under glints, flow and foam.
- In `lighting.ts` set each opening in the canopy and each reflective bank
  in world coordinates. Light and shade fall across the ground and field
  actors before the interface draws. Reduced motion skips this pass.

Field heroes are 73 map units tall. `walking.ts` assembles twelve distance-driven
poses per facing. `scenery.ts` reads each field's materials and selects areas of
the painted close-ups. `effects.ts` combines the wind, water and fire passes. `environment.ts` schedules one frame at a time.
The worker retains the last two scenes for quick returns from a cut-in. WebViews
without worker canvases use the same effects at a lower rate.

Run `npm test -- tests/hollow-jrpg.test.ts` for route and layer tests.
Run `npm run jrpg:test` to check the production renderer and compare every
recomposed pixel with its original illustration. Check the waterline, bridge and camp props
at several points in the animation. Keep actors and action markers outside this pass.
Changing the reduced motion preference immediately switches to or from the still art.
Reading the journal pauses the field. Scenery never advances the clock or writes a save.

## Playtest contract

The cross-lane implementation keeps the JRPG's rules and save model independent of its
React presentation. The two games share original artwork, character identities and the platform
save adapter. No data from the incremental campaign is imported.

Choose Wren or Kestrel. Scouting the abandoned camp opens the western route. Read two
different sets of tracks to learn the way through the tangled vines. The hidden forest
clearing must be invisible beforehand, even on a wide screen. The spring and sentry cut
away from the walking map. A fight should reward reading the sentry's stance. Observation
and learned Evocation give other ways past him. Defeat rewinds the world, supplies and
injuries while retaining learned skills and clues. The end of this chapter is the western gate.

Acceptance covers touch, keyboard, character consistency, saving and returning, gated maps,
all three sentry outcomes, old web saves remaining separate, offline startup and a signed
debug APK on Android.
