# Loopbound · Music for Alder Vale

**Suno prompts for all 14 Act I maps and six optional scenes.** Copy one block at a time. Start with **Bellhollow**. Listen for the back-and-forth between the lead and the answering voice.

Hear the original Bellhollow example, [Bread Before the Bell](../../art-previews/hollow/music/bellhollow.mp3), or [watch a day in town with the score](../../art-previews/hollow/music/bellhollow.mp4). At 0:19 the answering voice takes over the melody. At 0:38 the opening tune returns.

The [editable MIDI](../../art-previews/hollow/music/bellhollow.mid) has four pitched tracks and one percussion track. Its sound depends on your player. The [Ogg Vorbis loop](../../art-previews/hollow/music/bellhollow.ogg) preserves the chip tones for Godot. Edit the [24 bars](../../art-source/hollow/music/bellhollow.mjs) and run `node art-source/hollow/music/render.mjs` from the repository root with FFmpeg on your path to rebuild all three audio files. The video is a separate preview.

[First Light at Well Market](../../art-previews/hollow/music/first-light.mp3) is a second Bellhollow theme. Listen for the market rhythm at 0:32, the bell melody at 0:53 and the return to the quay at 1:25. The [editable MIDI](../../art-previews/hollow/music/first-light.mid) keeps the pitch bends on separate tracks. The [96-second Vorbis loop](../../art-previews/hollow/music/first-light.ogg) keeps the custom synth sounds. To render this version, edit [the score](../../art-source/hollow/music/first-light.mjs) and run `node art-source/hollow/music/market.mjs` with FFmpeg on your path. The game uses this recording in Bellhollow. *Bread Before the Bell* remains available as a preview.

## In the game

The [field audio controller](field/soundscape.gd) follows the current area, the clock and the encounter. Area tracks fade over 0.8 seconds. The tower tolls once per crossed hour in Bellhollow. Long jobs queue strikes and entering town does not replay missed hours. A duel brings in *A Borrowed Minute*. A resolved win or a successful bow shot plays the short victory cue once. The Hazel trail and stalking phases leave gaps of silence between animal calls.

- The local Hollow theme lives in `field/music/amulet_hollow.ogg`. The playtest uses *The Last Ripple*. Git ignores this file and its import metadata. To include it in a build, supply the authorized Ogg Vorbis file before importing the Godot project. Builds without this optional file leave the Hollow quiet during ordinary exploration.
- After re-rendering the market theme, copy `art-previews/hollow/music/first-light.ogg` to `games/hollow/field/music/village_bellhollow.ogg`. Run `node art-source/hollow/music/combat.mjs` to render the battle and victory cues directly into the field music directory.
- Tower, songbird, boar and owl effects are trimmed Sound recordings. Only the area and battle streams loop.
- Run `godot --headless --path games/hollow --script res://field/verify_soundscape.gd` after import. The autosave suite checks playback across Continue and backgrounding.

## Writing more themes

The Suno prompts below use one note per pitched channel, as in *Bread Before the Bell*. *First Light at Well Market* adds short chords on the offbeats. For a sparser take, try excluding `orchestra, acoustic instruments, live band, drum kit, pads, layered chords, long reverb, vocals`.

Try **Orchard Road** and **The Hollow** back to back. Two pulse tones trade a tune while the friends walk home. After the raid, only one calls out. A glassy FM tone takes the missing part when time bends.

Check each loop by playing it three times in a row. Listen for a gap or a doubled beat at the join, and leave room for footsteps, dialogue and the village bell. Save field tracks under their map IDs. **The Clasp** plays once.

## Field music

### Orchard Road · Two Baskets

`orchard_row`

```text
Original instrumental early 1990s console chiptune, MIDI sequencing, 96 BPM, 6/8. Four mono chip channels only, one note each. Two friends carry apples home. A hollow pulse skips up three notes and a softer square wave skips back down. Let them overlap on the second pass above a bouncing triangle bass. The fourth channel plays tiny synth plucks, switching to a single glassy FM ping at the turn. Sunny, dry, no drums. Loop 16 bars straight back to the first skip.
```

### The Hollow · Where the Water Remembers

`amulet_hollow`

```text
Original instrumental early 1990s console chiptune, MIDI sequencing, 76 BPM, 6/8, D Dorian. Three mono chip channels only, one note each. A lone hollow pulse skips up three notes beside a cold spring. Wait a full bar for a glassy FM reply. Let that same FM voice ripple down between calls while a triangle bass rises slowly beneath it. Quiet wonder and loss. Dry, no percussion. Leave room for the waterfall. Loop 16 bars on the last ripple.
```

