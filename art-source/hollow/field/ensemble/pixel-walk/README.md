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
- The right side instances the two skinned GLBs in `field/residents`. Godot seeks the 36-bone rigs to the corresponding frame of `Walk`. It renders all eight angles together with a 22° orthographic camera at 32 pixels per world unit. The shader shades vertex colours in stepped ramps. The field renderer’s `resolve.gdshader` reduces the 3× render to the sprite grid and inks the edges.
- To make the eyes legible, the preview turns the head 31.5° toward the viewer in profile and 12° on the front diagonals. It lifts the face by 11° from east through south to west and snaps head details to the pixel grid. The body keeps its compass heading. These adjustments only apply during the render.
- The exported PNGs contain 32-bit RGBA pixels. Each 64 × 64 cell uses (32, 56) as its ground anchor. Each row holds one complete walk cycle from frame 0 through 23. Rows run north, northeast, east, southeast, south, southwest, west and northwest. Godot plays back both sets with nearest-neighbour filtering.
