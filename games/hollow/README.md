# Kestrel · Eight-way walk and run

![Kestrel starting, walking, running and braking in eight directions](../../art-previews/hollow/kestrel-walk.gif)

This standalone Godot 4.8 study alternates between walking and running in eight directions. It starts on the Aseprite finish over a shared 3D skeleton. Use **R** to compare the final pixels against the matching live rig. The default game, the Android prototype and the map editor are separate projects.

## Run the study

Import `games/hollow/project.godot` into Godot and press F5. A fresh command-line checkout can import and run from the repository root with the following commands. Replace `godot` with the path to the Godot executable if needed.

```sh
godot --headless --path games/hollow --import
godot --path games/hollow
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
- [Kestrel.aseprite](../../art-source/hollow/Kestrel.aseprite) is the editable source for the finished [game sheet](kestrel-walk.png). Each direction has eight tags. The atlas packs 132 poses per heading into 22 columns and six bands of eight rows clockwise from north. The projected origin is (32, 56) in each 64 × 64 cell. See [motion.gd](motion.gd) for the frame order and cell addresses.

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

The study plays in place. At 32 pixels per world unit, a future movement controller can compensate for the planted foot using the curves checked in [verify.gd](verify.gd). For the first 12 frames of a start, advance by a cumulative `d * (frame / 12)^p` pixels. For a stop use `d * (1 - (1 - frame / 12)^p)` and hold after frame 12. Walking uses d = 6.5 and p = 2. Running uses d = 7.5 and p = 4. Collision and travel belong to the map controller.

## Edit the painted clips

In [Kestrel.aseprite](../../art-source/hollow/Kestrel.aseprite), **Godot reference** is the hidden raw render. **Body** captures the animated costume with the head hidden. **Cloth and leather**, **Face and hair** and **Light and shadow** hold the finishing pass. Save manual edits in the native document and export to a fresh filename. The exporter checks timing, tags and clear edges.

```sh
aseprite -b art-source/hollow/Kestrel.aseprite --script-param out=review.png --script art-source/hollow/export-walk.lua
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
godot --path games/hollow --resolution 1024x640 -- --capture /absolute/path/to/empty-folder
```

The first command checks poses, seam continuity, foot contact, release timing, secondary motion, atlas bounds and controls. The second requires a display driver. It writes the full `kestrel.png` atlas and 191 frames of automatic playback. Use `--capture-rig` to export the live model. From the capture directory, build the preview GIF with the following command.

```sh
ffmpeg -framerate 30 -i motion%03d.png -filter_complex "[0:v]split[a][b];[a]palettegen=reserve_transparent=0[p];[b][p]paletteuse=dither=none:diff_mode=rectangle" -loop 0 kestrel-walk.gif
```
