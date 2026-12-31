# Act II · Aether Gate

**Writer’s guide. Spoilers through the end of Act II.** Read alongside the [atlas of Ivara](atlas.md), [Act II brief](../../docs/story/acts/act-02-the-schools-and-the-prison.md), [area gazetteer](../../docs/story/areas/act-02-gazetteer.md) and [voices](../../docs/story/characters/later-act-voices.md).

**Scope of the Godot chapter.** The road opens after the tower rescue in this life. The first city visit covers [nine district maps](field/east/districts.json), a petition about the last passage through a lock, seven [introductory lessons](field/east/schools.json) with a field observation between two decisions and a return to Scriptoria Hill. The existing [field clock](field/practice/day.gd) still applies. See the [district façades](field/east/schools.png) for their silhouettes. The social history below is for writers. Travel stops, incidents on the streets, later courses, changes to the city over the day and the expedition beyond it are designs for the longer act.

## Playing the opening

[See the districts, map and dialogue in Godot](../../art-previews/hollow/field/aether-gate/README.md). After freeing the other hero, use the **Road to Aether Gate** prompt by Vane in the Ritual Chamber. The trip over the ridge costs 90 minutes each way. The return sign is at the west end of West Gate. The clock continues during conversations, in the map and while standing still.

- Walk with the stick, arrows or WASD. Press **A** on screen or **E** at a sign or a person. Open **Map** with the button or **M**. Select a neighbouring district to walk to the crossing. Each crossing costs six minutes.
- Choose a teacher, field site or **Local voices** to walk there. Keyboard shortcuts on the map are **1**, **2** and **3**. You can also tap a visible destination. Manual movement cancels the guide.
- A master asks for a judgement, a field observation and a demonstration. Each answer costs 18 minutes, including a mistake. A new inspection takes five minutes. If you read evidence before enrolling, return to examine it as a student. These are introductory courses. Their three marks record learned techniques separately from the existing 100-point skills.
- The hearing is optional. Read the manifest, fever order, lock book and contract before asking Liss to move a vote. The player can leave before committing. A motion costs 25 minutes. Check the quays and speak with Orra, Ari and Orr after the decision.
- Return to Edda after all seven demonstrations. The 35-minute survey reading is the end of this playable chapter. It gives the friends a question to take into the later investigation.

### Building and checking the chapter

[The district survey](field/east/districts.json) contains the school plates, surface colours, road connections, piers and contacts. Coordinates are field pixels on a 1280 × 864 ground plane. Each central doorway is drawn at its hall coordinate with the master on the apron below. The fieldwork stands and local witnesses have separate approach paths. [The expedition](field/east/expedition.gd) owns location, prices, progress and the hearing. [The city scene](field/east/city.gd) handles input and drawing within the existing field canvas.

The version-one save keeps its Act I return position. `facts.east_road` stores the active ward, heel point and facing while away. Evidence and the vote belong to this life. `learning.memory.gate_studies` and `deep_survey` survive the rewind. An older save without these keys begins with no school studies. The city guide shows the current course and next evidence lead. The field journal is available again on return.

Run these from the repository root after installing the Hollow tool dependencies. Omit `--check` on the two bakers to regenerate the plates and streets.

```sh
node art-source/hollow/field/schools/bake.mjs --check
node art-source/hollow/field/east.mjs --check
godot --headless --path games/hollow --import
godot --headless --path games/hollow --script res://field/verify_teachers.gd
godot --headless --path games/hollow --script res://field/verify_east.gd
```

## Two boats with the same number

> “I called seventeen. Two crews cast off.”
>
> The boy at the scales is still holding a coil of wet rope. “Have I let the wrong one go?”

Open the scene under the balance at **West Gate**. Follow the boy’s story downhill to **Green Ward**. On one boat spilt wheat rolls against the gunwale. The other smells of wet willow and carries sealed vats of medicine for the fever ward beyond the lock. Both crews have been told they sail next. At **Brasswater**, chalk strokes that once lined up across the lock shaft and collar now sit a finger’s width apart. The crew will risk one more lift before they take the drive apart.

