# Bellhollow ensemble

The player should recognise the same eight people by silhouette and colour on the road and by expression in conversation. The approved small figures guide the field art. The detailed studies guide the dialogue portraits. Kestrel and Wren share the villagers’ visual scale. Their footsteps and starts and stops retain the existing 36-bone motion library.

Visual design owns the costume and portrait work. Implementation is in the Godot presentation lane. Keep existing character locations, knowledge, conversation text, quest conditions and saves intact. The group gathering is an isolated review scene. Check the exported layers, all eight directions, animation continuity, actual imported skins and clips, dialogue, and the live Bellhollow camera before independent acceptance.

## Review the two leads

Open [Four-Views.blend](Four-Views.blend) for the new Kestrel and Wren models. Each has four registered drawings and editable tracing curves. [Inspect the original and modeled views](tracing/README.md) or [watch a full turn](../../../../art-previews/hollow/field/ensemble/tracing/lead-trace.mp4).

[Compare the original sprites and the 3D renders on the Hollow bridge](pixel-walk/README.md) in all eight directions. Each pair shares one walk cycle.

## Review the cast

[Watch the group walk](../../../../art-previews/hollow/field/ensemble/green.mp4) or compare the [garden](../../../../art-previews/hollow/field/ensemble/green.png), [market](../../../../art-previews/hollow/field/ensemble/market.png) and [inn](../../../../art-previews/hollow/field/ensemble/inn.png). These views use the game renderer with a temporary formation. The [portrait lineup](../../../../art-previews/hollow/field/ensemble/portraits.png) shows the eight conversation paintings. The [Blender lineup](Bellhollow.blend) and [Godot turntable](../../../../art-previews/hollow/field/ensemble/rigs.mp4) show the skinned meshes. [The two leads in stride](../../../../art-previews/hollow/field/ensemble/bones.png) shows the imported joint positions over the same poses. Gold marks the joints that carry the scarf and mantle. Wren’s braid uses the crest channel.

| Character | Field silhouette | Conversation detail |
| --- | --- | --- |
| Kestrel | Swept hair, split red scarf, teal tunic | Scarf clasp and crossed leather strap |
| Wren | Copper braid, cream flower, teal mantle | Apple, ribbon and gold embroidery |
| Nell | Two wheat-coloured braids and an apron | Grain tossed from her palm |
| Tavi | High cowlick and a stable brush | Ruffled sleeves and an upward glance |
| Ada | Dark bun and a steaming bowl | Tray, house keys and a half smile |
| Ivo | Blue watch cap and a loop of rope | A knot in progress and a broad grin |
| Rue | Hood, red scarf and a bolt of cloth | Gold bird motif and sewing tools |
| Garran | Brimmed helmet, ledger and key | Grey moustache and the town blue |

[Trace Kestrel and Wren in the field camera](tracing/README.md) to compare the two editable rigs with their synchronised overworld sprites.

## Edit a character

Open [Kestrel](Kestrel.aseprite) or [Wren](Wren.aseprite) in Aseprite 1.3. The 64 tags cover eight directions and eight clips. A 64 × 64 cell has the feet centred at (32, 56). The `WalkStart` contact is also the rest pose. If it changes, keep [Interactions](Interactions.aseprite) frames 1 and 36 equal to north and 55 and 63 equal to northeast. [Neighbours](Neighbours.aseprite) has one six-frame idle per resident, starting with Nell. [Dialogue](Dialogue.aseprite) has eight 148 × 148 portraits, starting with Kestrel and Wren. The [HUD](../../../../games/hollow/field/field_hud.gd) draws them at 74 × 74.

Open [Bellhollow.blend](Bellhollow.blend) in Blender 4.5 LTS. Toggle overlays to see the bones. Select a character’s armature in the Outliner and use the Action Editor to choose Walk, Run, a start or either foot’s stop. Each rig also has an individual idle. The shared action slot is Humanoid. Ada’s arm constraints stabilise her serving hand. The aprons and skirts blend hip and thigh weights. Kestrel’s scarf tails and Wren’s two mantle folds use the Scarf and Fold chains. All eight models have fixed vertex colours. Use [Lead-Trace.blend](tracing/Lead-Trace.blend) for the eight field views.

The game draws the finished Aseprite cels for exploration. The Blender models are reusable motion sources and can be inspected directly in Godot. The new field masters use the existing baked movement, clothing and contact points with the new [art studies](prompts.md). Editing a mesh will not automatically repaint a cel. The parent [motion study](../../Kestrel.blend) and the top-level Godot rig lab retain their original render groups to support rebaking.

## Rebuild in scratch

Run from the repository root. The commands use Bash and expect Blender, Aseprite, Godot 4.8 and FFmpeg on the path. Generate in a fresh directory to preserve any later hand edits.

```sh
art="$PWD/art-source/hollow/field/ensemble"
lib="$PWD/art-source/hollow"
scratch="$(mktemp -d)"
blender --background "$lib/Humanoid.blend" --python-exit-code 1 --python "$art/sculpt.py" -- "$scratch"
aseprite -b --script-param dir="$scratch" --script-param refs="$art" --script-param lib="$lib" --script "$art/paint.lua"
for name in Kestrel Wren
do
  aseprite -b "$scratch/$name.aseprite" --script-param out="$scratch/$name-check.png" --script "$lib/export-walk.lua"
  cmp "$scratch/$name.png" "$scratch/$name-check.png"
done
aseprite -b "$scratch/Interactions.aseprite" --script-param out="$scratch/actions.png" --script "$lib/field/export-actions.lua"
```

Inspect the native files before copying them here. Install the eight GLBs, `dialogue.png` and `villagers.png` in [field/residents](../../../../games/hollow/field/residents). Copy `Kestrel.png` to `games/hollow/kestrel-walk.png`, `Wren.png` to `games/hollow/field/places/wren.png`, `wren-prone.png` to that same places folder and `actions.png` to `games/hollow/field/actions.png`. Keep the import settings so all four character contacts remain pixel identical.

## Capture in Godot

Use a display driver for both reviews. The Godot turntable rotates all eight rigs continuously under the same studio lights. Omit `--movie` for stills only. The gathering script uses the live route controller and a six-frame offset for Wren in the staged walk. Both review scripts run outside the exported project.

```sh
godot --headless --path games/hollow --import
for review in gathering rig-review
do
  godot --path games/hollow --resolution 1280x720 --disable-vsync --fixed-fps 30 --script "$art/$review.gd" -- "$scratch" --movie
done
ffmpeg -framerate 30 -i "$scratch/walk/frame%04d.png" -vf scale=1280:720:flags=neighbor -c:v libx264 -crf 14 -pix_fmt yuv420p -movflags +faststart "$scratch/green.mp4"
ffmpeg -framerate 30 -i "$scratch/turn/frame%04d.png" -c:v libx264 -crf 16 -pix_fmt yuv420p -movflags +faststart "$scratch/rigs.mp4"
```

Use the `-2x.png` stills for the field gallery. Run the [project checks](../../../../games/hollow/README.md#verify-and-capture) after replacing artwork.
