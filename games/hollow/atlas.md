# Ivara · The road out of Alder Vale

**Writer’s atlas and playtest review. Contains spoilers through Act III.** The current game is the Godot field on the Hollow playtest branch. The orchard prologue and the small clues described below ship here. Geography beyond the field, the hidden history, the road costs and the later scenes are design proposals. See the [worldbuilding rules](worldbuilding.md) and [Act I contract](../../docs/story/acts/act-01-story-contract.md) for dependencies.

## Scope and acceptance

Agent 40 owns this cross-lane change. Agent 10 and Agent 20 advised on continuity and exploration. Agent 50 reviews the playable result. Keep the existing fields, clock, quest gates and binding. Give the friends an ordinary reason to go east. After either choice on New Game, let the player read or skip the narrator over Orchard Road without spending time or revealing the raid. Continue should restore the exact page or the saved game. Returning to the clasp must never repeat the introduction. Use existing scene IDs in the autosave. Check touch, keyboard, controller, previous saves and the exported text of both casts. Keep voice rendering offline and optional.

## Review of the current build

**Yes to an open world, in connected regions.** I would happily spend more time near the Copper Bell before setting foot in a bigger city. I would be less keen to cross three empty fields to reach the same lesson after every death. Keep the close camera, the individual fields and each return road. Spend the next map budget on a place where two routes intersect and several people depend on one another.

This review uses the [field data](field/areas.json), [15 quests](field/quests.json) with 96 required steps across their respective chains, [local encounters](field/local_life.json), [dialogue](field/dialogue/) and Godot tests. The 13 area IDs include interiors and special destinations. They are not 13 seamless outdoor regions. The eastern road and the rescue-dependent longer deadline described in the wider project are still plans.

| What stands out in play | Change I would test next | What a first-time player should be able to do |
|---|---|---|
| The fourth crow becomes the fourth apple pip and the lookout. The captive can help from a distance. | Preserve the optional observation. Add the same pattern to the composition of the camp watch, with the lone lookout facing the road. | Point to the dangerous guard even if they missed the crows. Recognise their friend's hand in the warning if they saw both. |
| Toren's handcart takes twenty minutes. Fixing Orren's bell first cuts it to ten. This is the best argument for a larger map. | Let the player see carts draw in at the sound and give a visible hand signal for muted play. Use the same bell as a landmark on two approaches. | Predict the change before trying it on the next loop. |
| Nell saves seed while Ada stretches supper. Vane's old storm lamp matters to people who owe him their lives. | Place the bridge repair account beside the existing plaque. Leave a dissenting resident free to tell the truth about his generosity after the signed order is found. | Explain why someone decent might trust Vane and still choose to stop him. |
| The [clock](field/practice/interface.gd) gives exact time left after the third reset, even if a sentry caused all three. | Show time of day after three resets. Reserve a numerical countdown for a witnessed ending or reliable evidence of the hour. Keep the final-hour warning. This needs a separate UX decision. | Distinguish knowing the hour from knowing when disaster strikes. |
| A survivor can learn many things, yet the first minutes teach pursuit, searching and combat in quick succession. | Give the first return one concrete observation and one optional route to try. Let the journal recap the last witnessed difference. Keep unlearned behaviours out of it. | Explain a plan other than grinding the same guard. |
| The Places list already makes a big valley manageable. Every previously visited destination costs fifteen minutes this life. | Keep that fare local. For journeys between regions, show departure, arrival, cost and a way back before confirmation. | Choose the more expensive route for a reason and recover from a missed departure. |

### A route worth learning

Westreach is what the clerks in Greybridge call the road reaching west from their city. From the orchard, follow the carts **east**. This is a diagram of proposed connections, with distance compressed.

```text
  WEST       ALDER VALE                    EAST     THE LOWER RIVER
             Bellhollow • mill
                 |                              ridge path • lime kilns
  orchard — ford — Hollow — valley mouth ------/                       \
                  /       \                    \                       Greybridge — estuary
         quarry • woods   tower                 Merecross Ferry ------/    |         wharves
                                                     |                     |
                                                 Ashcourt — post road — school roads
```

