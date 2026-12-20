# Kestrel · Eight-way walk

![Kestrel walking north, northeast, east, southeast, south, southwest, west and northwest](../../art-previews/hollow/kestrel-walk.gif)

This standalone Godot 4.8 study plays eight directions of a walk painted in Aseprite over one animated 3D model. Use **R** to compare the final pixels against the matching live rig. The default game, the Android prototype and the map editor are separate projects.

## Run the study

Import `games/hollow/project.godot` into Godot and press F5. A fresh command-line checkout can import and run from the repository root with the following commands. Replace `godot` with the path to the Godot executable if needed.

```sh
godot --headless --path games/hollow --import
godot --path games/hollow
```

| Input | Result |
| --- | --- |
| Click a view, or press 1–8 | Enlarge that heading, clockwise from north |
| Left and right arrows | Rotate the view in 45° steps |
| Space | Pause or continue |
| R or the mode button in the header | Switch between Aseprite and the Blender rig without changing the pose |
| Comma and period | Step one pose backward or forward |
| Click the large view or press Escape | Return to the eight-way sheet |

## Reuse the character

- [Humanoid.blend](../../art-source/hollow/Humanoid.blend) contains the 25-bone armature and `Walk` action without Kestrel's geometry. Save a copy for another character. In **Rest Position**, align the mesh to the bones and bind it. Return to **Pose Position** to preview. Preserve the hierarchy, axis conventions and bone names. Different leg lengths require retuning the stride and checking the foot plant.
- [Kestrel.blend](../../art-source/hollow/Kestrel.blend) adds six skinned mesh groups. They use rigid weights for a cutout-like silhouette in 3D. Edit the `Palette` colour attribute for clothing and skin. `Grip.L`, `Grip.R` and `BackSlot` are attachment bones. The original Blender generation scripts are archived in the Text Editor for reference.
- [kestrel.glb](kestrel.glb) contains the renderable model, skin and one 0.8-second action. In Blender 4.5 LTS, export glTF Binary with +Y up, skinning, active vertex colours, all bones and sampled actions. Include frames 0–24 at 30 fps. Frame 24 closes the curve and equals pose 0. Play frames 0–23 to avoid a repeated frame.
- [Kestrel.aseprite](../../art-source/hollow/Kestrel.aseprite) is the editable source for the finished [game sheet](kestrel-walk.png). Each direction has a tag of 24 poses. The sheet has eight rows clockwise from north and 24 columns of 64 × 64 pixels. The projected origin is (32, 56) in each cell.

## Rendering and movement

In rig mode all eight views share the same model, clip and fixed orthographic camera. For readability the East and West profiles turn the head 31.5° toward the camera. The southern diagonals turn it 16°. Godot aligns the head to the pixel grid as one piece to keep the eyes and jaw steady as the body moves. The Blender walk itself faces forward.

Preserve the two-digit mesh prefixes when re-exporting. The face and hair (00 and 01) share a material. The scarf (02), tunic (03), legs (04) and arms (05) use separate surface IDs. The Compatibility renderer packs the ID into the high bits of blue in an intermediate viewport. The final shader restores the blue ramp, shades overlapping edges and selects one pigment per pixel using a 3 × 3 coverage test. The transparent sheet has hard edges and nearest-neighbour display. The stage shadows are contact marks for review. The model has no baked outdoor shadow.

The stride is in place. At 32 world pixels per unit, advance a future controller 26 world pixels per cycle. Drive the animation from actual distance travelled. A blocked step should advance neither the character nor the cycle. This project displays all headings for comparison and does not implement map travel.

## Edit the finished walk

The hidden **Godot reference** layer preserves the entire raw render. The locked **Body** layer holds the same walk with the head meshes hidden. **Cloth and leather** adjusts the colour ramps and folds. **Face and hair** contains directional pixel drawings placed at the projected head joint, with a slight delay in the fringe. **Light and shadow** finishes individual highlights. Toggle the reference alone to compare the original. Painting the cels leaves the 3D model unchanged.

Save the native document after editing. From the repository root, run the following with Aseprite on your path. Use a fresh output filename. The exporter checks tags, frame count, margins and timing before writing. Inspect the result, replace `games/hollow/kestrel-walk.png` with that PNG and reimport in Godot. Keep the existing import settings for transparency and nearest-neighbour sampling.

```sh
aseprite -b art-source/hollow/Kestrel.aseprite --script-param out=review.png --script art-source/hollow/export-walk.lua
```

When the rig changes, capture both source layers with the command below using a display driver. The empty destination receives `rig.png`, `body.png` and `head.csv`. Each CSV row gives the zero-based direction and pose followed by the head joint's X and Y in the 64-pixel cell. Use these to align the art in a working copy of the document. Recheck collars, cuffs and hair tips over the entire loop before exporting. The painted sheet stays independent of Blender reimports.

```sh
godot --path games/hollow --script res://paint_source.gd -- /absolute/path/to/empty-folder
```

## Verify and capture

```sh
godot --headless --path games/hollow --script res://verify.gd
godot --path games/hollow --resolution 1024x640 -- --capture /absolute/path/to/empty-folder
```

The first command verifies the rig, attachments, loop closure, foot contact, painted poses and preview controls. The second requires a display driver. It writes `walk00.png` through `walk23.png` and the transparent `kestrel.png` sheet. Capture rejects empty or clipped sprites. Use `--capture-rig` in place of `--capture` to export the same poses without the paint pass. The [sheet importer](../../art-source/hollow/sheet-to-aseprite.lua) can start a blank two-layer document from a new rig capture.

Build the review GIF from the finished capture directory.

```sh
ffmpeg -framerate 30 -i walk%02d.png -filter_complex "[0:v]split[a][b];[a]palettegen=reserve_transparent=0[p];[b][p]paletteuse=dither=none:diff_mode=rectangle" -loop 0 kestrel-walk.gif
```