The first question is which crew made a mistake. By the time the friends climb to **Charter Square**, the question is who gets to decide what an emergency is.

## Where the city stands

Follow the apple carts east out of Alder Vale. Westreach takes its name from the people of **Greybridge**, looking back up the road. Greybridge is still the place to hire a cart, change letters and see the gardens the friends argued about in the orchard. Keep that promise there. Farther east the main river takes in two tributaries at **Aether Gate**, then widens toward the sea. The city controls the last easy transfer between inland carts, shallow barges and the deep river trade.

The tower road represents that journey in the first version. When it expands, let the ridge reach Greybridge on foot. Merecross Ferry serves the landing below Ashcourt. Bram can introduce the friends to his cousin Nella there. Miss Bram and a miller’s tally can get a traveller in with a grain delivery. A missed boat always leaves a road home.

### Nine districts, seen from above

| West | Centre | East |
| --- | --- | --- |
| **Stillwater Basin** · Stillwater House, a low blue lantern between spillways | **Cinder Steps** · Ashcourt, a range bell above two signal fires | **Scriptoria Hill** · Scriptoria and Great Archive, an open book between reading towers |
| **West Gate** · public balance above the weighhouse | **Charter Square** · council clock above the public steps | **Three Rivers** · Concordance, a seven-ribbed dome above a ring of columns |
| **Green Ward** · Green Cloister, flowering vines along the shaded gallery | **Brasswater** · Brasswater Works, exposed gears beneath stepped roof lights | **Glassfields** · Glass College, a glowing barrel vault between flues |

**A first walk.** From West Gate go south to the fever quay in Green Ward, east to the lock book in Brasswater, then north to the council in Charter Square. To compare the schools, go west through West Gate, north into Stillwater Basin and east along the high road. Save the final Archive visit until the friends have seen the river gauge at Three Rivers and followed the heat through Glassfields.

The upper river bends south below the West Gate weighhouse, around the gravel rise under the council. A side channel takes barges past Green Ward to the Brasswater lock, bypassing a fall beside the old mills. Below it are the public mill quay and the outer fever house. The channel runs past the kilns at Glassfields and rejoins the main river at Three Rivers. Put the slow freight road along the contour. Give someone on foot a reason to climb the short steps across the rise.

Build each city approach out toward its wider region. The basin continues uphill into a chain of reservoirs. Cinder Steps reaches the escarpment, where dangerous practice can face away from homes. The Cloister’s receiving house takes patients from the orchards of Green Vale. Its sister ward takes fever cases downstream, clear of the city wells. Glassfields runs downriver to sand pits. The three river landings bring competing legal traditions and measures into one market.

## What the next builder reused

| Period | What changed here | What the friends can still find |
| --- | --- | --- |
| First Roads | Somebody levelled a court above the flood line. The earliest human name is a tax collector’s. | Under the first letter you can feel the groove of a runner worn smooth by centuries of use. |
| Avel | The lower river kingdom licensed a weighhouse here. Its clerks timed arrivals to a common bell. The name *Aether Gate* survives on freight receipts. | At West Gate a stone gauge still sets the legal width of a cart. Look for the cuts where drivers shaved their hubs to fit. |
| After the Old Cataclysm | Avel’s treasury stopped paying. Ferrymen, mill households and the hospice kept the crossing open by sharing the labour. | At low water a boatman can read a wage claim upside down on a block taken from the old court to build a bridge pier. |
| The winter of the empty bakehouses | Carriers refused fever traffic. The hospice fed the crews who returned. In exchange the first lock charter guaranteed passage to its supplies. | On the council steps a line of small wheatsheaves marks the households that paid for bread. A later hand added the names of the cooks. |
| Leth’s charter | The Crown recognised the council in return for a reliable grain levy and an open appeals bench. Schools acquired land by taking on civic work. | A copy of the oath hangs beside the public scales. The old promise to the hospice survives on its reverse. |

