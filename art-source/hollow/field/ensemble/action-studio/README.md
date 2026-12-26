# Kestrel and Wren · field actions

[Open the Godot scene](../../../../../games/hollow/action_studio/studio.tscn) · [Watch the showcase](../../../../../art-previews/hollow/field/ensemble/action-studio/film.mp4) · [Inspect all eight views](../../../../../art-previews/hollow/field/ensemble/action-studio/turns.mp4)

![Kestrel and Wren meditating on the Hollow bridge](../../../../../art-previews/hollow/field/ensemble/action-studio/studio.png)

The studio uses the actual field portraits and clothes on two independent timelines. Blender supplies the movement. Aseprite owns the final pixels. Godot composites the spells around each sprite. This is a standalone art and animation scene. It leaves field controls, the book, spells in the simulation, skill gains, combat, routes and save data unchanged.

## Play the studio

Run from the repository root in Godot 4.8. Use F6 on the studio scene in the editor or run these commands.

```sh
godot --headless --path games/hollow --import
godot --path games/hollow --resolution 1024x640 res://action_studio/studio.tscn
```

- Choose an action with the first menu or Up and Down. Turn with Left and Right. Space pauses both actors and the effects.
- **Follow action** supplies the matching spell. Choose **None** to inspect a clean pose. Pick a school explicitly to keep its effect and variant when changing actions. Try Write with Gate or Life with Spiral.
- Drag hue, size and intensity. R restores these three values. Size scales the effect around its anchor and leaves the sprite and the shot distance unchanged.
- The direction reel plays each cycle once per view, clockwise from north. The showcase ends with two combinations.

| Action | Body | Independent effect |
| --- | --- | --- |
| Walk, Run | Existing field cels, 24 or 18 frames at 30 fps | Optional |
| Sneak | Lower hips, bent knees, shortened arm swing, 16 frames at 10 fps | Optional |
| Write | Open journal, travelling nib, feather and new ink strokes | Optional |
| Mana Control | Seated, closed eyes, folded legs and hands together | Blue spirals and motes |
| Glyphs | Raised tracing hand | Green Ward, Thorn, Gate or Star drawn stroke by stroke |
| Evocation | Gather, extend, release, recoil | Fireball, Sparks, Firebolt, Flame, Torrent, Storm or Sunspear |
| Life | Closed eyes and arms out, hovering above a grounded shadow | Green ribbons and rising leaves |
| Magitek | Hands working at alternating heights | Turning brass gear |
| Mana Fusion | Hands draw together | Two currents meet and send out a ring |
| Transmutation | Hands shape a suspended object | Fragments gather into a faceted crystal |

Write and all seven casting actions have 16 cels at 12 fps. Spell cycles last 4/3 seconds even over other gaits. The glyphs and projectile variants are visual studies. They do not create skills, unlock spells or apply damage.

## Reuse a character

```gdscript
const Actor := preload("res://action_studio/actor.gd")

func spawn_lead() -> Node2D:
    var lead := Actor.new()
    lead.person = 1  # Kestrel 0, Wren 1
    lead.heading = 3  # N, NE, E, SE, S, SW, W, NW
    lead.pose = "Evocation"
    add_child(lead)
    var shot := lead.add_spell("Evocation", 1)  # Sparks
    var aura := lead.add_spell("ManaControl")
    aura.hue_degrees = 25
    aura.aura_scale = 1.3
    aura.intensity = 0.65
    return lead
```

The origin is the footprint. `lead.body` and `lead.shadow` have independent visibility. Each spell is a node with its own back and front passes. Toggle `shot.visible` or call `lead.clear_spells()`. For a shared clock, set `lead.playing = false` and call `lead.seek(seconds)` after any changes. Time is absolute. The casting hand tracks the current cel until the shot leaves on frame 7, then the projectile uses the release socket during recoil. Life's vertical offset belongs to the action so it also works with other effects.

## Author and export

The binary sources here open directly in Blender 4.5 and Aseprite 1.3. The armatures are hidden for a clear mesh view. Reveal **Kestrel motion** or **Wren motion** in the Outliner to edit. Both use the same 36-bone setup. Select the same action on both when comparing. The default is Glyphs at 12 fps. The first 16 frames play the loop. Key 16 closes it. Use 10 fps for Sneak or 30 fps for the original movement, with Walk ending at 23 and Run at 17.

Each Aseprite master contains 1,488 tagged 64 × 64 cels. The portrait, scarf, sleeves, boots, braid, book and quill can be touched up on separate layers. Keep the final **Hand socket** layer hidden and its single magenta pixel aligned to the palm. Keep all tags and frame order intact. Update Walk and Run in the original ensemble masters if needed. The exporter compares those pixels to the originals and shares their existing runtime atlases.

To export **existing Aseprite edits**, run these in a shell at the repository root. Set the executable names to match the installation. Wait for Aseprite to finish and check for `paint.ok` in the fresh scratch folder.

```sh
art="$PWD/art-source/hollow/field/ensemble"
src="$art/action-studio"
dst="$PWD/games/hollow/action_studio"
work="$(mktemp -d)"
cp "$src"/*-actions.aseprite "$work/"
aseprite -b --script-param mode=export --script-param dir="$work" --script-param refs="$art" --script-param dst="$dst" --script "$src/paint_actions.lua"
test -f "$work/paint.ok"
```

To **regenerate** from a changed rig, use a fresh folder. Generation repaints the scratch files. Review any manual Aseprite work before replacing the checked-in masters.

```sh
work="$(mktemp -d)"
blender -b "$src/Action-Library.blend" --python-exit-code 1 --python "$src/pose_library.py" -- "$work"
aseprite -b --script-param dir="$work" --script-param refs="$art" --script-param dst="$dst" --script "$src/paint_actions.lua"
test -f "$work/paint.ok"
```

To rebuild the **Blender library itself** from the shared skeleton and cast, use this Blender command in place of the projection command above.

```sh
blender -b "$PWD/art-source/hollow/Humanoid.blend" --python-exit-code 1 --python "$src/pose_library.py" -- "$art/Bellhollow.blend" "$work"
```

The projector records Kestrel's shared skeleton from eight angles at the field camera pitch. It verifies the closing keys before writing `joints.json`. The Lua pass inks projected limbs and reuses the field art. It adjusts the book, hand reach, seated silhouette and eyes at sprite size. Only the two transparent action sheets and hand tables go into the Godot project. The 144 new frames per direction occupy 24 columns of eight-view rows. The scripts use the field pivot (32, 56).

## Verify and record

```sh
godot --headless --path games/hollow --import
godot --headless --path games/hollow --script res://action_studio/verify.gd
godot --path games/hollow --resolution 1024x640 --fixed-fps 30 --script res://action_studio/capture.gd -- "$work" stills
godot --path games/hollow --resolution 1024x640 --fixed-fps 30 --script res://action_studio/capture.gd -- "$work" film
ffmpeg -framerate 30 -i "$work/film/%04d.png" -c:v libx264 -preset veryfast -crf 14 -pix_fmt yuv420p -movflags +faststart "$work/film.mp4"
```

Substitute `turns` for `film` in the last two commands for the full direction review. Recording requires a display driver. The automated checks cover both atlases, every cel and hand anchor, motion in every direction, looping, spell combinations, projectile framing and the floating body offset.
