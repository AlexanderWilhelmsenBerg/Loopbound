# Act 1 — The Hollow

**Status:** Approved direction; current implementation focus  
**Primary player question:** How do I save Wren/Kestrel?  
**Act victory:** Rescue Wren/Kestrel and stop Aldous Vane's living-anchor ritual from accelerating the catastrophe.  
**What the victory does not solve:** The ancient prison is still failing; the world still ends later.  
**Primary progression language:** discovery → repeated execution → teachers → route optimization → investigation.

## 1. Narrative purpose

Act 1 teaches the player how Loopbound thinks.

The protagonist begins with a painfully ordinary problem: their best friend has been kidnapped. They have no grand destiny, no understanding of time magic and no reason to believe the world is in danger. The Hollow turns that urgency into the first laboratory of the loop. Repetition transforms a frightening patch of forest into known ground; known ground becomes a route; the route becomes an instrument for reaching farther.

The act should overturn one assumption:

> Saving Wren/Kestrel is the whole problem.

By the end, the rescue is real and valuable, but the protagonist has learned that Vane was only accelerating a deeper failure.

## 2. The emotional center: Wren/Kestrel

### Existing character texture

The current orchard material already gives `{friend}` useful ordinary-life detail and should be preserved in spirit:

- they know crows can count and are delighted that somebody tested it;
- they have an older brother whose boots keep being left in the doorway;
- they repeat a bad turnip joke they heard from Sema and cannot quite remember the punchline;
- they tell the protagonist to slow down because a walk is allowed to go nowhere;
- they teach the protagonist to look carefully before gathering.

Those details matter because the kidnapping should remove **a person**, not a quest marker.

### Character direction

Wren/Kestrel is curious, observant and a little more socially fearless than the protagonist. They are the sort of person who asks why something is done the traditional way, then accepts the answer if it is good and keeps poking if it is not. Their interest in small natural facts gives the protagonist's later obsessive observation an emotional echo: the first person who taught them to look properly is the person they keep trying to save.

Their magical compatibility with Vane's working is **not** tied to hidden bloodline, prophecy or secret cosmic importance. They are one suitable candidate among a small number of possible people. Vane's network chose them because their resonance fit the local working and they could be taken before his predicted deadline.

### Repeated-loop effect

Before the kidnapping, Wren/Kestrel should become increasingly painful to know by heart. The protagonist can anticipate jokes, gestures and complaints that are new to `{friend}` every loop.

After a successful rescue in later loops, Wren/Kestrel becomes an active companion for the remainder of that loop. They do not remember previous rescues, but they can notice that the protagonist knows too much. Their first reaction should not automatically be perfect belief; their lifelong knowledge of the protagonist makes belief possible once the evidence becomes impossible to dismiss.

## 3. Areas

### Orchard Row — `orchard_row`

**Existing.** The ordinary world. Harvest dusk, hedgerows, bells from Bellhollow and the last stretch of normal life.

The orchard must continue to matter after the player knows the kidnapping is coming. On later loops it becomes a place where the player chooses how much ordinary time to spend with `{friend}` before urgency begins. That choice should remain emotionally meaningful rather than being punished as inefficient roleplay every time.

Later-act seed: details in the orchard that look mundane in Act 1 can become magically legible in Acts 2–3, especially old boundary stones or harvest customs whose origins predate Bellhollow.

### The Old Stile — `orchard_gate`

**Existing.** The first hard transition from home into pursuit. Broken fence, hoofprints and proof that the abduction was organized rather than random bandit violence.

Repeated knowledge should eventually make the chase through this area nearly automatic, but first-loop uncertainty matters.

### Briar Lane — `briar_lane`

**Existing.** A close, uncomfortable pursuit corridor. It establishes that the abductors are still near and that route choice has physical cost.

A later optimized protagonist knows where the thorns catch, which side of the lane drains badly and exactly how much time a shortcut saves. The place becomes a small example of mastery without needing a dashboard.

### Creek Ford — `creek_ford`

**Existing.** The first place the trail becomes ambiguous. It should reward observation instead of merely forward motion.

Future magical competence can make the ford newly interesting: mana residue in water, old stonework or a buried route marker can be present long before the protagonist has the concepts to recognize them.

### The Fallen Oak — `fallen_oak`