**Act I.** Alder Vale is a side valley in the western hills of Derrain. The through road passes its mouth. A bad harvest here changes the price of a pie in Bellhollow. Greybridge buys its apples elsewhere. The west-facing slopes carry the orchard, slate comes down by cart, the mill takes its water above the low quay. Give the player a clear view downriver from the quarry and a view back to the quarry from the quay. Hills should make the valley readable. Keep meaningful off-road ground and the tracking gates. The diagram groups existing places and proposes sight lines. It does not change collision or connections.

The first pursuit is directed. Once bound, let players approach a problem through different skills and discoveries. Give a first-time visitor two useful things to do on either side of an obstacle and a way home. Keep the rescue and the signed order meaningful even for an expert tracker. The eastbound cart and the price of passage can exist before passage is viable. A ticket seller can say when the next convoy leaves. Avoid an invisible border.

**Act II.** Open the first journey after the rescue and the causal intervention in the [Act I contract](../../docs/story/acts/act-01-story-contract.md) make a longer expedition possible. Today's Godot game grants no such extension. Prototype one circuit before building the [seven school routes](../../docs/story/areas/act-02-gazetteer.md). From the valley mouth the ridge goes straight to Greybridge. The ferry calls at Ashcourt, where Nella can forward a letter. A player who helped Bram earns an introduction. Someone who missed him can follow a grain consignment and present the miller's tally. Neither route requires delivering Bram on every attempt.

In Greybridge the same apple sells for three prices at the landing, bridge and school gate. The difference buys ferry priority, dry storage and access to students. A player can find a scholarship notice by following the fruit. Someone looking for an argument over bridge tolls can reach the same clerk from the opposite bank. Send the first scholar back to the valley to inspect something the player thought they understood.

**Timing experiment.** The [day](field/practice/day.gd) currently gives 2,880 minutes from fastening the clasp. A second in the active field costs one minute and actions levy additional charges. A local round trip costs 30 minutes. In a paper trial, budget ninety minutes each way on a paid cart using the ferry and three hours each way walking the ridge. That is 6.25% versus 12.5% of the present loop for a return trip, before waiting. If the next cart leaves in two hours, leave on foot now. If it leaves in ten minutes, see whether a letter can buy passage. Compare against the actual later deadline before tuning. Never grant time simply for entering a region.

