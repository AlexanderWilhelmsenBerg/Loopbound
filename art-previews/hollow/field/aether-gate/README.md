# Aether Gate in Godot

**The first visit to Act II.** Each view looks north from a different public square. Click a picture for the full view. These are captures of the playable scenes with the party staged near the teacher. The character art uses the existing field cast. The campus views use a wider 896 × 504 viewport. The map and conversations use the 640 × 360 phone layout.

| West | Centre | East |
| --- | --- | --- |
| [![Stillwater House](district0.png)](district0.png) **Stillwater Basin** · A level reed measures the flow under the pavilion. | [![Ashcourt](district1.png)](district1.png) **Cinder Steps** · Ashcourt rings the range bell before a cast. | [![Scriptoria](district2.png)](district2.png) **Scriptoria Hill** · Two stacks flank the Great Archive’s open book. |
| [![Weighhouse](district3.png)](district3.png) **West Gate** · The scales and the grain manifest stand here. | [![Council hall](district4.png)](district4.png) **Charter Square** · Liss Brin has standing to petition the benches. | [![Concordance](district5.png)](district5.png) **Three Rivers** · Seven schools share the rotunda. |
| [![Green Cloister](district6.png)](district6.png) **Green Ward** · The fever quay lies below the hospice. | [![Brasswater Works](district7.png)](district7.png) **Brasswater** · Check the Works’ lock book. | [![Glass College](district8.png)](district8.png) **Glassfields** · The glasshouse keeps the dye yards warm. |

## Finding a teacher

![City map with course progress and the next evidence lead](map.png)

The map can guide the party to a teacher, a study site or a resident. Tap an adjacent district to walk to the sign, then use the action button to cross.

![Iven Saar’s Mana Control lesson](lesson.png)

## One lift left

![Liss Brin puts two motions to the player](hearing.png)

[City history and Act II outline](../../../../games/hollow/aether-gate.md) · [Act I teacher reactions](../../../../games/hollow/teachers.md)

To reproduce the captures, import the project and pass an existing output directory as the final argument. The capture script builds a temporary party without touching the player's saves.

```sh
godot --path games/hollow --resolution 896x504 --audio-driver Dummy --fixed-fps 30 --rendering-method gl_compatibility --script "$PWD/scripts/hollow/east.gd" -- "$PWD/review"
```