**Existing.** The last chase landmark before the Hollow. The lightning-split tree is memorable enough to become a loop landmark: “if I reach the oak before X, the bandits are still ahead.”

### The Hollow — `amulet_hollow`

**Existing; core Act 1 area.** A mossy clearing and the reset point after the amulet binds.

The Hollow must work on loop one and loop fifty. Early it is shelter, uncertainty and death. Middle loops reveal resources, the hunter campsite, shrine stones, game trail and the western observation route. Late Act 1 it becomes an optimized launch point.

The old shrine stones are an important long-range seed. In Act 1 they are weathered marks. In Act 2 they can be recognized as old glyphwork. In Act 3 their relationship to the transporter network can become legible. Do not make them shout their future importance early.

The Hollow also contains one of the lost transporter portals eventually relevant to Act 3. In Act 1 it should not look like a functioning portal or advertise fast travel.

### Bellhollow — `village_bellhollow`

**Existing; expanded Act 1 hub.** A market village of bells, tradespeople, gossip and practical teachers.

Bellhollow should feel like a place with a weekly rhythm rather than a trainer menu. Market stalls open and close. The watch changes shift. Maren has patients. Poll has commissions he should be finishing instead of explaining mechanisms. Sema teaches whether or not the protagonist arrives.

Bellhollow is also where Vane's past is humanized. People remember the man who healed neighbors, paid for repairs after a winter storm and once answered the village bells from his tower. Nobody should have a complete story about what happened to him.

### Forest Path — `forest_path`

**Existing.** The route from the safe learning hub toward dangerous territory.

It should teach that being able to reach somewhere is different from being able to reach it safely, cheaply and with enough time left to matter.

### Bandit Camp — `bandit_camp`

**Existing.** Four tents, stolen supplies and evidence. It is the point where “bandits took my friend” becomes “someone commissioned a delivery.”

The current runtime direction is correct: merely reaching the camp must not reveal the tower. The protagonist earns the next step by investigating the command tent and delivery records.

The camp should contain human disagreement. Some bandits know they kidnapped a child and are uncomfortable. Some were told the captive is necessary to save thousands. Some only care about payment. That variation creates later social and stealth routes.

### Tower Approach — `wizard_tower_outer`

**Existing.** Basalt, wards and the first undeniable evidence that the problem exceeds ordinary crime.

The tower should reflect Vane's history: parts are beautiful, careful and built to help people. Later additions are more hurried, secretive and severe. The architecture itself can show moral decline before dialogue explains it.

A lost portal stands here, dormant and misunderstood until Act 3.

### Ritual Chamber — `wizard_tower_inner`

**Existing, but current ending causality must be rewritten.** `{friend}` is held as the living anchor inside Vane's working.

The chamber should remain magnificent. Vane did not build a villain lair; he built what he sincerely believes is humanity's best chance.

## 4. People

### Aldous Vane — existing

Vane's old kindness is canonical. Maren remembers him healing her mother for nothing; the village once regarded the tower as a source of help rather than fear.

**Want:** prevent the catastrophe he believes he has diagnosed.  
**Fear:** that hesitation will condemn millions when he had the knowledge to act.  
**Flaw:** once convinced that an outcome is necessary, he gradually treats consent and individual lives as variables in a larger calculation.  
**Contradiction:** he can be gentle to a frightened patient and still authorize the abduction of a child if he believes the same principle—sacrifice one to save many—applies.

#### Backstory texture

Vane did not begin by seeking forbidden knowledge. His early career should include very practical public work: irrigation wards, healing, storm protection, repairing damaged mana infrastructure. He is used to being the person summoned when everybody else has run out of answers.

The ancient entity gains his trust by helping with real problems. A prediction is correct. A formula stabilizes a failing ward. A technique restores flow to a depleted channel. Each success makes the next instruction easier to accept.

His fall should be a staircase, not a trapdoor.

By the time the entity frames the planetary bindings as a blockage that must be relieved, Vane has years of evidence that his mysterious source knows things modern magic has forgotten.

After Act 1, Vane is valuable precisely because he remains morally culpable and intellectually useful. Re-convincing him each loop can become one of the protagonist's most sophisticated social routes.

### Maren the Herbalist — existing

