# Act I voices

The playable material below refers to the composed Act I content, including the Bellhollow and Forest Path errands and the fieldwork encounters. **Author direction** describes how to write new scenes. The [Act I brief](../acts/act-01-the-hollow.md) and [story contract](../acts/act-01-story-contract.md) hold the fuller backstories and reveal order.

## The two at the orchard

### The protagonist

**On screen.** The child follows on foot after the orchard raid. The opening gives the player room to run for help or keep following. The protagonist takes their friend's lesson about looking carefully into the search at Creek Ford.

**Author direction.** Keep their speech short and responsive early on. Their growing confidence comes out in increasingly specific questions and decisions. Under pressure, let their loyalty turn into haste, or their practiced efficiency make them miss what a person in this loop is feeling. Keep room for the player's choice. See [`dlg_orchard_evening`](../../../src/content/story/orchard.json) and [`dlg_creek_trail_found`](../../../src/content/prologue-expansion.json).

### Wren or Kestrel

**On screen.** The protagonist's best friend notices what others walk past and enjoys catching the protagonist up. They talk about crows, their brother's boots, Sema's turnip joke, and slowing down on a walk. Under threat, their first concern is getting the protagonist clear.

**Author direction.** Curiosity becomes impatient affection. Use the rhythm of a bold claim, an ordinary detail, and a teasing correction. “Nowhere. That is the entire point of a walk.” They notice when the protagonist answers a conversation they have yet to have. After a rescue, give them things to want of their own. Use `{friend}` in prose and `best_friend` for dialogue so both names retain this voice. See [`dlg_walk_crows`, `dlg_walk_boots`, and `dlg_walk_pace`](../../../src/content/story/orchard.json), and [`dlg_ending_argue`](../../../src/content/story/tower.json).

**Private reveal.** Their suitability for the ritual is a measured property and a matter of timing. The player earns that explanation through evidence at the tower.

## Bellhollow and Forest Path

### Maren the Herbalist

**On screen.** Maren treats wounds and makes dressings with the protagonist. She can point out two similar caps and admit the part she forgot. She puts Bram in her spare bed. Her memory of Vane healing her mother is an account of the man she knew.

**Author direction.** She wants a patient cared for and has little patience when a method becomes more important than that patient. Give her practical verbs and one observation a person can check. She states the limits of her own knowledge as plainly as the things she knows. “I’ve made him a bed. Let him lie for now.” See [`dlg_mycology_lesson` and `lore_vane_kindness`](../../../src/content/story/bellhollow.json), [`topic_alchemy_trail_dressing`](../../../src/content/story/wild-herbs.json), and [`dlg_bram_in_bed`](../../../src/content/story/forest-path.json).

### Poll the Tinker

**On screen.** Poll tries to keep work moving without fuel, loses track of the odd tally, and shares bread and a piece he already grooved for Orren. If the player brought the charcoal and Toren brings Bram in, Poll takes coals to Maren.

