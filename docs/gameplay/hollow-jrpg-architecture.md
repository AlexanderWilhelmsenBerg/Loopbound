# The Hollow · Engine and rendering architecture

**Proposed decision 01 · Standalone JRPG · Android first**

Start with **Godot 4, typed GDScript and a top-down 2D world**. Build one small room with placeholder shapes first. The first milestone is a working route through a solid world that remembers what the hero learned. The story, rules and art should survive the choice of renderer.

[Design brief](hollow-jrpg-design.md) · [Skill rules](hollow-jrpg-skills.md) · [Playtest plan](hollow-jrpg-delivery.md)

## What should decide the engine

Assume a small team, an offline Android game, desktop iteration, authored 2D maps and no requirement to run this edition inside BookWave. Weight iteration on walkable maps, reliable saves, phone performance and the ability to test rules without graphics. Each option can draw crisp pixels.

| Candidate | Where it fits | What would change the choice |
| --- | --- | --- |
| **Current TypeScript · Canvas · Capacitor** | The [prototype already runs on Android](https://github.com/AlexanderWilhelmsenBerg/Loopbound/pull/101) with touch, saves and encounters. Lowest porting cost. The team maintains its own field rendering and collision pipeline. | Keep it if the same room is as easy to author and test and meets the phone targets. |
| **Godot 4 · typed GDScript** | [2D layers](https://docs.godotengine.org/en/stable/tutorials/2d/using_tilemaps.html), reusable scenes, collision, lights and a [headless runner](https://docs.godotengine.org/en/stable/tutorials/editor/command_line_tutorial.html) suit a map-heavy JRPG. One language covers tools, rules and scenes. | Verify save recovery, frame pacing, touch and export on the target phones before adopting it. |
| **Unity · C#** | Strong alternative for a team fluent in C# or a project requiring an existing Unity integration. [Pixel Perfect Camera](https://docs.unity3d.com/6000.0/Documentation/Manual/urp/2d-pixelperfect-ref.html) and [2D lighting](https://docs.unity3d.com/6000.0/Documentation/Manual/urp/Lights-2D-intro.html) cover the same visual goals. | Prefer it if an essential SDK, the team’s C# workflow or an actual device test outweighs Godot’s simpler fit here. |
| **Defold · Lua** | Worth a trial for a tightly budgeted mobile build. It has [tile maps](https://defold.com/manuals/tilemap/) and a [scriptable renderer](https://defold.com/manuals/render/). | Compare on real hardware if download size, memory or startup becomes the constraint. Expect to design the JRPG content workflow. |
| **MonoGame · C#** | A [code-first framework](https://docs.monogame.net/articles/tutorials/building_2d_games/01_what_is_monogame/index.html) for teams that want ownership of the drawing and tooling. | Choose it only if building a custom runtime and editor pipeline is a project goal. |

Use [typed GDScript](https://docs.godotengine.org/en/stable/tutorials/scripting/gdscript/static_typing.html) throughout the first experiment. Godot’s [Android export guide](https://docs.godotengine.org/en/stable/tutorials/export/exporting_for_android.html) still marks C# Android support experimental. Keep the first build in one language. Profile on device before moving any hot path to native code. This recommendation is an engineering judgement. No cross-engine performance benchmark has been run.

## Two games, one body of story

Keep the incremental TypeScript game and its web and BookWave releases independent. The repository’s [Godot project](godot-authoring.md) is an authoring tool. Give the JRPG its own project root, for example `games/hollow/`, its own exports, tests and save namespace. Keep [the playable prototype](https://github.com/AlexanderWilhelmsenBerg/Loopbound/pull/101) available for comparison.

Share stable IDs, approved story text and test cases where their meanings agree. Import a small validated subset into each game. Each game owns its clock, balance and progression. Never require a running web app, a Node process or a second simulation on the phone.

## One owner of game state

Use a single application with a small rules core. A location, a cut-in and a menu are temporary views of the same journey.

```text
Touch / keys → input routing → field movement or a decision
                                   ↓
                            Journey session ← validated content
                                   ↓
                     query or resolve a game command
                                   ↓
                        state + ordered effects
                           ↙             ↘
                  save checkpoint      field / encounter / journal
```

| Boundary | Responsibility | Keep out |
| --- | --- | --- |
| Content | Stable IDs for sites, clues, skills and actions. Typed read-only definitions for prerequisites, costs, awards, effects and dialogue. Check references and reachability at import. | Live XP, dialogue state or inventory on shared resources |
| Rules | Plain typed objects. One query for hidden, blocked or available. One resolution for cost, outcome, XP, combat, deadline and rewind. | Scene nodes, wall time, animation callbacks, file access |
| Session | The sole owner of current state. Check the action, location and expected revision again at commit. Serialize saves and present results once. | A second copy of progress inside each scene |
| Field | A `CharacterBody2D`, a foot collider, interactable areas, authored obstacles and a camera. Both stick and tap movement use the same physical controller. | Assigning XP, teleporting to a tap target or opening a gate by hiding its artwork |
| Presentation | Separate field and battle views, a full-resolution HUD and journal. Play result events. Preserve the return position and facing. | Paying rewards at the end of an animation |
| Platform | Android pause/resume, safe areas, storage, audio lifecycle, export and signing. | Story decisions or balance |

**Example.** Reading the wet heel submits a study command. The rules check proximity, the clue, remaining time and whether this exercise was used. The committed result spends one minute, grants up to four Tracking XP and records the study. The field, journal and thorn wall all query that same state. A double tap carries a stale revision. Skipping the scene cannot earn a second reward.

**Time and storage.** Keep permanent knowledge, per-skill XP and journal history apart from the current loop’s clock, position, supplies, injuries, battle turn and used exercises. Count actual unblocked distance with a fractional remainder. Frame rate and art resolution must never change travel cost. Checkpoint important decisions before showing their result. Coalesce movement saves and flush on pause. Validate versioned plain data, keep a verified previous snapshot and test recovery. Save IDs and values, never node paths.

A new Android project needs an explicit migration path. A new package does not automatically see a Capacitor save. Test a signed upgrade with a reader for the old store, or provide a validated export and import if installing separately. Map old zones and sites to stable destination anchors. Transform old coordinates only with a verified mapping. Otherwise choose nearby walkable ground at the matching anchor. Restore a mid-duel save at the sentry with HP, turn and enemy state intact. If a matching encounter or anchor is missing, leave the source save untouched and report the incompatibility. Keep the old installation intact until that round trip works.

## What gives the game its 32-bit look

Treat “32-bit” as a brief for a richly shaded pixel JRPG. [Sabotage Studio describes a custom lighting pipeline for Sea of Stars](https://sabotagestudio.com/presskits/sea-of-stars/). Take the lesson about light, readable staging and depth. The dimensions below are original Loopbound proposals. Changing colour depth or applying a pixel filter cannot establish the scale.

**Choose one drawing grid before commissioning art.** The map can be larger than the camera. The camera defines what the player can read.

| First scale test | Art contract |
| --- | --- |
| Field | 640 × 360 reference view, 32 × 32 ground cells, 16 × 16 edge pieces. About 20 cells across a standard screen. Place unique landmarks freely on the pixel grid. |
| Hero | 52 visible pixels tall inside a 64 × 64 field frame. About 14% of the reference height. Keep one foot anchor for all eight directions. Test 18 × 10 as the footprint. |
| Sentry and props | Try a 60-pixel sentry. Block a trunk or rock at its base. Sort actors and props by foot position and draw crowns above them. |
| Battle | Draw a dedicated 80–88-pixel pose set for close-ups. Carry over proportions, hair, clothing, weapon hand and light direction. Reuse the character identity and action definitions. |
| Interface | Draw text, touch targets and journal at device resolution in the safe area. Use pixel borders and icons at integer scale. Keep the HUD outside the lighting pass. |

![Scale study with a 52-pixel hero on a 32-pixel grid. A wider phone adds 80 world pixels on either side.](hollow-field-scale.svg)

**Layer order, back to front**

```text
Distant trees and backdrop
  Ground tiles, path edges and unique painted landmarks
    Riverbed, flowing surface, foam and bank edges
      Ground shadows, tracks and small plants
        Actors, rocks and trunk bases sorted by their feet
          Branches, canopy, foreground and local effects
            World light and colour treatment
              Native-resolution HUD and journal
```

Use repeatable tiles to build a route, then break repetition with bespoke bends, exposed roots and landmarks. Attach collision and interaction data to the same placed objects. Animate small clusters on fixed roots. Keep the water bed visible beneath the current. Give fire its own drawn poses and a small light. Establish clear light, midtone and shadow groups first. Reserve the strongest contrast for faces, hands, clues and walkable edges. Use coloured shadow edges and gaps in the lit outline.

### Pixel presentation on a phone

Render the world to a low-resolution [SubViewport](https://docs.godotengine.org/en/stable/tutorials/rendering/viewports.html). Use lossless art, nearest sampling and [integer scaling](https://docs.godotengine.org/en/stable/tutorials/rendering/multiple_resolutions.html). Keep simulation coordinates precise. Round the final camera-relative drawing position once. Route touch through the inverse display transform after UI input has been consumed.

| Landscape display | World pixels | Scale | Hero on display |
| --- | --- | --- | --- |
| 1280 × 720 | 640 × 360 | 2× | 104 px |
| 1920 × 1080 | 640 × 360 | 3× | 156 px |
| 2400 × 1080 | 800 × 360 | 3× | 156 px |
| 2560 × 1440 | 640 × 360 | 4× | 208 px |

On wider phones, reveal more scenery to the sides. Keep encounters, discovery range and collision independent of the visible width. Stage essential action within the central safe composition. The table uses a custom viewport size. Test the largest integer scale that preserves at least 576 × 324 visible world pixels on landscape phones, then divide the available physical dimensions by that scale and round down. Centre any leftover pixel strips. Lock the scale during transient OS overlays. Below the minimum, use a dedicated layout or flag the device as unsupported for this trial.

For example, a first experiment rounded the height ratio to the nearest integer. It jumped from 2× to 3× between 1600 × 899 and 1600 × 900. With the minimum view above, both stay at 2×. This also means a wider range of visible heights. Measure hero legibility before finalising the rule. Never stretch a sprite along one axis.

## How to accept or reject the choice

Run the room test against the current TypeScript build as a control. On the same handset, log time to add a new obstacle and gated clue, build time, memory, frame-time spikes and save failures. Estimate porting and maintenance work separately. Stay with the existing game if the Godot trial provides no meaningful authoring or runtime advantage.

1. **Headless rules.** Replay both clue orders, deliberate training, a rejected duplicate, the dusk boundary and rewind. Verify that high skill alone cannot reveal the passage.
2. **One room in grey blocks.** Add a rock, spring, fork, wall and one transition. Check eight directions and tap routes against the same obstacles. Verify the clock stops on blocked steps. Run the same interaction through a field and a skippable scene.
3. **Android first.** Automate a test APK with pinned editor and export templates. Test a narrow and a wide device, repeat suspension during a save, verify recovery and log frame times and memory. Start with the [Compatibility renderer](https://docs.godotengine.org/en/stable/tutorials/rendering/renderers.html) and compare Mobile if the lighting or frame budget requires it. Target a steady 60 fps during a ten-minute walk on an agreed baseline handset. Measure long frames as well as averages.
4. **One finished art sample.** Dress the same room and one battle pose. Check a stationary screenshot, a slow diagonal pan, a shadow crossing and a torch at phone size. If the hero is lost in the background, fix the scale or values before ordering more frames. Expand only after the room reads clearly in motion.

**Evidence so far.** A temporary desktop Godot 4.8 headless experiment reproduced the 8- and 12-minute Tracking examples excluding travel, checked rewind and duplicate handling, and stopped an 18 × 10 foot collider against a 32 × 32 block. Short physics steps settled more accurately than a single long move. Display calculations above are arithmetic checks. Rendering, Android performance, persistence across process death and the migration still need device tests.
