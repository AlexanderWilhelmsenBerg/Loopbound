# Recording the Hollow

The game currently shows text only. The Android review archive includes **voices.jsonl**, a UTF-8 recording list for offline use. It contains spoilers. The APK includes the story resources and has no dependency on a speech engine or network service.

## Editing and checking

1. Edit [prologue.json](field/story/prologue.json). Keep each page ID stable because Continue stores that ID in the existing scene field. Keep the subtitle within two lines of 572 pixels each at 20 px. An explicit \n controls the visual break and becomes a space in the spoken text. Delivery notes stay off screen. The three pages play in file order. Keep the IDs distinct from the title and travel scenes.
2. Edit conversations in [Orchard.dtl](field/dialogue/Orchard.dtl) and [Road.dtl](field/dialogue/Road.dtl). Keep the two leads' labels separate. The exporter asks Dialogic for the resolved text, including the missing friend's name. Within a label, clip numbers follow the order of the replies. Changing the order requires checking those clips again.
3. For spoken remarks inside area observations, local moments, quest notes and amulet conversations, use paired curly double quotes. Use one speaker per note. Put gestures and attribution outside the quotes. The site normally identifies the speaker. See [voices.gd](../../scripts/hollow/voices.gd) for speaker exceptions, the silent plaque and the two versions of the teamster's line. A trailing comma before a dialogue tag becomes a period. The export leaves silent actions, directions, goals, journal summaries, choices and inscriptions out. For a new speaker or variant check the resulting row against play.
4. Toren's four Focus lessons use the full reply text from [lessons.json](field/practice/lessons.json). Keep the skill menu instructions and activity results separate from his spoken lines.
5. The west sentry’s combat lines and delivery notes live under `sentry` in [lessons.json](field/practice/lessons.json). The recording list uses `battle.sentry.<key>`. Keep each line within 398 pixels at 15 px. The combat clock controls the subtitles. The guard only reacts to the stance and hits in the present encounter.
6. [Teacher dialogue](teachers.md) has a cue per skill or craft milestone. The seven masters, both hearing results and the nine district witnesses live in [the eastern journey](field/east). Local cues follow `district.<speaker>.<line|ward|grain>`. The numeric course marks and the silent answer buttons stay out of the spoken text.
7. With the [project extensions](../../scripts/hollow/README.md) installed, run these commands from the repository root. Set the last argument to a writable file outside the game directory.

```sh
godot --headless --path games/hollow --import
godot --headless --path games/hollow --script "$PWD/scripts/hollow/voices.gd" -- "$PWD/voices.jsonl"
```

The [build](../../scripts/hollow/verify.sh) checks IDs, subtitle widths, unpaired quotes, unresolved variables and markup. It requires samples from both routes. The [Android test](../../scripts/hollow/android.mjs) expects three pages. Update that test if the number of pages changes.

## Handing off to VoxCPM2

Each line of the file is an independent JSON object. This is a project recording list. Pass **only the text** to the model, with an optional delivery instruction. No VoxCPM2-specific JSONL reader is assumed.

```json
{"id":"orchard.carts","speaker":"narrator","locale":"en","text":"Every autumn, the first apples of Alder Vale went east by cart to Greybridge.","delivery":"warm, matter of fact"}
```

For a later session with a loaded VoxCPM2 model and a licensed voice reference for each speaker, the [official guide](https://voxcpm.readthedocs.io/en/latest/usage_guide.html) supports this call.

```python
def perform(model, row, reference_paths):
    direction = row["delivery"].strip()
    cue = f"({direction})" if direction else ""
    return model.generate(
        text=cue + row["text"],
        reference_wav_path=str(reference_paths[row["speaker"]]),
        normalize=False,
    )
```

Choose the same clean reference recording across a speaker's sessions. For voice design without a reference, omit the reference argument. For dialogue that needs expressive direction, check the model mode first. The high-fidelity continuation path has different prompt requirements. See [VoxCPM's examples](https://voxcpm.readthedocs.io/en/latest/cookbook.html).

* Keep punctuation. Write small numbers as spoken words. Listen to “Alder Vale”, “Greybridge”, “Wren” and “Kestrel” before recording the cast. Store any pronunciation overrides in the recording project so the player still sees the original spelling.
* Key files by locale, speaker and line ID. Compare text, delivery, reference and model version when reusing a take. Label and branch positions can change when dialogue is reordered. A matching filename alone cannot approve an old recording.
* Before adding playback, test clipping, noise, pronunciation and speaker continuity. Keep captions available. Stop the active clip on advance, skip, return or backgrounding. Never let recording length change a travel cost, bind the amulet early or delay a death.

The current checks validate text and speaker assignments. They do not synthesize speech, rate the performances or implement audio playback.
