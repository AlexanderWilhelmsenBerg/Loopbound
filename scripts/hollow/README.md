# The Hollow playtest pipeline

Open [The Hollow • Godot APK](https://github.com/AlexanderWilhelmsenBerg/Loopbound/actions/workflows/hollow-godot-apk.yml) and choose a successful run. Sign in to download **Loopbound-Hollow-Godot.apk**. The review download includes **Hollow.mp4**, **Gallery.png**, six original stills, six difference images, the comparison report and Godot logs. Both downloads last 30 days. The Android evidence lasts seven days. The unsigned and candidate packages are temporary handoffs between jobs.

The [workflow](../../.github/workflows/hollow-godot-apk.yml) runs on relevant pushes to `codex/hollow-field` and `main`. Manual dispatch becomes available once the workflow is on the default branch. The incremental web game and BookWave use their own workflows.

## Godot add-ons

Run `node scripts/hollow/plugins.mjs` before the first import in a new checkout. The installer requires curl and tar, verifies the pinned archives and installs the three editor add-ons locally. The [authoring guide](../../games/hollow/README.md#editing-quests) describes the supported Questify graphs, Pandora skill fields and Dialogic timeline. On the disposable runner the editor uses only their export hooks. The authoring suite runs all three runtimes. The Android export checks the graphs and timeline, then decompresses the packaged skill database and compares it to the source.

## Review a change

1. The build caches only downloaded Godot archives. It verifies both checksums on every run, including cache hits. It regenerates the roadfolk sheet, checks the art manifest and checks quest coverage and Bellhollow layout.
2. Godot imports the project. The [placement check](../../games/hollow/asset-placement.md#what-stops-an-apk-build) replays the district brush and compares the committed masks, scenery, buildings and story pins. Look in `review/logs/placement.log` for the offending map, asset and coordinates. Godot runs ten headless suites and renders the architecture, world, lighting and water suites under Xvfb with Mesa. The tour drives the real field camera at 15 fps, with a fixed clock for each shot. Movie Maker and FFmpeg produce a short silent preview.
3. Pixelmatch compares 640 × 360 frames with [reviewed references](reference). Each view has a limit in the report. Character and market views allow 0.12% changed pixels. The spring allows 1.25% to account for differences in water rendering. Inspect the red difference pixels, animation and sprite details even when a view passes. Driver noise and antialiasing can change a few pixels. The comparison cannot judge whether an intentional change looks better.
4. If a change is intentional, replace only the affected PNGs in `scripts/hollow/reference` with the reviewed frames from the run. Include the change in the same PR. CI never rewrites references.
5. The signing job checks the certificate fingerprint. A clean Android emulator starts a new game, picks a hero, walks using the touch pad, backgrounds the app, installs the update and selects Continue. It checks the screen against the position after walking. When a retained earlier successful build is available it verifies the earlier package, version and certificate and starts with that build. The first run or an expired predecessor uses a same-version reinstall. Check the run summary for the mode.

For a Linux replay use Node 22.23.2, Godot 4.8, Xvfb, Mesa, xauth, FFmpeg and a clean checkout. Run from the repository root.

```sh
node scripts/hollow/plugins.mjs
npm ci --prefix scripts/hollow --ignore-scripts --no-audit --no-fund
export RUNNER_TEMP="$(mktemp -d)"
export GITHUB_STEP_SUMMARY="$RUNNER_TEMP/checks.md"
export LIBGL_ALWAYS_SOFTWARE=true
xvfb-run -a -s "-screen 0 1440x900x24" bash scripts/hollow/verify.sh
```

## Export edited characters

With the Node dependencies installed, set `BLENDER` and `ASEPRITE` to Blender 4.5 and Aseprite 1.3 executable paths if they are outside PATH.

```sh
node scripts/hollow/art.mjs export
node scripts/hollow/art.mjs check
```

The first command projects all 11 actions in eight directions into a fresh scratch directory. It exports the existing, hand-painted Kestrel and Wren masters, hand anchors, interaction frames and roadfolk. It checks the output against the committed art. The second command runs the hosted checks without needing a licensed editor.

To adopt intentional art edits, run `node scripts/hollow/art.mjs update` after reviewing the scratch output. Review and commit the masters, changed runtime assets and `exports.json`. The manifest tracks the source files and decoded PNG pixels so different PNG compression is harmless. The artist still decides how a changed rig affects the [hand-painted poses](../../art-source/hollow/field/ensemble/action-studio/README.md). The tool never paints over those masters. The forest, map and water exporters remain in the [field guide](../../games/hollow/README.md).

## Signing and saves

The application ID stays `com.loopbound.hollow.godot`. The build sets the Android version code to the workflow run number and the display version to `0.1.<run number>`. Keep this workflow's numbering history when moving or renaming it. Rerunning a job retains its number. Android can update an installation signed by the same key. Uninstalling an older temporary-key build erases its local progress.

Restrict the GitHub environment `hollow-playtest` to branches `main` and `codex/hollow-field`. Keep write access to these branches limited to trusted maintainers. Only the signing job uses the environment, with no repository checkout. It requires the base64 PKCS#12 store in `HOLLOW_STORE_BASE64`, its password in `HOLLOW_STORE_PASS`, alias `hollow`, and the public lowercase SHA-256 certificate digest without separators in `HOLLOW_CERT_SHA256` as an environment variable. Keep a separate secure recovery copy. Never commit key material. Missing or mismatched credentials stop signing. Never generate a replacement key to fix a failed build.

## Optional Firebase delivery

Delivery is off by default. Register the Android application under the same package ID. Create an authorized tester group and a dedicated service account with the Firebase App Distribution Admin role on that project. Use [Google Workload Identity Federation](https://github.com/google-github-actions/auth#setting-up-workload-identity-federation) for GitHub, restricting the provider and IAM binding to this repository, workflow and allowed branch refs. Do not upload a service account key.

Set the following GitHub repository variables.

| Variable | Value |
| --- | --- |
| `HOLLOW_FIREBASE_PROVIDER` | Full workload identity provider resource name |
| `HOLLOW_FIREBASE_ACCOUNT` | Dedicated service account email |
| `HOLLOW_FIREBASE_APP_ID` | Registered Firebase Android app ID |
| `HOLLOW_FIREBASE_GROUP` | Authorized tester group alias |
| `HOLLOW_FIREBASE_ENABLED` | Set to `true` only after authorizing tester notifications |

The [Firebase CLI](https://firebase.google.com/docs/app-distribution/android/distribute-cli) distributes the tested candidate with the version, commit and run link. Set the enable variable to `false` to stop distribution. A delivery failure leaves the signed GitHub download available.
