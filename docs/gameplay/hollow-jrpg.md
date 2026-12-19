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

Three 1536 × 1024 illustrations use a following camera. Author exits, clues and dialogue
in `src/jrpg/content.ts`. Trace traversable ground in `src/jrpg/ground.ts` with an outer
outline and interior cutouts for solid props. Stick, keyboard and tap paths must fit
the character’s footprint along the entire step. Keep the Lost Court on its own plate. No part should be visible from the Hollow.
Use `tests/hollow-jrpg.test.ts` to verify a changed path reaches the intended entrances.

Field heroes are 73 map units tall. `walking.ts` assembles twelve distance-driven
poses per facing from the original character art. The field and the two action scenes use the
same painted backgrounds at rest and in motion. `scenery.ts` marks the shorelines,
falls, fixed objects and foliage on each plate. `effects.ts` moves the original
leaves with a passing gust, carries foam downstream and lifts the painted flames
above their logs. `environment.ts` schedules a single frame at a time. The worker
decodes bundled art on demand and retains two plates for the trip back from a cut-in.
On WebViews without worker canvas support the same effects run at a lower rate.

When changing a plate, check the waterline, bridge and camp props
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
