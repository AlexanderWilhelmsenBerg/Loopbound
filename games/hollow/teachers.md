# Teachers in Alder Vale

A watch captain can tell that a child has turned a spear a hundred times. She has no idea **when** they found the time. A teacher reacts to the technique the player brings into the encounter. The same lesson can be reassuring on a first visit and unsettling after several deaths.

When Serah sees an untrained guard she says, “Put it down. Show me how you stand without it.” At eight Swordplay marks she asks, “That’s a watchman’s guard. Who’s been drilling you?” At twelve she hands over the yard for a bout.

## How to hear the reactions

Find the teacher at their current location. Bellhollow residents follow their normal schedules. A quest or local event takes priority. When the teacher is free, **Talk to** queues their available subjects. Advance with the action button, the dialogue panel or the usual keyboard and controller actions. The field clock keeps running. Reviewing technique has no additional fee, reward or practice credit.

| Speaker | What they can recognise |
| --- | --- |
| Serah Rook | Swordplay, Sneaking and, after a victory, Parry |
| Toren | Tracking, plus Hunting after a sighting or a bow discovery. His original Focus instructions and fees still apply. |
| Sema | Mycology and the steps of the Glyphs reading |
| Witch | The hare’s care, then Magic Sense once the amulet lesson has been taken in the journal |
| Miller | Mana Control, described entirely through managing the wheel so the miller never reveals mana |
| Maren | Gathering herbs, folding a dressing, binding the wound |
| Watchkeeper | Swordplay on shift and the progress of the beacon repair |
| Poll | Diagnosing and separating the relay contacts |
| Quarryman | Reading slate and preserving the maker’s mark |

## Authoring a reaction

The field uses the skill marks behind the journal’s 100-point scale. A point between marks can improve gameplay while the speaker waits for the next distinct technique. Each of the twelve marks in Swordplay, Tracking, Hunting and Sneaking has a line. Parry has twenty-four, and Mycology, Magic Sense and Mana Control have four each. Every subject also has a starting line. Swordplay and Tracking can earn partial progress before their first mark and have separate lines for that. Familiarity with the sentry alone never convinces Serah that a student has general sword technique.

Edit [teachers.json](field/dialogue/teachers.json) and keep the order of existing entries. Each person has a visible name, voice direction and ordered topics. Map quest step IDs to topics in `lessons`. A scored topic uses the skill key or a `skill` override when another teacher comments on the same skill. A craft with no numeric skill uses `stages`, an ordered list of current-loop facts. The teacher recognises the furthest witnessed stage. Write a line for the initial state and one per mark or stage. Avoid references to past meetings, possession of a weapon or completed repairs unless current facts establish them.

[The selector](field/dialogue/teachers.gd) samples progress before a paid action. Only success adds the reaction ahead of the original result. The existing quest, lesson and amulet code still owns every cost, discovery, journal entry and unlock. No dialogue flags are saved. A reset retains training and clears today’s craft work. The conversation queue itself is transient.

[The voice exporter](../../scripts/hollow/voices.gd) reads the same data. Teacher IDs follow `teacher.<person>.<topic>.<index>` or end in `first_point`. Act II master lines come from [the schools](field/east/schools.json) under `school.<school>.<beat>`. The clerk, Liss Brin and the archivist’s final reading use [the hearing](field/east/hearing.json) under `hearing.<beat>`, including both outcomes. Player answer labels and written evidence stay silent.

Run the field check from the repository root with Godot on the path.

```shell
godot --headless --path games/hollow --script res://field/verify_teachers.gd
```

It loads the production field, exercises both leads and checks the authored ranges, distinct lines, text fit, first lessons, repeated talks, blocked routes, deadline, resets and older Magic Sense saves.
