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
Author exits, clues and dialogue in `src/jrpg/content.ts`. The outer outlines in
`src/jrpg/ground.ts` guide both the terrain drawing and the walkable footprint.
Interior cutouts keep the hero off solid props. When moving a prop, move its cutout
and any interaction point with it. Stick, keyboard and tap paths must fit the
character’s footprint along the entire step.

### Editing the maps

- Start in `src/jrpg/maps/draw.ts`. It paints the ground, forest and water, keeps
  the trail clear and then adds landmarks from `hollow.ts`, `watch.ts` or
  `ruins.ts`. Each pass uses seeded variation, so a reload preserves the layout.
- Change the palettes, strokes and shapes in `woods.ts`, `stone.ts`, `land.ts`
  and `water.ts`. Each brush stroke records its visible colour and material.
  Use `LEAVES` for wind, `POOL` for ripples, `CURRENT` for flowing water and
  `FALL` for falling water. Use zero for fixed surfaces. The last stroke wins,
  including when a stone or bridge covers water. `landmarks.ts` shares positions
  with the spark and splash effects.
- `npm run jrpg:dev` and `npm run jrpg:build` run `jrpg/generate.ts` automatically.
  The ignored PNGs in `jrpg/generated/` store the art above the material data.
  The phone loads the finished fields offline. The title, portraits, actors,
  sentry scene and spring close-up retain their existing artwork.

Field heroes are 73 map units tall. `walking.ts` assembles twelve distance-driven
poses per facing. `scenery.ts` reads each field's materials and selects areas of
the painted close-ups. `effects.ts` bends leaves, carries foam downstream and
lifts flames above their logs. `environment.ts` schedules one frame at a time.
The worker retains the last two scenes for quick returns from a cut-in. WebViews
without worker canvases use the same effects at a lower rate.

Run `npm test -- tests/hollow-jrpg.test.ts` to check route access, material
placement and dry paths. Run `npm run jrpg:test` to exercise the production
renderer. Check the waterline, bridge and camp props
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
