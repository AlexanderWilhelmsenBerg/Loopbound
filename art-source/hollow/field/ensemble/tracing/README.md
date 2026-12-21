# Kestrel and Wren in the field camera

Open [Lead-Trace.blend](Lead-Trace.blend) in Blender 4.5 LTS. It opens on the rebuilt, skinned models alone. [Watch all eight headings](../../../../../art-previews/hollow/field/ensemble/tracing/lead-trace.mp4) or compare the [model render](../../../../../art-previews/hollow/field/ensemble/tracing/models.png) with the [overlaid sprites](../../../../../art-previews/hollow/field/ensemble/tracing/registration.png). Everything needed for posing is packed in the file. No add-on or Python startup script is required.

1. Use the selected **00 • VIEW** object. In **Object Properties → Custom Properties**, change **Overlay** from 0 for the textured mesh alone to 1 for full sprite opacity. The default is 0. Silhouettes outside the opaque pixels remain visible at 1.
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

## How the models are traced

[extract.lua](../extract.lua) registers frame 43 of each of the eight headings from the two Aseprite masters. Inspect the source profiles for [Kestrel](../Kestrel-profiles.png) and [Wren](../Wren-profiles.png). Rows separate the head, body, garment details and braid. The 132-frame plates remain independent of these modelling inputs.

[profiles.py](../profiles.py) starts with the bare Humanoid. Each outline constrains depth in a common 3D volume. The script reconciles the three tightest distances, converts the result to closed quad surfaces, separates limbs at their sockets, and shapes the hair tips and brow. The rear and side plait contours define Wren's braid. The wind tails follow the scarf chain. Inverting the weighted contact pose puts each surface into armature rest space. Kestrel has seven skinned parts and Wren has eight.

The **Directional paint** modifiers choose the head, tunic and boot colours for each heading. They read the stored **Guide position** in contact space. Colours stay attached to the moving vertices. The sleeves, braid and tails have their own wraps. Changing **Overlay** controls only the reference. To inspect the sculpt from another angle, switch Solid shading to Single colour and orbit. For free rotation with fixed paint, disable the directional modifiers or open the [ensemble file](../Bellhollow.blend). The free-orbit wrap has visible texture seams. The field views give the clearest result.

The original drawings mirror a few details. Wren's braid stays attached to one side in 3D, so her shoulder hides it in some views. Hair tips, straps, scarf tails and separated limbs can extend past the painted edge.

## Rebuild and check

Use an empty output folder. From the repository root, with Blender available on the path, run the following in Bash.

```sh
base="$PWD/art-source/hollow/field/ensemble"
tools="$base/tracing"
out="$(mktemp -d)"
aseprite -b --script-param root="$base" --script-param out="$out" --script "$base/extract.lua"
cp "$base/profiles.py" "$base/sculpt.py" "$out/"
blender -b "$base/../../Humanoid.blend" --python-exit-code 1 --python "$out/sculpt.py" -- "$out"
blender -b "$out/Bellhollow.blend" --python-exit-code 1 --python "$tools/trace.py" -- "$PWD" "$out"
blender -b "$out/Lead-Trace.blend" --python-exit-code 1 --python "$tools/check.py" -- --silhouettes
blender -b "$out/Lead-Trace.blend" --python-exit-code 1 --python "$tools/review.py" -- "$out/review" --movie
ffmpeg -framerate 30 -i "$out/review/frames/%04d.png" -c:v libx264 -crf 15 -pix_fmt yuv420p -movflags +faststart "$out/lead-trace.mp4"
```

The checker verifies closed surfaces, weights, all eight clip boundaries, the shared actions, 2,112 packed sprite cells and the render and viewport coordinates. The optional `--silhouettes` pass needs an EEVEE-capable device. It hides both reference objects and measures silhouette intersection over union for six poses in each of the eight directions. The motion preview uses zero overlay throughout.
