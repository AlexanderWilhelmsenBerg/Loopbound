# Kestrel and Wren on the Hollow bridge

[Play the Godot recording](../../../../../art-previews/hollow/field/ensemble/pixel-walk/walk-comparison.mp4) · [Compare the eight headings](../../../../../art-previews/hollow/field/ensemble/pixel-walk/angles.png) · [Kestrel sheet](../../../../../art-previews/hollow/field/ensemble/pixel-walk/Kestrel-pixel.png) · [Wren sheet](../../../../../art-previews/hollow/field/ensemble/pixel-walk/Wren-pixel.png)

Each pair walks in place. The original 2D sprite is on the left. Godot renders the new [four-view model](../tracing/README.md) on the right. The two pairs share the same frame number and heading. The comparison leaves the playable field and its art untouched.

## Play in Godot

Run these commands in PowerShell at the repository root with Godot 4.8 on PATH. Use the graphical renderer for the comparison. The first command imports the project on a fresh checkout.

```powershell
godot --headless --path games/hollow --import
$study = (Resolve-Path art-source/hollow/field/ensemble/pixel-walk/pixel-walk.gd).Path
$out = Join-Path $env:TEMP "Hollow-Pixel-Walk"
godot --path games/hollow --resolution 1280x720 --script $study -- $out --play
```

Use the left and right arrows to turn, click a heading at the bottom, or use keys **1–8** clockwise from north. **Space** pauses and resumes. **Esc** exits.

## Rebuild the comparison

```powershell
godot --path games/hollow --resolution 1280x720 --disable-vsync --fixed-fps 30 --script $study -- $out --test --movie
ffmpeg -framerate 30 -i "$out/walk/%03d.png" -frames:v 576 -c:v libx264 -crf 14 -preset fast -pix_fmt yuv420p -movflags +faststart "$out/walk-comparison.mp4"
```

Omit `--movie` and the FFmpeg step for a quick check with just the sheets, stills and overview. The script checks the skeletons, clip length, original pixels, cell bounds, unique frames and return to the first pose. `--test` also checks keyboard and pointer control. The movie holds each direction for three cycles of 24 frames, starting southwest. It runs for 19.2 seconds at 30 fps.

## How the two sides are made

- The left side reads the existing `kestrel-walk.png` and `field/places/wren.png` through `Motion.cell`. Godot copies the 24 walk frames out of each 22-column atlas. No colour pass runs on these pixels.
- The right side instances the two skinned GLBs in `field/residents`. Godot seeks the 36-bone rigs to the corresponding frame of `Walk`. It renders all eight angles together with a 22° orthographic camera at 32 pixels per world unit. [Walk ink](walk-ink.gdshader) maps the actual surface normals and vertex colours to stepped ramps. [Pixel edges](pixel-edges.gdshader) resolves the 3× render with a dark plum silhouette, heavier seams and coverage checks for fine eye detail. It quantizes the result to 48 field swatches from the Aseprite artwork.
- [The Blender sculpt](../../../../../art-previews/hollow/field/ensemble/tracing/sculpt.png) shows the underlying geometry. Kestrel has hooked locks, a more open fringe and slimmer boots. Wren has a woven braid, fitted bodice, open mantle, pleated skirt and a raised diagonal strap. Both have sculpted eye whites, irises, lids and brows.
- The pixel pass uses one head pose per direction and a narrower stance during the walk. It mirrors selected head views, hides the far eye on oblique views and turns Wren’s satchel toward the viewer for west and southwest. The braid swings about the hair tie and the rear views gather the mantle behind the shoulders. These choices follow the drawings and apply only to this camera. The [continuous turn](../../../../../art-previews/hollow/field/ensemble/tracing/lead-trace.mp4) keeps the original sides and motion throughout.
- The exported PNGs contain 32-bit RGBA pixels. Each 64 × 64 cell uses (32, 56) as its ground anchor. Each row holds one complete walk cycle from frame 0 through 23. Rows run north, northeast, east, southeast, south, southwest, west and northwest. Godot plays back both sets with nearest-neighbour filtering.

## Registration check

After capture the tool measures the intersection of the two opaque silhouettes divided by their union in each 64 × 64 cell. It averages the 24 scores per heading and the eight headings per character. Transparent background pixels contribute nothing. A mean at or below 80% or a heading at or below 73% fails the check.

| Mean silhouette overlap | Previous walk | Revised walk |
| --- | ---: | ---: |
| Kestrel | 75.34% | 82.41% |
| Wren | 74.20% | 83.97% |

These numbers measure shape and placement only. With the stricter requirement that all four RGBA channels agree at the same coordinate, the averages over the same visible union are 13.2% for Kestrel and 8.0% for Wren. The render still differs from the drawings in individual locks, eye highlights, skirt folds and fabric motion. The fixed front, back and side drawing checks in [the Blender study](../tracing/README.md) use a separate camera and a standing pose. Mean overlap there fell from 82.4% to 80.4% for Kestrel and from 77.1% to 76.1% for Wren.
