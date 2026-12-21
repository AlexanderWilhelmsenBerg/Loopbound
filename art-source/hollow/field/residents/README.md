# Bellhollow resident assets

[The generator](build_residents.py) starts with Kestrel’s Humanoid armature. It keeps the 36 bone names and eight shared locomotion actions, then adds a personal idle action and weighted costume pieces to each resident.

From the repository root, regenerate the six GLBs and transparent sheet with Blender 4.5.

```sh
blender --background art-source/hollow/Kestrel.blend --python art-source/hollow/field/residents/build_residents.py
```

Append `-- --render-only` to rerender just [the sprite sheet](../../../../games/hollow/field/residents/villagers.png). Each 64 × 64 cell has its heels at (32, 56). The six rows show Nell, Tavi, Ada, Ivo, Rue and Garran in that order.
