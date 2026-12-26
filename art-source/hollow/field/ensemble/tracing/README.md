# Kestrel and Wren from four elevations

Open [Four-Views.blend](../Four-Views.blend) in Blender 4.5 LTS. The scene selector in the top bar switches between **Kestrel** and **Wren**. Each scene contains its own model, armature, four drawings, four editable outline curves and four aligned orthographic cameras. All the drawing data is packed. No startup scripts are needed.

[Inspect Kestrel](../../../../../art-previews/hollow/field/ensemble/tracing/Kestrel.png) · [Inspect Wren](../../../../../art-previews/hollow/field/ensemble/tracing/Wren.png) · [Turn and walk](../../../../../art-previews/hollow/field/ensemble/tracing/lead-trace.mp4) · [Clay render](../../../../../art-previews/hollow/field/ensemble/tracing/relief.png)

## Inspect the trace

1. Use Numpad 1 for the front, Ctrl 1 for the back, 3 for the right and Ctrl 3 for the left. The same commands are in **View → Viewpoint**. With overlays enabled the corresponding drawing appears behind the character. Alt Z toggles X-ray. Orbit away from the axes to inspect the model alone.
2. In the Outliner, hide **01 Registered drawings** for a clear silhouette. To edit a traced outline, enable the monitor on **02 Traced edges**, isolate the matching direction, select the curve and press Tab. The curves are guides. Editing a curve does not automatically change the finished topology.
3. Use Solid shading and choose **Single** under Colour to inspect the jaw, lids, fringe, locks, braid, scarf, straps, boots and folds without dye. Turn on the eye beside **Humanoid** for the skeleton. The fitting pose is frame 0. Wren has a separate fitting action to hold her bag. The exported motions keep their own arm swings.
4. Save hand edits as a separate file. The ensemble, field comparison and GLBs are generated from the same cross sections as this study. A change in one saved Blender file does not propagate to the others.

## Drawing register

The original [turnaround](../turns.png) contains a near-front, a right-facing profile, a rear three-quarter and a back drawing for each lead. The left camera sees the right-facing drawing. The other profile mirrors that drawing. The third column is useful for depth checks and is not an orthogonal side. The cutouts use the following origins in source pixels.

| Character | Front X | Profile X | Back X | Sole Y | Pixels per Blender unit |
| --- | ---: | ---: | ---: | ---: | ---: |
| Kestrel | 277 | 600 | 1282 | 456 | 252 |
| Wren | 264 | 599 | 1276 | 978 | 274 |

[stands.py](../stands.py) positions each plane relative to its heel mark and traces the ink boundary. [profiles.py](../profiles.py) contains the hand-plotted cross sections in the same coordinate system. The paired limits determine both width and depth. Tapered sweeps form the hair and cloth. The mesh builder inverts the common contact transforms to bind the surfaces to 36 joints. The only character modifier is the armature. Mesh colours are stored on vertices and remain fixed as the camera turns.

The drawings take liberties with visibility. Kestrel's scarf points left in both the front and rear drawings. The actual scarf stays on one shoulder. Likewise Wren's flower, braid and bag stay on their physical sides. Eyes appear narrower at a true 90° profile. The dress and hair are weighted to the joints without cloth simulation.

## Compare against the moving field sprites

Open [Lead-Trace.blend](Lead-Trace.blend) in Blender 4.5 LTS. It opens on the rebuilt, skinned models alone. [Watch the continuous turn and stride](../../../../../art-previews/hollow/field/ensemble/tracing/lead-trace.mp4) or compare the [model render](../../../../../art-previews/hollow/field/ensemble/tracing/models.png) with the [overlaid sprites](../../../../../art-previews/hollow/field/ensemble/tracing/registration.png). Everything needed for posing is packed in the file. No add-on or Python startup script is required.

1. Use the selected **00 • VIEW** object. In **Object Properties → Custom Properties**, change **Overlay** from 0 for the coloured mesh alone to 1 for full sprite opacity. The default is 0. Silhouettes outside the opaque pixels remain visible at 1.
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

The moving sprites use a separate, pitched camera and gathered stance. Their silhouettes diverge from these upright turnaround drawings. The optional field comparison reports overlap against the moving cels. The orthographic checks in check-stands.py assess the four drawing views directly.

## Rebuild and verify

Run in Bash from the repository root with Blender 4.5 LTS and FFmpeg available. The scene generator loads only the bare skeleton and shared actions. The overlay file also needs the game's two original sprite sheets.

```sh
base="$PWD/art-source/hollow/field/ensemble"
tools="$base/tracing"
rig="$base/../../Humanoid.blend"
out="$(mktemp -d)"
blender --factory-startup -b --python-exit-code 1 --python "$base/stands.py" -- "$rig" "$out"
blender --disable-autoexec -b "$out/Four-Views.blend" --python-exit-code 1 --python "$base/check-stands.py" -- "$out/views"
for name in Kestrel Wren
do
  ffmpeg -i "$out/views/$name-drawing-%d.png" -i "$out/views/$name-form-%d.png" -f lavfi -i "color=c=0x223445:s=328x490:r=25:d=0.16" -filter_complex "[2:v][1:v]overlay=shortest=1:format=rgb[model];[0:v][model]vstack,tile=4x1" -frames:v 1 "$out/views/$name.png"
done
blender -b "$rig" --python-exit-code 1 --python "$base/sculpt.py" -- "$out"
blender -b "$out/Bellhollow.blend" --python-exit-code 1 --python "$tools/trace.py" -- "$PWD" "$out"
blender --disable-autoexec -b "$out/Lead-Trace.blend" --python-exit-code 1 --python "$tools/check.py" -- --silhouettes
blender --disable-autoexec -b "$out/Lead-Trace.blend" --python-exit-code 1 --python "$tools/review.py" -- "$out/review" --movie
ffmpeg -framerate 30 -i "$out/review/frames/%04d.png" -c:v libx264 -crf 15 -pix_fmt yuv420p -movflags +faststart "$out/lead-trace.mp4"
```

The checks reopen the saved projects, verify the camera register, topology, armatures, weights, action timing and all 2,112 packed reference cells. The rendered tests require a Blender display device. The motion preview removes the reference planes and angle drivers before recording the continuous turn.