### Bellhollow · Bread Before the Bell

`village_bellhollow`

```text
Original instrumental early 1990s console chiptune, MIDI sequencing, G major, 100 BPM, 4/4. Four mono chip channels only, one note each, plus sparse short noise ticks. A hollow pulse lead carries a cheerful walking tune from the quay up to the wheat fields. A soft rounded counterline answers in the gaps. A triangle bass takes bouncy steps under a very short plucked synth arpeggio. Dry, light, no bells or crowd sounds. Loop 24 bars neatly into the first bass step.
```

### Alder Vale · Over Market Bridge

`alder_vale`

```text
Original instrumental early 1990s console chiptune, MIDI sequencing, 100 BPM, 4/4. Three mono chip channels only, one note each. Walk a long river road beneath the hills. A mellow pulse opens with a wide leap. A brighter pulse winds down in little runs against a steady climbing triangle bass. Give the lead eight bars off so the river comes through. Airy, modest adventure, dry, no drums. Loop 24 bars with a pickup into the first leap.
```

### Forest Path · The Split Yew

`forest_path`

```text
Original instrumental late 1980s console chiptune, MIDI sequencing, 88 BPM, 4/4. Three mono chip channels only, one note each. A cart track forks beneath thick trees. A clipped square wave and a muted FM pluck take alternating steps. Try the same tune twice, curling upward once and downward once. Let a low triangle bass pick up the second ending as the others pause. Curious, syncopated, dry, no drums. Loop 16 bars to the first step.
```

### Bandit Camp · Between Patrols

`bandit_camp`

```text
Original instrumental late 1980s console chiptune, MIDI sequencing, 92 BPM, 4/4. Three mono chip channels only, one note each, plus occasional short noise ticks. Slip between two patrols in a stockade. A muted FM bass groups eight quick notes into three, three and two. A thin pulse ducks into the rests of a lower square wave. Let both fall silent whenever the bass climbs. Dry, tense, hushed. Loop 16 bars to the first pluck without an alarm or climax.
```

### Old Mill · The Fourth Turn

`old_mill`

```text
Original instrumental early 1990s console chiptune, MIDI sequencing, 90 BPM, 6/8. Three mono chip channels only, one note each. A mill wheel turns. A short square blip and a round FM pluck interlock like gear teeth above a rolling triangle bass. Every fourth bar, drop the blip for one turn. The second time, let the FM voice slip a cheeky little tune through the gap. Dry, light, no drums. Loop 16 bars with the wheel still turning.
```

### Birch Bell Relay · The Other Bank

`bell_relay`

```text
Original instrumental early 1990s console chiptune, MIDI sequencing, 78 BPM, 3/4. Three mono chip channels only, one note each. Two landings across still water. A low rounded pulse calls across the channel. A softer square wave answers one beat late. Rock a triangle bass between two notes under them and let the calls overlap halfway through. Dry, no drums. Keep the high register free for the signal bell. Loop 16 bars on the rocking bass.
```

### Slate Quarry · Three Bars and a Nick

`slate_quarry`

```text
Original instrumental late 1980s console chiptune, MIDI sequencing, 84 BPM, 4/4. Three mono chip channels only, one note each. Two hoists lift slate. A dry FM pluck taps three even notes and a fourth half as long. A weighty triangle bass answers while a low pulse climbs a step at a time. Let that pulse leap into daylight for two bars as the taps rest. Steady effort, no drums. Loop 16 bars to the taps without a final hit.
```

### Charcoal Ring · Under the Turf

`charcoal_ring`

```text
Original instrumental early 1990s console chiptune, MIDI sequencing, 72 BPM, 4/4. Three mono chip channels only, one note each. A worker checks the heat under a turf mound. A rounded FM bass swells and recedes. Two clipped pulse notes flicker in the dips. Halfway through, a soft triangle wave draws a longer rising tune against the falling bass, then slips away. Smoky, patient, dry, no drums. Loop 12 bars from one swell to the next.
```

### Witch’s Clearing · The Open Latch

`witch_clearing`

```text
Original instrumental early 1990s console chiptune, MIDI sequencing, 86 BPM, 3/4. Three mono chip channels only, one note each. A hare slips through a tiny gate among herb beds. A triangle bass takes comically short steps under a tender pulse waltz. A glassy FM pluck follows the lead a beat behind, then sneaks ahead of it for a bar. Warm, safe, a little odd. Dry, no drums. Loop 16 bars to the first small step.
```

