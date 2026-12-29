# Earlier Bellhollow resident studies

Use the [ensemble source and rebuild guide](../ensemble) for the current game. The materials below record the earlier pass. The legacy builder writes directly to the game folder and would replace the current six resident models. Use a separate checkout for historical comparisons.

## Field art

The game draws six 64 × 64 idle frames per resident. The rows are Nell, Tavi, Ada, Ivo, Rue and Garran. Keep both boots on the same ground line around (32, 56) as the shoulder and head rise. The contacts and moving shadows come from Godot.

[Costume studies](villagers-paint.aseprite) hold four editable layers. [The Aseprite finishing script](../field-cast.lua) takes the clothing from the first pose in each row, outlines the fabric, and draws new faces, shoes, hems, tools and idle poses with the cast's palette. [Neighbors.aseprite](Neighbors.aseprite) holds those finished layers and animation tags. Review the [lineup](../../../../art-previews/hollow/field/cast.png) at 1× as well as 3×. Follow the [cast export instructions](../../../../games/hollow/README.md) to regenerate the sheets in scratch.

## 3D rigs

[The model builder](build_residents.py) uses Kestrel’s Humanoid armature, keeps the 36 bone names and eight locomotion actions, and adds a personal idle action and weighted costume pieces to each resident. To regenerate the GLBs, run the following command from the repository root with Blender 4.5.

```sh
blender --background art-source/hollow/Kestrel.blend --python art-source/hollow/field/residents/build_residents.py
```

Add `-- --render-study` to preview the rigs in the system temporary directory as `bellhollow-rig-study.png`. This keeps the direct model render separate from the finished field sprites.
