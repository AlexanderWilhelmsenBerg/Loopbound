# Field atlas

The Hollow, Bellhollow and the bandit camp use the same plan coordinates for art and gameplay. One unit in Blender is one field pixel. East is +X, south is −Y and elevation is +Z. Each collection has a separate horizontal origin. Game positions are relative to that origin. The fixed camera over each collection is for inspection.

## What ships

- The original ground, roads, village buildings, palisade and main floor masks stay in their existing authoring tools. Quarter-scale ground, surface, path and pin layers in the three Aseprite plans are registration references. Their **Elevation** layers feed Godot at four field pixels per texel. The sculpt cage carries the broad grades. A residual preserves the finer quay, steps and riverbanks.
- The two new landscape sources are original generated paintings. The **Glade** and **Footpath and verge** layers form each full-size local terrain patch. **Footing**, **Water** and **Wind** supply the red, green and blue channels of its surface mask. The river and the approach trail keep their existing ground. The new mask adds walkable pixels only after discovery. Keep solid objects outside both walkable masks.
- **Objects.aseprite** holds the contact shading and three groups of field props in 80 × 64 cells with a pivot at (40, 56). The Blender pins register their positions. Objects are surface detail or attached to existing geometry. Solid scenery needs a matching footprint. Use the original district authoring tools for structures and large obstacles.
- Godot uses the masks for walking, the guide, foliage and water motion. The terrain shader samples the relief for perspective and direct light. Characters and upright objects retain their existing shadow system. The journal composites each discovered patch into the same crop as the player.

## Edit and export

Run from the repository root in PowerShell with Blender 4.5, Aseprite 1.3 and Godot 4.8 available. Close edited documents after saving. Supply full paths to the executables if needed.

```powershell
$src = (Resolve-Path art-source/hollow/field/map-workshop).Path
$game = (Resolve-Path games/hollow).Path
$stage = (New-Item -ItemType Directory -Force (Join-Path $env:TEMP hollow-map-stage)).FullName
$flags = @('-b','--script-param',"src=$src",'--script-param',"game=$game",'--script-param',"dir=$stage")
```

**For a paint pass**, edit the named layers in the existing masters. Keep the layer names and canvas sizes. These commands export the current masters without changing them. Check for `OK` in the result file after each batch.

```powershell
aseprite @flags --script "$src/paint.lua"
Get-Content "$stage/result.txt"
aseprite @flags --script "$src/objects.lua"
Get-Content "$stage/result.txt"
```

**For a layout pass**, open `Field-Atlas.blend`. Move empties in XY, shape the elevation cage in Edit Mode along Z only, or edit the clearing curves in plan. Preserve topology, object names, unrotated axes and scale. The first point on each approach stays at its interaction site. Save. The following export reads the saved file. It writes inspection images into staging and the movement-test polylines into the game. The refresh updates the plan references, elevation, footing, water, verge and pins in the masters. It preserves the hand-finished Glade, Wind and Objects artwork. Save a copy of any manual adjustments to projected layers before refreshing.

```powershell
blender -b --factory-startup --python-exit-code 1 --python "$src/blockout.py" -- "$game" "$stage"
aseprite @flags --script-param refresh=yes --script "$src/paint.lua"
Get-Content "$stage/result.txt"
```

**For structural changes**, edit the site positions, tracking thresholds, clue order and observations in `games/hollow/field/areas.json`. Set item sites in `quests.json`. Use `layout.json` for initial curve coordinates and props. Each prop row holds its sprite name, site, offsets, optional removal fact and optional required fact. The art origin is local to the patch. Approach coordinates include the path extension. Bank and water coordinates start at the painting.

A full regeneration replaces source documents. Use a clean branch or back them up first. Append `--rebuild` after the staging path to replace the Blender atlas from the JSON plans and source paintings. Pass `--script-param rebuild=yes` before the Aseprite script flag to replace that script’s masters from scratch. Use this only to regenerate the source. Default exports read the saved documents.

## Verify

```powershell
node art-source/hollow/field/check-quests.mjs
node art-source/hollow/field/check-layout.mjs
godot --headless --path "$game" --import
godot --headless --path "$game" --script res://field/verify_maps.gd
godot --headless --path "$game" --script res://field/verify_journey.gd
godot --path "$game" res://field/maps_preview.tscn
```

The map check follows the compass in eight directions as well as traversing the projected approaches in both directions. It tests both ranks, the old court, solid banks, cached masks, quest props and the Bellhollow grade. Check the journal crop before and after opening each clearing. Revisit Bellhollow and camp to inspect attachment points with the live camera.