**Want:** keep ordinary people healthy with methods that actually work.  
**Fear:** clever magic becoming an excuse to stop seeing the person being treated.  
**Connection to Vane:** he once healed her mother without asking payment.

#### Backstory texture

Maren learned herbs from a grandmother who distrusted formal magicians and Life magic later from a traveling practitioner who distrusted folk remedies. Maren kept both traditions and has little patience for either side pretending it owns the truth.

She knows which households are short of food, whose child has a cough and who is lying about taking their medicine. Her authority in Bellhollow comes less from title than from decades of being useful.

That is why Vane troubles her so deeply: she remembers a man with the same instinct to help and recognizes what happens when usefulness becomes certainty.

### Poll the Tinker — existing

**Want:** understand how things work, preferably while taking them apart.  
**Fear:** being told something is “just magic” and therefore not worth examining.  
**Flaw:** curiosity outruns caution.

#### Backstory texture

Poll's workshop should be full of half-finished practical devices: bell mechanisms, broken lanterns, a grain counter nobody asked for, a kettle he has improved so aggressively it now requires instructions.

He narrates what he builds because he learned as a child by standing beside adults who refused to explain anything. He swore he would never make knowledge feel like a private club. This makes him a natural Magitek bridge later.

### Old Sema — existing implied character, detailed direction provisional

**Want:** students who read what is actually on the page instead of what they expect to see.  
**Fear:** important knowledge becoming superstition because nobody can still read the original sources.  
**Public manner:** exacting, dry, unimpressed.  
**Private contradiction:** tells dreadful jokes and quietly keeps copies of every competent student's first work.

Wren/Kestrel's bad turnip joke having come from Sema is useful texture: the severe old teacher exists outside lessons.

Sema can teach letters and simple wards in Act 1, but should be very clear that this is **literacy**, not mastery of Glyphcraft. The formal Glyph school of Act 2 is several orders of difficulty beyond Bellhollow lessons.

### Serah Rook — provisional

A retired road guard who trains Bellhollow's watch.

She spent much of her career escorting merchants rather than fighting heroic duels and teaches accordingly: footing, awareness, leaving room to run. A damaged knee ended her road work, not a glorious final battle. She dislikes stories that make violence look clean.

She is a good candidate for the protagonist's first serious combat teacher because she immediately sees the old hunter's sword for what it is: a tool the protagonist does not yet know how to use safely.

### Toren Vale — provisional

A hunter/trapper who supplies the village with meat and hides.

Toren learned to track because his father lost much of his hearing after an accident and the family needed another way to understand the woods. He therefore teaches observation as a form of listening rather than as a list of animal signs.

He should speak little until the protagonist demonstrates that they notice details. Once respected, he can become one of Bellhollow's most useful route-knowledge characters.

### The west sentry — existing role; name intentionally unresolved

The sentry is not a boss chosen by destiny. He is a competent man assigned to a route the protagonist desperately needs.

The opening Hollow sequence is active pressure, not a safe sandbox: the kidnapping interrupts ordinary work, the sentry begins searching, a completed Hide makes the first sweep miss, and that borrowed time exposes the old hunter's campsite so the protagonist can search for the abandoned sword. The authored hunt currently checks at +1,500 seconds and again at +2,700 seconds from hunt start; Hide costs 1,200 seconds and the first sword search/retrieval costs 900 seconds, leaving a deterministic 600-second margin to initiate the existing encounter. The sentry searches again; if still unresolved he finds the protagonist regardless of the earlier hiding place. An unresolved hunt also controls the Hollow exits: starting travel away is intercepted before departure and enters the existing sentry encounter, so leaving for Bellhollow cannot erase a scheduled search. If the protagonist proactively engages and then abandons a cancellable Method while the hunt is active, the cancellation itself does not create a new safe window: the player may change approach, but remains forced into the existing sentry encounter. The sword remains physical loop state, while learned campsite/sword-location knowledge can make later loops faster.

Repeated combat should gradually reveal his habits without granting him cross-loop awareness. The emotional oddness comes from the protagonist knowing increasingly intimate details about someone who has never met them before.

A later Story pass can decide whether he is a mercenary, Vane retainer or bandit specialist. That choice affects how sympathetic later nonviolent routes should be.

## 5. Story spine and reveal order

