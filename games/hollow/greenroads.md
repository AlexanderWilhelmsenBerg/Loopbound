# Greenroads · The missing peck

**Writer’s guide and playtest route. Contains the outcome of the forest story.**

> A peck a furrow, ten furrows to a strip. I walked mine twice. Aster's little rake hasn't got any shorter. I wish I could say that for the sack.
>
> — Pella Clout, Sunbreak

Pella has enough seed to sow nine furrows. Her eight neighbours have exactly the same problem. Following a family of carriers from the apple road to the charcoal yard explains why an honest harvest depends on a gang of salt smugglers.

## Playing on the timber roads

[See the six maps in Godot](../../art-previews/hollow/field/greenroads/README.md)

Once you wear the amulet, look for **Alderwood** beside the overturned wagon near the west end of Forest Path. After the rescue you can also start at the **Cinderholt** sign in Aether Gate's West Gate district. The two outward return signs take you back to the field or district you left. This keeps the city tied to the rescue. The forest and dungeon share the existing deadline, including time spent reading.

Open **Trails** with the on-screen button, M or controller Y. Select a pin or list entry. Left and right change pages. Up and down pick a row. **Walk** (E or A) follows a route around obstacles. Steer to take over. Use the action button at the stop to talk, read, inspect or cross a boundary. Once you've used a stop, **Retrace** (R or controller X) offers a priced return to it from elsewhere on that map. The quote is at least three minutes, rising with distance. Read the journal back on the main field.

| Action | Loop minutes |
| --- | ---: |
| Enter or leave the forest network | 10 |
| Cross between maps, including the two dungeon mouths | 8 |
| Read a ruin for the first time or collect a piece of evidence this life | 12 |
| Decide at the dispatch bench | 24 |

Meet a worker to locate that forest's cargo. In Rushfen and Cinderholt the worker also knows a tunnel opening. Reading the nearby arch or tower reveals the opening as well. Skilled trackers can mark cargo and entrances from farther away. These checks use the internal Tracking score including training, at 3 and 5 respectively. You can always approach a site on foot. A check mark means the hero remembers the location. Evidence still needs collecting in the present loop.

## Building the six maps

Each forest spans 640 × 480 squares of 24 field pixels, or 15,360 × 11,520. That is exactly 20 times the rectangular area of the Hollow at 3,840 × 2,304. The Dry Run adds a separate 146 × 98 square underground map. The [survey](../../art-source/hollow/field/greenroads/survey.mjs) controls road junctions, river crossings, ponds, named sites and tree mixes. The [baker](../../art-source/hollow/field/greenroads/bake.mjs) places structures, keeps crop plots off roads, marks lower rails and trunks solid, and flood-fills from an arrival point. A small mask supplies the terrain shader. The renderer selects nearby scenery in 384-pixel blocks.

| Map | Connected walkable area in square field pixels |
| --- | ---: |
| Alderwood | 154,544,832 |
| Rushfen | 146,204,352 |
| Kingspine | 155,619,648 |
| Sunbreak | 153,699,264 |
| Cinderholt | 157,444,416 |
| The Dry Run | 1,839,744 |

After setting up the [field tools](README.md), rebuild from the repository root. Commit the generated PNGs, imports and JSON alongside their source. The verification script runs the generators with `--check` to detect drift.

```sh
node art-source/hollow/field/greenroads/ground.mjs
node art-source/hollow/field/greenroads/buildings.mjs
node art-source/hollow/field/greenroads/bake.mjs
godot --headless --path games/hollow --import
godot --headless --path games/hollow --script res://field/verify_greenroads.gd
```

The forest visit lives in the existing journey. The current map, position and facing are stored in `facts.greenroads`. The day's investigation uses `facts.greenroads_seed` and `facts.greenroads_verdict`. Learned stops live in `learning.memory.greenroads_routes`. Older saves can omit all four. An expedition from Aether Gate retains the West Gate record beneath the visit.