**Author direction.** He wants to see how the thing works and ends up with several jobs open at once. He thinks aloud in a chain of physical results, then remembers the human errand attached to the part in his hand. “Still dry. That’ll take a spark. Let me cross her off before I forget.” See [`dlg_poll_charcoal_order` and `dlg_poll_charcoal_delivered`](../../../src/content/story/local-errands.json) and [Bellhollow's errands](../../gameplay/bellhollow-map.md).

### Old Sema

**On screen.** Sema needs a mature silver-gill inkcap for its lasting stain. He shows the failed stain on a wrong cap and opens his cabinet once he has the specimen. His notes direct the protagonist to a small trial before a larger glyph. The friend remembers his bad turnip joke.

**Author direction.** He wants students to see what is actually on the page. He is exacting enough to let a hasty reader sit with an error until it becomes visible. Use short imperatives, differences a student can reproduce, and occasional dry humor. “See the paper? Wet, then clear.” The reason the player gains access and what they can demonstrate afterward are separate beats. See [`dlg_sema_commission`, `dlg_sema_wrong_cap`, and `dlg_magic_cabinet_opened`](../../../src/content/story/bellhollow.json).

### Serah Rook

**On screen.** Serah asks to see the sword form as the protagonist actually uses it. She notices overreach before balance and guard fail, and uses the same attention to weight in quiet footwork.

**Author direction.** The act brief casts her as a retired road guard who wants people to survive an ugly encounter. She can be impatient with anyone performing bravery for an audience. Keep her words precise and sequential, meant for a body in motion. “Measure first. Recover before you reach again.” The damaged knee and escort career come from the author brief. See [`dlg_serah_swordsmanship_demo_complete`, `dlg_serah_swordsmanship_lesson_complete`, and `dlg_serah_quiet_footwork_lesson_complete`](../../../src/content/story/bellhollow.json).

### Toren Vale

**On screen.** Toren teaches from tracks, wind, cover, and the work a tool actually does. He has cleared the path for Bram before. During the evacuation he is occupied with the handcart and returns to his stall afterward.

**Author direction.** He wants an honest reading of the ground before anyone acts on it and can wait out a pupil who is telling a better story than the evidence. He uses short lists for instruction. He gets more talkative when putting someone to work or seeing them safely through. “Wind first. Cover second. Somewhere to run before either.” See [`dlg_tracking_lesson` and `dlg_hunting_lesson`](../../../src/content/story/bellhollow.json), and [`dlg_bram_handcart`](../../../src/content/story/forest-path.json).

### Brandon

**On screen.** A thief works the lanes behind the cooperage. He moves with the clatter of the hoops and notices the protagonist when they step in the quiet. He gives his name after the catch and later teaches Slow Breath.

**Author direction.** He has a dry voice and is exact about the single sound that gave someone away. Let him notice patience before he offers advice. Serah corrects where the foot takes weight. Brandon teaches when it is safe to take a step. See [Brandon's scenes](../../../src/content/skillTechniques.ts).

### Bess Orm

**On screen.** Bess gets Poll's load under the alder roots after a pin snaps, notices the caught cloth while looking for the pin, and lends the protagonist her spare sack. The rescue can make use of the sack in the same loop.

**Author direction.** Write her attention to the condition of the load and the fairness of the tally. She corrects an error directly and does a quiet favor in the middle of giving directions. Keep the Forest Path clue at the level of what she saw. “A wet load won’t take a spark.” See [`dlg_bess_charcoal_shelf`](../../../src/content/story/local-errands.json).

### Orren Pike

**On screen.** Orren needs his warning to carry along the north road. He knows what can be salvaged from the old guide, remembers Vane fixing the bell after a flood, and can clear the lane when Toren signals for help.

**Author direction.** He measures a job by who can hear and act on the result. Let him start from what has served the village before, then look for the cheapest sound repair. His thanks come through practical hospitality. “It has a voice right here. I need it to have one out on the road.” See [`dlg_pike_rope_guide` and `dlg_pike_tests_bell`](../../../src/content/story/local-errands.json), and [`dlg_bram_handcart_with_bell`](../../../src/content/story/forest-path.json).

### Bram

**On screen.** The wounded man is found under the split yew. Toren takes him and his satchel to Maren if the protagonist acts in time. He first speaks after Day 1 and the successful rescue of the friend in the same loop. He then says he carries letters to Ashcourt and gives the protagonist a reason to ask for his cousin Nella.

**Author direction.** He measures the kindness through the care taken with his bag. Write his dry humor as working familiarity with the road and the people along it. “Tell her the satchel got back with its owner. She’ll say that’s the usual arrangement.” Before he wakes, Toren, Maren, or observed details can carry the scene. Nella is a lead from Bram's account. Her own voice is open. See [`dlg_bram_ashcourt_courier`](../../../src/content/story/forest-path.json).

### The witch

**On screen.** Maren's referral leads to a practitioner treating a hare. The witch lets the hare pull away, teaches the difference between its own pulse and the working, and eventually tells the protagonist what happened when a working continued after she took her hands off it.

**Author direction.** She wants an apprentice to know when to let go. Her own habit of holding on too long makes her direct about mistakes. Ground her voice in an object someone can touch and a sensation they can check. “There, under my thumb. That beat is yours.” Keep her public name as the witch. See [the hare's binding](../../../src/content/scrollQuestFirstHalf.ts) and [`dlg_magic_teacher_terms` and `dlg_magic_basin_lesson`](../../../src/content/magicFieldwork.ts).

## The abductors and the tower

### Bandit and the west sentry

**On screen.** The `bandit` speaker issues terse directions, calls the captive cargo, and talks about tower coin. The west sentry is an unnamed man doing a job on the one route the protagonist needs. The shared speaker label supplies no individual identity for every line.

**Author direction.** Lead with a job, a person giving the orders, or the terms somebody was paid for. A character who wants their pay and wants to know as little as possible about the child can still notice or resent particular cruelty. Let the protagonist learn the sentry's habits firsthand. His name and standing with Vane's network remain open. See [`dlg_ambush` and `dlg_camp_reveal`](../../../src/content/story/bandit-camp.json) and [`dlg_bandit_drops_amulet`](../../../src/content/prologue-expansion.json).

### Aldous Vane

**On screen.** Bellhollow remembers a man who healed Maren's mother and mended the storm bell without a fee. At the tower he speaks with the care of someone convinced he knows what a delay will cost. His own authorization and the confrontation establish that he knowingly accepted the sacrifice.

**Author direction.** He wants to save the people his model says are in danger. His habit of making the necessary decision for everyone eventually trumps their consent. He can speak gently while following a cruel conclusion. He takes measurements and counterexamples seriously enough to stop if shown that the reasoning fails. “I know what terminal coupling costs. I signed the order.” See [`dlg_vane_authorization`, `dlg_ending_plead`, and `dlg_ending_argue`](../../../src/content/story/tower.json), and [`lore_vane_kindness`](../../../src/content/story/bellhollow.json).

**Private reveal.** Vane's unnamed source earned trust with useful truths and fed him a false account of the bindings. Act I can expose his reasoning, his responsibility, and the effect of stopping him. The source's identity and the deep purpose of the bindings belong to the later reveal sequence.

## Local characters still in outline

These people come from the [Act I gazetteer](../areas/act-01-gazetteer.md). The proposed parts give a starting point for voice. Additional history and on-screen encounters remain open.

| Person | Proposed role and voice cue |
| --- | --- |
| Mira Pell | Orchard foreman who knows both children well enough to call their bluff about a chore. |
| Harl Wen | Drover who notices traffic without assuming anyone would need his account. |
| Eda Ro | Fisher who cares about a missing eel basket and has an eye on what moves upstream. |
| Lio Fen | Teenager poaching to feed younger siblings after a poor harvest. Begin with what there is to eat. |
| Sella Marr | Reed-cutter who lost a brother to a deceptive pool and expects warnings about it to be taken seriously. |
| Jessa Quill | Proposed miller who measures Poll's ingenuity by how many handles his work adds. The current mill encounters use occupational labels. |
| Nera and Pell Ash | Shepherd siblings who disagree about whether spotting a trail takes skill or common sense. Their individual positions and voices remain open. |
| Derric Holt | Former quarryman and watchman with a bad shoulder and a worker's ear for hand-waving about stone. |
| Mave Tern | Smuggler whose attention is on untaxed spirits and the risks of moving them. |