Let two residents disagree about who saved the town that winter. The baker points to the sheaves. The ferryman can name the cook who went aboard with his grandmother. Neither can tell the player what caused the Old Cataclysm.

## Who governs and who pays

Three benches sit under the clock in Charter Square. The wards choose one through households entered on the rent roll. Carriers and crafts elect one through their guilds. The Crown of Leth appoints the third to defend grain revenue and hear appeals. Two benches can grant a single exception in open session. The council can also delegate scheduling by contract. Whoever controls the daily list at the lock can make hundreds of smaller decisions without asking any bench.

A lodger, a hired deckhand and a newly arrived student can spend years here without a vote. Any witness can lay a discrepancy before the public scales. A registered petitioner must bring it to the benches. This is how a child from an orchard can get a hearing. The seven schools train most of the city’s clerks and maintain its water, wards and instruments. They have no seats. Their surest influence is deciding whose work counts as qualified.

**Deputy Harbormaster Orra Venn** grew up over a bakehouse. She knows what happens when the first shift comes home and the bread shelf is bare. The grain houses will guarantee a cheap loaf if their officers gain the permanent right to assign emergency passages. She has issued a second number 17 so that a quarrel on the quay will make the council accept their offer before the next bake.

**Lockmaster Orr Dallan** has already lost a tooth trying to seat the damaged gate. He will swear to what his register says and refuse a second passage even if the council orders it. **Ari Fenner**, registrar of the Green Cloister, will show the original order with the patients’ names folded under. A nurse once lost her room after a clerk let the landlord see a fever list.

**Liss Brin** rents an oven and a room above it. Her brother washes linen at the outer fever house. She has standing on the ward roll and will carry either petition. She wants to keep tomorrow’s passage out of the hands of the same men who set the price of her flour.

### The count before the hearing

The **Guild Bench** backs the contract. Warehouse owners have promised a winter wage to the crews who elect its speaker. The **Ward Bench** opposes it. Let a tenant ask that speaker where the supper money will come from. The **Crown Bench** holds the deciding vote. A free hand for the grain houses would get the levy downriver on schedule, until those same houses found it profitable to hold a royal shipment back.

Liss needs the Crown’s delegate to ask a simple question. “If the grain houses keep the book, who gets to see the second entry?” Under the old oath any deckhand can read Orr’s list. The proposed contract would give the council a total at the end of the month. Once the two benches agree to keep the list public, the delegate will second whichever cargo motion the ward puts forward. The player’s choice reaches the vote through Liss.

### The pressure outside the walls

- **Upriver, Greybridge limits axle loads.** Two rotten spans need timber. The estates owe repairs to a wooden span since rebuilt in stone. While they argue, freight goes by water. Apple growers want priority before their fruit bruises. More grain barges join the queue. A Bellhollow crate belongs somewhere in the pile.
- **Downriver, Leth wants its measure.** The Crown takes grain in kind. Its delegate will consider opening the public bins only if somebody signs for the missing measure. The city’s creditors can wait for an appeal. A day labourer paid at dusk cannot.
- **Across the southern strait, Namar needs ship timber.** A Derrain factor pledged a raft of oak after a badly cut slate delivery left him in debt. Brasswater had counted on buying those beams. Seizing them for repairs risks the Salt League withholding space for the next cargo of preserving salt. The League can promise ships. Only the inland well councils can grant water to its pack trains. Give a visiting salt trader two sets of receipts.
- **Beyond the eastern sea**, leave the shipping board blank. Act III owns the first reliable contacts, translation and politics there.

The next argument after the hearing is whether to divert that oak. A salt trader wants the raft out on the tide. A lock carpenter wants one straight beam. A fish seller needs both the gate and the salt. Build that encounter at Three Rivers even if the player never filed a petition.