## Where the paths go

The forests border Westreach, the road that [Greybridge calls west](atlas.md) and an apple cart from Alder Vale follows east. They lie in the western hills of Derrain, within the reach of Leth’s courts. The tax dispute here concerns nine households. The news can travel the length of these woods without anybody in the capital hearing it.

The [road survey](../../art-source/hollow/field/greenroads/survey.mjs) places Alderwood on the valley side, Sunbreak in the middle and Cinderholt on the side toward the city. Kingspine gives carts a high route and Rushfen gives boat crews a low one. Follow the signs at the field boundaries. Forest Path is the Act I approach. The [Aether Gate journey](aether-gate.md) still depends on the tower rescue.

| Forest | Surface connections within the woods | A stop worth making |
| --- | --- | --- |
| Alderwood | Kingspine, Sunbreak, Rushfen | Ask Tild about her knots. Find the dispatch slip on the far side of the river. |
| Rushfen | Alderwood, Sunbreak | Follow the raised bank to the old cart arch. A side road by the ruin descends into the hill. |
| Kingspine | Alderwood, Cinderholt, Sunbreak | Compare Vela’s account of her father with the pardon sewn inside the shrine coat. |
| Sunbreak | Alderwood, Kingspine, Rushfen, Cinderholt | Visit Pella’s strip, then cross to the survey clerk and look for the tally near the eastern plots. |
| Cinderholt | Kingspine, Sunbreak | Ask Tev about his sister. The second underground entrance is near the customs tower on the old road. |

**A short investigation from the valley.** Ask Tild about the load, cross Alderwood to her slip and take the southern road. Search the torn mat in Rushfen. Head back toward the arch and enter the Dry Run. Leave by the far mouth, find Tev in Cinderholt and visit Sunbreak to see who paid for the decision. From the city side, try the coal yard ticket and Pella’s tally first. A crew that knows the underground road can cross the woods without taking either side.

## How the woods came to be settled

**The king’s meadow.** A royal cut once reserved the straightest pines for ship masts. A wall kept deer out of the hay meadow below the watch line. Beam wagons wore the high scars into the arch at Alderwood. At Rushfen, pilots used a bell to guide boats through a reach that changed with every flood.

**The toll moved.** The third flood mark at Rushfen explains the expense of cutting a road into the bank. Carriers cut a covered passage through the shoulder of the hill to keep sacks above flood water. Later a new road drew the watch away to a toll yard where a single bridge served the carts. Cinderholt's old tower still has the notice pinned up. The carriers kept using their covered road. A sledge could bring salt inland and take charcoal back without showing either load to the clerk.

**The winter in the tower.** Nine households came to clear the old meadow. Until they could put up roofs, they slept in the watch post at Sunbreak. Each family took a strip on condition that it bring in a crop. When the province let the woodcutters take common firewood, someone cut through the crown above the Kingspine arch. The mark still decides whose hearth stays warm.

**The first sowing.** Each hearth is due ten pecks of seed oats free of duty. Rudd runs the new toll yard. His box has a false bottom. The signed receipts say ninety pecks went through his hands. The settlers got eighty-one. Rudd sold the difference to the charcoal yard. Tev recognised the knots, stopped the load and called on the only people who could get it back without passing the scales.

Leth’s levy elsewhere helps explain why clerks keep so much paper. The dispute over emergency berths in Aether Gate has its own officers, evidence and vote. Neither dispute depends on the other. Keep the nine missing pecks small enough for a porter to move and large enough to matter to a family.

## People to listen for

Each row describes one relationship that existed before the player arrived. The [field dialogue](field/greenroads/lore.json) gives each resident a first conversation and a response to each outcome.

