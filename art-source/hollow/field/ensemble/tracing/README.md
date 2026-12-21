# Kestrel and Wren in the field camera

Open [Lead-Trace.blend](Lead-Trace.blend) in Blender 4.5 LTS. Both weighted figures are in the same orthographic camera, with the actual field sprites in front. Everything needed for posing is packed in the file. No add-on or Python startup script is required.

1. Use the selected **00 • VIEW** object. In **Object Properties → Custom Properties**, change **Overlay** from 0 for bare geometry to 1 for full sprite opacity. The default is 0.48. Silhouettes outside the opaque pixels remain visible at 1.
2. Change **Heading** to turn both models and change both reference cells. The eight values are 0 north, 1 northeast, 2 east, 3 southeast, 4 south, 5 southwest, 6 west and 7 northwest.
3. Scrub frames 1–132. Frame 43 is standing with feet together. Use the timeline markers to find a transition. Numpad 0 returns to the field camera after orbiting. Use Solid shading for the editable camera foreground, or F12 for the nearest-neighbour render. Keep viewport overlays enabled.
4. In the Outliner, turn on the eye beside the desired **Humanoid** to see its armature. Select it and enter Pose Mode. To adjust a motion, pick a strip in the NLA editor and press Tab. The two rigs share the eight actions. Make the action single-user for changes specific to just one lead.
5. Save edits under a separate filename. The two original overworld sheets, supporting cast, story and Godot scenes remain unchanged. The study is for animation and mesh editing. The game keeps using its painted sprites.

| Frames | Motion |
| --- | --- |
| 1–24 | Walk |
| 25–42 | Run |
| 43–54 | Walk start |
| 55–69 / 70–84 | Walk stop on left / right foot |
| 85–96 | Run start |
| 97–114 / 115–132 | Run stop on left / right foot |

## How registration works

Each 64 × 64 cell uses (32, 56) as its foot origin. Both subjects use the game's 22° pitch and 32 pixels per Blender unit. Each strip stops one sample before its closing key so Blender cannot show the previous clip’s ending instead of a new contact. The visible sprite and F12 render gate use the same pose and direction.

The models retain their 36-bone rigs. The tracing pass changes the face volume, hair sweep, bracers, hems, boots, scarf and cape. Wren's braid uses the crest channel and her cape uses the scarf chain. Her flower and braid have a **Near temple** shape key to follow the mirrored drawings. A separate head constraint handles the stylised profile angles. Remaining differences are easiest to see around the hair tips, the scarf and the braid during faster poses. The painted sprites shift some features independently across directions, so a single solid mesh cannot follow every pixel from every angle.

## Rebuild and check

Use an empty output folder. From the repository root, with Blender available on the path, run the following in Bash.

```sh
base="$PWD/art-source/hollow/field/ensemble"
tools="$base/tracing"
out="$(mktemp -d)"
blender -b "$base/Bellhollow.blend" --python-exit-code 1 --python "$tools/trace.py" -- "$PWD" "$out"
blender -b "$out/Lead-Trace.blend" --python-exit-code 1 --python "$tools/check.py"
blender -b "$out/Lead-Trace.blend" --python-exit-code 1 --python "$tools/review.py" -- "$out/review" --movie
ffmpeg -framerate 30 -i "$out/review/frames/%04d.png" -c:v libx264 -crf 15 -pix_fmt yuv420p -movflags +faststart "$out/lead-trace.mp4"
```

The checker reopens the saved file and verifies rig weights, the clip boundaries, source action channels, 2,112 packed sprite cells and the matching render UVs. The optional [motion preview](../../../../../art-previews/hollow/field/ensemble/tracing/lead-trace.mp4) fades the references over the solid figures during a walk, run and both foot stops.