## The hearing · Number Seventeen

Give each piece of evidence a limit. Orra can explain away any one of them.

| Place | What the witness can establish | What to ask next |
| --- | --- | --- |
| West Gate | A loaded grain boat carries fever priority 17. Food can be a hospice supply. | Who ordered it? |
| Green Ward | The original order for 17 calls for sealed medicine vats. Ari kept the matching half of the tally. | Was there a lawful change of cargo? |
| Brasswater | Orr’s register still lists both boats for the one remaining passage, under the same number. Neither line has been struck. | Who benefits if the council gives up control? |
| Charter Square | Read the proposed guarantee. The price guarantee covers a single bake. The right to assign future passages has no end date. | Which cargo should take this passage? |

Keying the joint is the right repair. Getting the loaded shaft out to do that work will close the lock. The duplicate establishes the need for a hearing. The terms show the danger. Orra’s private motive belongs to the writer until the friends hear her account. Let the vote separate today’s cargo from tomorrow’s rights. Liss can ask the council to pay the bakers the difference from its repair fund. That buys a cheap loaf without signing the contract. It also costs the carpenters their second shift.

| Request | Who benefits now | Who pays now | Follow-through to stage |
| --- | --- | --- | --- |
| Honour the ward’s passage | The fever house receives full doses. The hospice keeps its charter right. | Grain waits above the gate. The public mill misses the bake. | Liss tears yesterday’s loaves in half. Her brother comes home in time for supper. |
| Grant one public grain exception | The mill runs. The cheap loaves reach the evening queue. | The fever house rations its reserve. Repairs take longer. | Liss sends a heel of hot bread to the ward. Her brother’s coat still hangs on its peg. |

Either motion excludes the private concession. Leave the petition unanswered and the friends can still study. In a later timed version, show a draining chamber and a lowered flag when the hearing has passed. Let the player inspect the decision and plan an earlier arrival next life. Keep the walking route open.

**A later visit.** Remembering the number tells the hero which lines to request. Only today’s order and register can persuade a stranger. Avoid a third reply that conjures cargo capacity. A future mitigation might be to carry a small reserve of medicine on foot from Greybridge before the boats queue. It would cost time on the outward journey and still leave the charter in dispute.

## Lessons that change the return journey

The measuring pool, scorched post, fever quay, lock book, cullet table, third pier and hoist docket teach the friends to check a claim against the world. The evidence at the quay and the lock belongs to both a lesson and the petition. Build the longer admissions and fieldwork below around the same people. A student can reach the public door before understanding what to ask. The working districts give them reasons to return.

| School and discipline | An encounter outside the door | What the student can test in the field |
| --- | --- | --- |
| Stillwater House · Mana Control | Nomi Rell leaves a reed at each tenant’s waterline. Satisfy Iven Saar by steadying the top pool without starving the last row. | Trace the second current in Vane’s ring without feeding it. Which way does it run when his hand lifts? |
| Ashcourt · Evocation | Renn Olt brings goats past the lower wall. Caela Orr asks the student to stop a release when the lookout vanishes, even with a clear target. | Compare the beacon’s clean discharge with the delayed return at the tower. Can the delay survive after the source goes quiet? |
| Green Cloister · Life | Miri Kel consents to an orchard inspection and refuses a public demonstration. Tamas Fen expects the student to honour both answers. | Ask the rescued friend what eased when the stroke broke. With permission compare the account with the intake figures. What did Vane’s working keep alive? |
| Brasswater Works · Magitek | Vesna Kett accepts Poll’s worn rope guide or a repair made in front of her. She wants two readings someone else can repeat. | Measure the split slate witness with a second instrument. Does the return occur when the measuring device changes? |
| Glass College · Transmutation | Sava Nerr saves the sweepings from the furnace floor. Joren Pell asks the student to weigh the slag before claiming a perfect yield. | Account for the heat and fracture in the slate. Can conversion alone explain the work done on it? |
| Concordance · Mana Fusion | At Kel Oris’s tavern two scholars cite separate diagrams. Suri Aven asks where they trained. Both copied a single cracked plate at the Works. | Combine independent results. Predict a response at the Weeping Fen before opening Mara Venn’s livestock records. A failed prediction matters. |
| Scriptoria and Great Archive · Glyphs | A copyist has filed a damaged survey under bridge maintenance. Edda Rell will fetch it for someone who can identify a mark, its direction and its use. | Compare the counterstroke Sema read at the hinge with the mark on the White Span. What must stay joined while a smaller fastening opens? |