| Place | Cabin | Settler | Worker |
| --- | --- | --- | --- |
| Alderwood | **Aster Rye** accepts eggs for wooden rakes. Her best customer seems to have sent the hen as well. | **Nelis Moss** keeps a sweet apple alive by grafting it onto younger trees. Her cousins need somewhere to hide. | **Tild Rusk** can stand a broken axle. Calling her careless with a load is another matter. |
| Rushfen | **Garn Hook** knows every dry foothold. He teaches Kip by letting the child mistake a heron for a whistle. | **Dorrin Peel** can name a household by the way it wraps a parcel. She wants the old reed beds protected. | **Kip Finch** runs messages for the pleasure of being first to know. A pair of plums is a fine fee. |
| Kingspine | **Hobb West** reads the people who read his marks. He liked Rudd’s money better than his orders. | **Ess Grant** wants the crop in and the mule out. She knows what it costs a child to run uphill. | **Vela Strake** trusts a whole book because a torn page once condemned her father. She knows who else a complete record can hurt. |
| Sunbreak | **Ned Lye** would rather lend bread than admit he can keep an account. | **Pella Clout** counts every furrow. Giving someone the last step in sowing is her way of welcoming them. | **Cilla Nott** measures land on paper. The stones on one family's strip bother her more than the sums. |
| Cinderholt | **Dant Copp** knows cheap oats come with a risk. He has too much money tied up in a charcoal burn to leave the yard. | **Jonel Ash** grows medicine behind a hedge that keeps soot off the leaves. He notices who stops to repair it. | **Tev Rusk** cuts through Tild’s knots every working day. His mark can convict the keeper and incriminate his own crew. |

## Below the customs road

The Dry Run has two mouths. A wet spur marks the low point of the workings. From the Rushfen end, look for the short measure on the sledge route and take the northern branch for the sale. Follow the low shelves east for the carriers’ book. The bench is near the Cinderholt end. Arriving there first should give the player a reason to explore both sides of the workings.

### Clues and suggested journal hints

Use the next missing piece in the player’s own order. The local stories and old inscriptions are optional.

| Evidence | Suggested hint |
| --- | --- |
| No outside evidence | “Check a load against the paper that went with it. Tild’s dispatch slip is in Alderwood.” |
| One outside record | “One more trace from another forest. The farms, watch, reed beds and coal yard all handled part of this.” |
| Two or more outside records | “Follow the customs road below Rushfen’s arch or Cinderholt’s tower.” |
| Short measure missing | “Look by the Rushfen end. What fits in a full box?” |
| Signed sale missing | “Take the high branch above the sledge tracks. Someone signed for those oats.” |
| Carriers’ book missing | “Check the low shelves near the eastern stacks. Who agreed to take the seed back?” |
| Ready to decide | “The runner and the sledge are waiting at the dispatch bench.” |

**File the ledger.** Rudd surrenders his keys while the court hears the charge. The court holds the seed as evidence. The ledger names everyone who signed for the recovery and records the smuggled salt. Ask Vela what her oath cost her, then find Nelis and Tev.

**Send the seed.** The carriers deliver a peck to each hearth and keep their ledger. Rudd still controls the measure. Ask Pella about the last furrow, then listen to Cilla’s idea for an open measure. Follow Kip back to Garn if there is time.

Both versions leave people with unfinished work. The local responses belong to the life in which the choice was made. An earlier life can teach the hero where to look. Nobody on a new morning should thank the hero for yesterday’s delivery. Neither ending moves the catastrophe or resolves the rescue.

## Writing and review

Keep the [voice guide](voices.md), [worldbuilding rules](worldbuilding.md) and [placement guide](asset-placement.md) handy. The recorded dialogue belongs to the three residents of each wood in cabin, settler and worker order. The three historical observations belong to arch, tower and shrine in that order. Keep the speaker IDs stable. The `row` values point into the [roadfolk sheet](field/residents/roadfolk.png).

Try the case from both mouths. Read the bench before finding the book. Test a pair of outside records that omits Sunbreak. Confirm that hearing a story never substitutes for examining a record. Leave without filing anything, return and try the other exit. After each ending, revisit the two siblings and both sides of the watch line. Repeat with the other hero.