Let mastery buy back solved work. Teach the player to arrange the bell repair by supplying the known measurements and materials to Poll early in a life. His time and the charcoal are still required. The rescuer must still save the friend in that life. A missed ferry always leaves a walking return. [Nick Pearce describes delegating familiar errands in The Forgotten City](https://news.xbox.com/en-us/2021/11/08/the-forgotten-city-interview-with-creator-nick-pearce/). Use that pattern only when the player can explain the work to someone capable of doing it.

## A short history of Ivara

**Ivara** is the name used in Greybridge school atlases. A quay clerk usually calls the world “all the shores we reckon freight to.” The chart shows three known continents. Leave a margin for other accounts.

| Land | Place in the world | Who can actually make something happen |
|---|---|---|
| **Derrain** | Temperate mainland. Alder Vale sits in the west. The river widens east through Greybridge to the sea. | The Crown of Leth grants market days and hears appeals. Greybridge's wardens set axle limits and pay for timber. The seven schools disagree over jurisdiction and control their own apprenticeships. |
| **Namar** | Across the southern strait. Inland salt lakes supply coast towns dependent on imported wood. | Littoral towns share a convoy fleet through the Salt League. Independent well councils inland can refuse water to the league's pack trains. Both need timber for repairs. A shipment of badly cut slate has left a Derrain factor in debt. |
| **Arenthia** | Beyond the eastern ocean. Its [river compacts, highland holds and merchant roads](../../docs/story/areas/act-03-arenthia-gazetteer.md) have their own names and history. | Caravan houses can get a letter translated. A river council can grant passage. Neither can speak for a drake hold. Keep intercontinental contact and the language barrier for Act III. This map is for writers. |

### What survived

1. **The First Roads.** Stone courts already stood under several later cities. People disagree over their builders. The first human name cut into one is a tax collector's.
2. **The Open-Gate Age.** Avel was a magical kingdom on the lower river in Derrain. It kept time for gates it inherited, licensed weigh houses and paid clerks to account for cargo that arrived before its invoice. Its ordinary silver dispatch seals were cheap enough to lose. One of those seals held an extraordinary working.
3. **The Old Cataclysm.** On the last day in the royal toll books, six barges paid to enter an inland port. The next surviving account pays men to dig a road across its empty bed. Within a generation there was no crown of Avel to honour the old receipts. Keep the cause uncertain. Scholars suspect a connection with the Severance remembered in Arenthia. A carter there remembers months of walking where his ancestors crossed a court. A crown's collapse and a continent's experience of distance give different accounts of the same era.
4. **The long journeys.** Ferry rights, seasonal roads and escort companies grew valuable. Descendants of gate clerks kept the old measures. Builders turned court stones sideways for use as bridge piers. Traders carried seals away as weights, charms and scrap. Avel's treasury vanished. Its agreed width for a cart survives at every bridge toll.
5. **Today.** Leth's ruler needs a reliable grain tax. Greybridge needs two rotten spans replaced before high water. Guild merchants want priority for fruit. The schools want exemption for books and medicines. No one in that argument has heard of Wren or Kestrel. The danger Vane fears belongs to the present. The Old Cataclysm is a different event.

### Politics the player can see

Start with one dispute. Greybridge orders loaded carts off the old bridge for repairs. The warden says the upstream estates owe the work. The owners produce a charter assigning them the **third wooden span**. The replacement is stone. Meanwhile ferry operators take payment twice, once for a berth and once for dry storage. A crest on a beam, a surviving toll docket and a wet crate let the player test each claim. On the next loop use what was learned to send medicine over on foot before the carters queue. Give the warden a good reason to keep the weight limit even when the hero is desperate.

Historical models inform different parts of the fiction. The [Rochester Bridge Trust](https://rbt.org.uk/history-and-archives/historical-crossings/) records estates maintaining separate sections of a crossing. The [Institute of Historical Research](https://archives.history.ac.uk/gazetteer/summy.html) shows how evidence for market grants and changes of day survives across different records. [UNESCO's account of Visby](https://whc.unesco.org/en/list/731) connects merchants, warehouses, walls and conflict with rural neighbours. Use those relationships to place a tollhouse, berth and market. For the survival of old customs, [the Met's account of the Hittites](https://www.metmuseum.org/essays/the-hittites) distinguishes the fall of a capital from the persistence of traditions elsewhere. These histories come from different societies and eras.

## The patient stone · private story rule

Avel made the amulet before the Old Cataclysm. In a room full of court magicians it might as well have been a button. Avel put its time working in the plain seal of a messenger who could carry a warning back when the kingdom's most powerful people failed. Later copies repeated the curling silver decoration. The makers' identities and the full reach of the working remain beyond this act. For the idea that a seal can also be a wearable charm, see [the Met's Scarab of a Priest](https://www.metmuseum.org/art/collection/search/557050).

**Insignificance is what makes the magic possible.** The working has to find room for a second life in the first. Great personal power already occupies that space. Someone formidable, by arms or by sorcery, can close the clasp and feel absolutely nothing. The stone measures the strength a person has already made their own. Wealth, office, goodness, bloodline and future potential are irrelevant. A penniless veteran fails. Many ordinary people could have worn it. The friend could have worn it too.

The test happens once, on the first successful fastening. The stone recognises its existing bond on every return. Training grows inside that bond. A grandmaster who grew up through a hundred deaths keeps every earned lesson. Removing it kills the wearer and restores the existing anchor. No numeric threshold, rescanning of the hero, gear exploit or reward for staying weak is needed in the present game. Both leads begin eligible. The clasp fixes the moment the survivor actually put it on.

**How it got there.** Vane acquired it in a mixed lot of old fittings. The two file marks are an assayer's test for silver. Vane tried the clasp, felt nothing and put it in a scrap drawer. Before the raid his hired riders helped themselves to three spoons and the pendant. The last rider, an accomplished fighter, wore his share. The branch caught the chain. He rode on. Neither Vane nor the gang arranged the loss. The orchard survivor happened to reach the moss first.

The abduction was deliberate. Vane ordered a living captive with sufficiently low phase drift for his relief apparatus. The survivor had no part in that calculation. Keep the two selection rules independent. Neither family has a secret inheritance and the valley contains no birthplace of time. Vane's willingness to sacrifice a person he has reduced to a measurement should trouble the player long before the stone's own condition becomes clear.

| When | Evidence available | What it establishes |
|---|---|---|
| New Game | A promise about a garden | The two friends had plans of their own. |
| Pursuit and clasp | Rider wearing the chain, two file marks, cold stone, then the first pulse | The timing is observable. Its cause is open. |
| After authorization | Read the loss list at the tower records for two minutes. Alternatively open the amulet page near Vane before rescue. He recognises the file marks. | The theft and the object's low valuation can be discovered safely. Confirming Vane's request is still lethal. |
| Later proposal for Act II | A merchant compares the setting with a common Avel seal. A receipt puts it in Vane's scrap lot. Find a watch captain's account of the inert stone and a messenger's account of living the day twice. | Let the player form a hypothesis about strength. Resist a teacher explaining it all. |
| Later proposal for Act III | Translate an independent account of an oracle who needed several tries to predict the same flood. | Revisit the name *Amulet of Prophecy* and the cost of remembered experience. Preserve the mysteries in the [Arenthia brief](../../docs/story/acts/act-03-arenthia-and-the-source-of-magic.md). |

## Telling the story

Give the narrator the voice of a neighbour who knows how the fruit gets to market. Keep the first three breaths close to ordinary work. One direction, a curious question, a modest promise. Hand over to the friends for the worm in the apple. Let the sound of hooves interrupt them. The narrator never introduces a chosen hero, names an enemy or tells the player how they will die.

The opening makes a promise the game can keep. [Brandon Sanderson's plot lecture](https://www.brandonsanderson.com/blogs/blog/brandon-sandersons-2025-guide-to-plot-lecture-2) connects a reader's initial expectations with later progress and payoff. The [London Museum's history of London Bridge](https://www.londonmuseum.org.uk/collections/london-stories/london-bridge/) gives the childhood question a physical basis. Make the promised gardens a destination in their own right.

* **Midpoint.** Let the missing friend have drawn a little house above a row of arches on the underside of an orchard crate. The protagonist recognises an old argument in the drawing. Any player who skipped the introduction can still understand it.
* **First visit together.** The camera comes level with a line of beans growing in half barrels over the parapet. There is soil on the clothes of a boy carrying a bucket up from the bank. Give the player a moment to look. Wren says, “They carry the ground up here.” Kestrel replies, “Every last bit of it.” Offer to carry one bucket. The reward is seeing the river from the roof with a friend.
* **A later visit.** A remembered shortcut gets them there before the shutters open. The protagonist can bring seeds. Only the protagonist remembers the previous visit. The friend decides where to plant them.

### Before commissioning a continent

Use the folded map and six index cards for the valley mouth, ridge, ferry, Ashcourt, bridge and first school. Give testers a fixed departure time and one question about the old seal. Let them cross out missed connections and replay. [Mobius Digital tested clue comprehension with a tabletop version of Outer Wilds](https://www.mobiusdigitalgames.com/news/demaking-outer-wilds). [Henry Jenkins's account of spatial storytelling](https://electronicbookreview.com/publications/game-design-as-narrative-architecture/) suggests deciding what a place itself can tell the player.

Ask testers where the apples go, who has a reason to delay a cart, what they would do after missing the boat and why Vane kept such a thing in a drawer. Try the route without Bram, without magic, and after saving on the far bank. Check whether the second trip is faster through knowledge. If everyone takes the same road, change who needs it or when it pays. Build one crossing, one street and the garden first. A successful test ends with somebody wanting to show the other hero what they found.