In the longer act, let practical work with Poll or Maren open a first door independently of Iven. Ashcourt still requires a safe demonstration. Suri requires competence across disciplines. Money buys materials at the Glass College and convinces nobody of a result. Edda’s useful answer comes late. Preserve the [project time rules](../../docs/gameplay/act2-project-time.md) for extended study. Break a course into meaningful demonstrations when a term cannot fit the time the player has earned.

### A moment off duty

At Three Rivers, Kel marks every insult one school pays another on a chalkboard. The friends find a clean patch at the bottom and draw their orchard ladder. A student in a good coat takes the ladder for a new school mark and copies it carefully.

If Wren was rescued, she rubs out a rung and says, “Now he’ll have to ask us where it goes.” If Kestrel was rescued, he leaves the student a little apple at the top. “There. At least he knows why he’s climbing.”

On a return the hero can reach for the chalk first. Give the friend room to say, “I was going to draw the boat.” There is no lesson or reward.

## From a copied mistake to the Deep Anchor

1. **The return stroke.** Begin with the [intake record, signed order and split witness](field/quests.json). Vane measured one powerful signal in the orchard. The two friends know they were standing together. Only the least powerful person alive could awaken the clasp. Practice can now make the hero formidable without breaking that bond. Vane needs convincing in this life, especially when he proposes reusing a part of the working that once seemed safe.
2. **An independent observation.** At the White Span, compare the surveyor’s drawing with the tower rubbing. At the Weeping Fen, match a measured disturbance to dated accounts of illness. A shared mark can mean shared builders. A sick flock can mean bad water. Keep both alternatives alive until the readings predict something beyond either site.
3. **A request Edda can answer.** “Who inspected the outer fastenings while the inner load was moving?” The old index sends the student to an inspection schedule. Its marginal corrections describe a load that changes direction to oppose the inspector. Try the prescribed taps on a loose test plate, then vary the pauses. The answering blows change to fill the gaps. Stop the experiment when the plate begins to lift. The introductory visit ends well before this answer.
4. **The prison.** Plot the inspection sites against the distant returns. The marks encircle the world. The thing pressing back is alive. An old inspector recorded the same repair advice that Vane thought would save everyone. Follow the strokes on a copy and watch every fastening come undone. Use the mapped failure to locate the Deep Anchor. Let the friend question any repair that again asks a person to carry the load.
5. **The proof.** Reinforce the failing outer binding through Glyphcraft. Let the expected hour pass and show an ordinary consequence. Liss opens the shutters for a bake the player has never seen. Only the successful intervention earns the later deadline. The prisoner remains.

For Act III, preserve the questions of where magic comes from, what the school foundations once did and who understood the amulet. A merchant can recognise the common Avel setting without recognising its working. Keep the Old Cataclysm separate from the present failure.

### Checks for the story pass

Try both heroes, skip Bram, take the ward and lock records in reverse order and leave the hearing without voting. Confirm the player can predict who waits before making a choice. Return to both quays after each verdict. Continue midway through a lesson and after a petition. Reset after hearing the result. Keep learned skill and witnessed knowledge, clear the physical rescue, papers, permissions and vote, and require the rescue again before travelling east. A new life gives the friends a chance to disagree.