1. **Ordinary walk.** Establish `{friend}` as a person and Bellhollow as home.
2. **Kidnapping.** The abductors want `{friend}` alive. No tower, Vane, sacrifice or apocalypse information yet.
3. **Chase and amulet.** The protagonist reaches the Hollow, binds the amulet and discovers the reset through death.
4. **Hollow repetition.** Resources, exploration, sentry failure, first mastery and the difference between knowing and executing.
5. **Bellhollow learning.** Teachers, economy, community and fragmentary memories of Vane.
6. **First catastrophe.** The world ends without explanation. The protagonist learns an approximate deadline only by surviving to it.
7. **Sentry graduation and forest route.** The protagonist earns access to the deeper investigation.
8. **Bandit camp.** Evidence proves commissioned delivery and points toward Vane's tower.
9. **Tower investigation.** Vane's belief becomes legible; `{friend}` is a living anchor in a working Vane believes will save the world. Act 1 should not reveal the ancient god or full prison cosmology.
10. **Rescue.** The protagonist interrupts the working and saves `{friend}`.
11. **The old deadline passes.** Nothing happens. This is genuine proof that the intervention mattered.
12. **Later catastrophe.** The world still ends. The protagonist now knows Vane was accelerating, not causing, the deeper failure.
13. **Reset.** `{friend}` is kidnapped again. The victory persists as knowledge, route mastery and access to later time—not as a permanently changed physical rescue.

### Unified Mana Theory: the tower experiment

Glyphs II and Sema's help open the gate; Glyphs III is the difficult solo alternative. Neither alone rescues the anchor. The experiment requires Glyphs II plus Transmutation I, Mana Control I and Mana Fusion I. Life II can substitute a direct binding measurement for the slate trial, not waive the four-school requirements. The Evocation III force route and existing completed-proof saves retain their prior rules.

The Soulscape is a remembered plan, not a mana bank. A slate stand-in and return witness compare an empty baseline with the phase regulator's recorded living sample. Following the bright inlet burns the strip: next loop the player remembers why the return matters. The records, two readings and design survive, and the research and signed order remain obtainable after the lock. To persuade Vane live on a later loop, draw six mana into a freshly built witness in the study and show him the return branch changing the outer ring before the lock. The demonstration interrupts the ritual; it does not explain the deeper catastrophe.

Mana Control I restores 0.15 mana per in-world minute up to a passive reserve of 12. Normal exertion and world time still apply. Idling or a paused screen generates nothing, and other sources can exceed the passive ceiling. Mana and the witness construct reset with the loop.

## 6. Repeated-loop evolution

Act 1 should gradually turn panic into choreography.

- Orchard/chase dialogue can compress through known timing without losing the option to spend emotional time with `{friend}`.
- The Hollow changes from unknown wilderness to a precise early-loop checklist.
- The sentry changes from terror to familiar opponent to optional obstacle.
- Bellhollow conversations become proof routes: the protagonist learns exactly what private fact, prediction or demonstration makes each person listen.
- The bandit camp becomes an investigation route with several approaches rather than a one-time reveal trigger.
- Vane eventually becomes someone the protagonist can confront with facts he has not yet discovered that morning.

The story should occasionally acknowledge the cost of this familiarity. Knowing exactly what somebody is about to say can be useful and lonely at the same time.

## 7. Act climax

The strongest emotional shape is:

**rescue → relief → expected doom fails to arrive → unexplored hours → later doom.**

The first miracle is not that the world is saved. It is that the protagonist reaches a time of day they have never lived before.

The later catastrophe preserves urgency while validating the rescue. Act 1 should end with a larger world becoming physically reachable because the protagonist both optimized the old route and stopped Vane from shortening the remaining time.

## 8. Later-act seeds

- Hollow shrine stones that are only understood after formal Glyph education.
- Dormant portal structures at the Hollow and tower.
- Vane's unknown source and unusual terminology.
- Bellhollow's bells and older tower relationship.
- The amulet's lack of a clear provenance.
- Wren/Kestrel noticing that the protagonist knows conversations before they happen.

## 9. Open questions

- Exact measurable property that makes Wren/Kestrel a strong anchor candidate.
- Exact identity/status of the west sentry.
- Whether and when repeated rescue becomes delegable rather than personally executed.
- Which specific clues about the prison are allowed in late Act 1 without stealing Act 2's investigation.