### Ridge Beacon · The Last Climb

`ridge_beacon`

```text
Original instrumental early 1990s console chiptune, MIDI sequencing, 98 BPM, 6/8. Three mono chip channels only, one note each, plus sparse short noise ticks. A beacon keeper hauls the last bundle uphill. A triangle bass climbs in pairs. A broad low pulse calls over the ridge and a thin high pulse answers a fifth above. Leave whole bars of air between calls. Dry, exposed, quietly determined. Loop 16 bars back to the climb without a fanfare.
```

### Tower Approach · A Little More Time

`wizard_tower_outer`

```text
Original instrumental late 1980s console chiptune, MIDI sequencing, 80 BPM, 4/4. Four mono chip channels only, one note each. Paper petitions hang outside a locked tower. A dry square wave repeats a precise broken chord. A soft pulse keeps asking the same question as a triangle bass holds one beat too long. One glassy FM ping interrupts the pattern. Quiet unease, no drums. Loop 16 bars into the square wave before the question resolves.
```

### Ritual Chamber · Rings in the Floor

`wizard_tower_inner`

```text
Original instrumental early 1990s console chiptune, MIDI sequencing, 68 BPM, 4/4. Three mono chip channels only, one note each. Ancient rings turn in a stone floor. Above a low triangle bass, repeat a dry square wave figure every four beats and a glassy FM figure every three. Let the patterns separate and meet again every three bars. Precise, cold, quietly frightening. No drums or swell. Loop 12 bars at the instant the figures align.
```

## Optional scenes

### Title screen · One More Morning

```text
Original instrumental early 1990s console title chiptune, MIDI sequencing, 74 BPM, 6/8. Four mono chip channels only, one note each. Open with one glassy FM ping, then shorten that voice into gentle plucked arpeggios. A hollow pulse skips up three notes. A softer square wave skips back down. Ease in a triangle bass that moves against the rising tune. Wistful, hopeful, dry, no drums. Loop 24 bars back to the lone ping.
```

### The Copper Bell at supper · A Place by the Door

```text
Original instrumental early 1990s console chiptune, MIDI sequencing, 114 BPM, 6/8. Three mono chip channels only, one note each, plus soft short noise ticks. Friends linger over stew and beer. A bright narrow pulse dances over a plucky triangle bass. A round square wave answers off the beat. After eight bars swap the two upper parts, keeping the bass steady. Cosy, dry, quiet enough to talk. Loop 16 bars into the first downbeat.
```

### The pursuit · A Chipped Horseshoe

```text
Original instrumental late 1980s console chiptune, MIDI sequencing, 126 BPM, 6/8. Three mono chip channels only, one note each, plus short noise ticks. A rider pulls away. A quick triangle bass presses on while a hollow pulse skips up three notes and waits in vain. A thin FM voice finally takes the phrase higher against a falling pulse line. Thin out to bass and ticks in the middle. Urgent, dry, no hoofbeat effects. Loop 24 bars in full stride.
```

### The hidden hunting trail · Holding Still (unused study)

```text
Original instrumental early 1990s console chiptune, MIDI sequencing, 66 BPM, 4/4. Three mono chip channels only, one note each. A hunter studies three paths in a birch glade. A low pulse takes a single slow breath above a sustained triangle bass. While the lead rests for several bars, a muted FM pluck tries three widely spaced replies. Quiet, dry, no percussion or surprise accents. Leave twig snaps audible. Loop 12 bars on the low pulse.
```

### Combat · A Borrowed Minute

```text
Original instrumental early 1990s console battle chiptune, MIDI sequencing, 136 BPM, 4/4. Three mono chip channels only, one note each, plus short dry noise ticks. A novice fights for one more minute. Start with a nimble FM bass on beat one. A clipped square wave jabs twice and a thin pulse scrambles down in reply. Drop to bass and ticks between exchanges so sword strikes and menu cues cut through. Loop 16 bars straight into the attack without a victory cadence.
```

### Return to the amulet · The Clasp

```text
Original instrumental early 1990s console chiptune, MIDI sequencing. Eight-second one-shot as time resets at the amulet. Three mono chip channels only, one note each. A low triangle tone falls away as a glassy FM voice swells in reverse and rings clearly once. A hollow pulse starts a questioning upward skip and breaks off. Intimate, bewildered, dry, no percussion. Leave the final second silent for speech. Play once, no loop.
```
