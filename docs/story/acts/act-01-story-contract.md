# Act 1 Story Owner Contract — Failed Salvation, Knowledge and Reset Boundaries

**Godot field adaptation.** In [the playable Alder Vale](../../../games/hollow/alder-vale.md), the player chooses the only person with no innate power. Vane senses the extraordinary power of the other friend and orders the abduction. His survey misses the hero entirely. Only that survivor can bind the stolen seal. The player learns what Vane measured from the intake record. These casting and discovery rules apply to the Godot telling. The incremental game's shipped content remains separate.

**Status:** Story-owner decision record for PR #33.  
**Owner:** Agent 10 — Story & Worldbuilding.  
**Purpose:** resolve Story-owned implementation questions before Gameplay and Agent 00 make the remaining cross-discipline decisions.  
**Authority:** current shipped story and repository state outrank this document when it describes what already exists. Where this document conflicts with current authored Act 1 endings, the conflict is intentional and listed under **Shipped-story migration work** rather than silently treated as already implemented.

This document does **not** implement content, choose gameplay numbers, move the loop anchor, or claim that Story unilaterally decided the post-rescue reset mechanic. The final cross-discipline reset ruling is now settled and recorded later in this document: Wren/Kestrel physically resets, the rescue must be recreated in later loops, and learned knowledge/Mastery/Methods/route migration/Routine Compression progressively compress that obligation rather than making the physical rescue persist.

---

## 1. Current-story constraints

The new direction must preserve the strongest facts already authored in the game.

### Wren/Kestrel

Wren/Kestrel is the protagonist's best friend before becoming the rescue objective. Current orchard material already gives them ordinary-life texture that should remain canonical in spirit:

- curiosity about crows and small natural facts;
- an older brother whose boots are always in the doorway;
- Old Sema's badly remembered turnip joke;
- the insistence that a walk is allowed to go nowhere;
- the habit of making the protagonist look carefully before gathering or deciding.

During the kidnapping they try to make the protagonist run rather than follow. That is agency and character, not flavor to discard after the prologue.

The kidnapping is targeted. The abductors ignore ordinary valuables, are paid through the tower operation, and are instructed to deliver one living, undamaged captive. Merely reaching the Bandit Camp must not reveal the tower; the command-tent evidence earns that destination.

### Aldous Vane

Vane's old kindness is real. Bellhollow remembers a wizard who healed people, helped the village and was once regarded as useful rather than feared.

His ritual is careful, technically sophisticated work aimed at a large-scale mana problem. He believes he is acting to save people. The ritual chamber should therefore remain beautiful and precise rather than becoming a generic villain lair.

Current authored evidence already gives useful technical observations:

- glyph grammar and scale assumptions;
- living-anchor drift through heartbeat/breath;
- intake/dissipation imbalance;
- a scale remainder / extrapolation problem.

Those observations should be preserved. Their **old conclusion** must change.

### The amulet and loop

Binding the amulet establishes the temporal anchor; the current runtime correctly allows the first bound loop to continue until actual death/reset. The protagonist remembers across resets while ordinary NPCs do not.

Nothing currently earns a connection between Wren/Kestrel's ritual compatibility and the amulet. Do not create one merely because both are important to the plot.

### Knowledge leaks already present

Two shipped-story problems must be repaired in future content work:

- `dlg_wake` currently tells the protagonist Wren/Kestrel is being carried toward a tower before the command-tent investigation earns that fact.
- `evt_doom_warning` can infer a near-exact catastrophe warning without a legitimate in-world source.

Both violate the rule that future facts do not become player knowledge merely because engine/content data knows them.

---

## 2. Failed-salvation models considered

Story considered multiple substantially different explanations before choosing a direction.

### Model A — The Relief Anchor

Vane correctly observes mana scarcity, failing channels and increasing large-scale instability. An unknown intelligence earns his trust with predictions, formulas and techniques that demonstrably work. It teaches him to interpret ancient planetary restraints as obsolete restrictions choking the old ley-sea.

Vane builds a seven-ring working intended to relieve that obstruction. A living person with unusually stable magical response is used to phase-lock the working.

The hidden error is ontological, not merely arithmetic: the structures are restraints, not blockages. Increased flow is partly power crossing a containment boundary. Vane's ritual therefore weakens containment while producing local effects that appear to validate his theory.

**Fit:** strongest fit with the existing living-anchor, ley-sea, flow, glyph and Vane material.  
**Later Acts:** excellent; formal magic can reinterpret the same chamber instead of replacing Act 1 evidence.  
**Emotional effect:** Vane remains competent and morally responsible rather than stupid or secretly evil.  
**Gameplay hooks:** repeated measurement, evidence comparison, teacher/school reinterpretation, alternate ritual interruption Methods.

### Model B — The Sacrificial Fuse

Vane believes an approaching ley-network overload will destroy the continent. One compatible life can absorb or ground the surge and die in place of millions.

The deeper error is that the apparent overload is pressure in a containment system. Venting it through a living fuse reduces local readings while making the prison easier to breach.

**Fit:** strong for a living anchor and flow problem, weaker for the existing goal of restoring the old ley-sea.  
**Later Acts:** good but more familiar; risks reducing Vane's reasoning to a conventional trolley problem.  
**Emotional effect:** clear moral dilemma, but less intellectual tragedy than Model A.  
**Gameplay hooks:** compatible-candidate investigation, flow measurements, alternate grounding Methods.

### Model C — The Misread Maintenance Rite

Vane reconstructs fragments of an ancient emergency procedure whose surviving language appears to require surrendering a living anchor to restart a failing magical system. The unknown intelligence provides missing grammar and confirms the interpretation.

The historical text actually describes maintenance/replacement of containment infrastructure. The false translation turns restraint into release.

**Fit:** excellent for later Glyph/language archaeology, but requires more rewriting of current flow/evidence material.  
**Later Acts:** excellent research hooks.  
**Emotional effect:** makes Vane a victim of a sophisticated historical misreading, but risks shifting too much responsibility from his own choices.  
**Risk:** can slide toward “ancient prophecy says the child matters” if handled poorly.

### Story decision

**Recommend Model A — The Relief Anchor.**

It preserves the most existing material, gives Vane the strongest combination of competence and culpability, and makes later education reinterpret Act 1 rather than invalidate it.

---

## 3. The Relief Anchor contract

Vane has a technically competent but fundamentally false model of the world's magical decline.

An unknown ancient intelligence earns his trust by supplying **useful truths**:

- correct predictions;
- working magical techniques;
- forgotten relationships between old structures;
- formulas that improve real local problems.

Only after establishing that credibility does it frame the planetary “bindings” as failed circulation that must be relieved.

Vane believes:

> depleted magical reservoir → obstructed bindings → restored circulation → world stabilizes.

Reality is closer to:

> imprisoned power → containment structure → increasing leakage/pressure → failing restraints → eventual breach.

Act 1 must not yet reveal that full reality. It may only prove that Vane's model does not account for what the ritual is actually doing.

The intelligence deceives Vane about the world. It does **not** make the moral choice for him.

Earlier versions of Vane's anchor work may have sought a nonlethal solution. By the time he orders the abduction, however, he knows terminal coupling will kill the anchor and proceeds because he believes one death prevents millions.

That is the line Vane crosses.

---

## 4. Why Wren/Kestrel is selected

Wren/Kestrel is **not** a chosen one.

Their relevant property is unusually low **phase drift under an imposed magical field**. Their heartbeat, breathing, fear and ordinary biological variation perturb the field less than most candidates, making them unusually suitable for stabilizing Vane's seven-ring working.

They are not perfectly stable. That residual drift is important: it supports the existing living-anchor evidence showing that Vane has treated a living system as more static than it really is.

There are other viable candidates.

Wren/Kestrel is selected because they:

- meet the compatibility threshold;
- are healthy;
- live near enough to the operation;
- can be abducted before the required ritual window;
- have an ordinary routine the network can exploit.

The bandit instruction **living, undamaged** is technical: injury would increase instability and could make the anchor unusable.

The cruelty is precisely that the universe did not choose Wren/Kestrel. Logistics did.

---

## 5. Why the attempted salvation fails

Vane's failure is not “he forgot to carry a remainder.”

His arithmetic and experimental anomalies remain valuable because they show that the working does not behave according to his claimed model. They are clues that his boundary conditions and system definition are wrong.

The living anchor creates a stable local path through what Vane believes is obstructed circulation. The ritual may therefore produce a **real increase in local magical flow**. That apparent success helps explain why a competent wizard continues to trust the model.

But part of the increased flow crosses ancient restraints. Completing the ritual weakens containment and accelerates the deeper catastrophe.

Stopping it prevents that acceleration.

The world still ends because the deeper system was already failing before Vane's intervention.

What Vane lacks is not one number. He lacks:

- the true topology of the old ley/binding network;
- the distinction between channel and restraint;
- the true source of the energy he measures;
- the long-term boundary conditions of the planetary system;
- the nature and purpose of the ancient containment structure.

Act 1 should not answer those questions. It should prove that they now need answering.

---

## 6. Wren/Kestrel remains a person

Act 1 must care about Wren/Kestrel independently of the apocalypse.

Current orchard scenes are a good foundation; future Story content should add agency after the kidnapping rather than replacing those scenes.

During captivity, plausible agency includes:

- observing guard routines;
- remembering fragments of Vane's conversations;
- resisting or delaying a preparation step when possible;
- noticing details the protagonist is too focused to see;
- confronting Vane directly rather than remaining unconscious through the entire climax.

After rescue, Wren/Kestrel should remain active for enough of the current loop that the victory can breathe. They can be relieved, frightened, angry, skeptical and useful simultaneously.

Their post-rescue usefulness should stay grounded in the character already authored: observation, social courage, ordinary knowledge and the ability to remind the protagonist that people are not merely components in an optimized route.

A successful Act 1 should therefore feel like a real victory **before** the later catastrophe arrives.

---

## 7. Act 1 knowledge order

Story owns the legitimacy of knowledge. Implementation must not expose a fact merely because it exists in content.

| Stage | Facts that may be exposed | Facts that must remain hidden | Believable sources | Journal-worthy persistent knowledge |
| --- | --- | --- | --- | --- |
| Before loop understood | Wren/Kestrel was deliberately targeted; abductors wanted them alive | tower, Vane, ritual, catastrophe, amulet purpose | raid, chase | targeted kidnapping; chase landmarks |
| After first reset | death/reset returned protagonist to amulet anchor; memory persisted | why the loop exists; tower destination; apocalypse | direct reset | reset fact; repeated local events |
| Learning the Hollow | resources, shelter, sentry existence, observed patrol/combat behavior | unseen sentry attacks; hidden Methods; ritual | exploration, observation, failed attempts | Hollow POIs; observed tells; route knowledge |
| Before catastrophe witnessed | Bellhollow, Vane's historical reputation and whatever current investigation legitimately finds | world-ending deadline; Vane as cause; exact doom time | NPCs, records, exploration | Vane was once a benefactor; amulet folklore |
| After witnessing once | the world can end; exact time and sensory signature for the witnessed ending | other endings; cause | direct witnessing | countdown for the witnessed ending; observed phenomena |
| After accumulating evidence | recurring precursors and why this ending repeats | full cause/prison/entity | repeated observation, measurements, records | corroborated timing; precursor evidence |
| Bandit investigation | paid living delivery; tower destination; organized commission | ritual purpose; sacrifice mechanics; entity | command tent, ledger, eavesdropping/capture | delivery order; Vane/tower connection |
| Approaching rescue | Vane is attempting to prevent a disaster; Wren/Kestrel is a living anchor; ritual manipulates large-scale flow | imprisoned entity; source of magic; full prison | tower notes, chamber, Vane | Vane's stated theory; anchor role; anomalies |
| Sacrifice motive learned | terminal coupling is lethal; Vane knows; Wren/Kestrel was selected for low phase drift | full deeper cosmology | Vane, private drafts, ritual records | compatibility reason; Vane's moral choice |
| After rescue and later catastrophe | stopping the ritual changed the outcome at the expected old deadline; deeper catastrophe still occurs | full cause unless later Acts earn it | direct causal comparison | Vane accelerated rather than caused the deeper failure |

Specific current defect: `dlg_wake` must not name the tower before `topic_wizard_trail`/the command-tent evidence legitimately establishes it.

---

## 8. Catastrophe knowledge contract

Gameplay currently preserves the opening **fixed 48 in-loop hour** catastrophe baseline. Story does not contest that decision.

The protagonist's knowledge is separate from the engine's knowledge.

### Unknown

Before witnessing or legitimately learning about the catastrophe, show ordinary time only. Ominous phenomena may be observed without labeling them as a countdown.

### Remembered catastrophe

Dying to a catastrophe teaches its exact repeatable time. From the next loop, the HUD can count down to that ending while its world state still applies. Records or instruments can corroborate the observation and explain the precursors; they are not required to remember when it happened.

After an intervention changes the causal world state, the old prediction becomes historical evidence. The replacement countdown stays hidden until that ending is experienced. Knowing one outcome is not knowing them all.

### The rescue estimate

Discovering Wren or Kestrel after terminal coupling teaches a rough window, not an exact time. The fading apparatus provides the estimate; the living-anchor evidence and phase regulator can turn it into an exact countdown. The quiet boundary itself tells a player elsewhere nothing.

Gameplay/Agent 00 have now ratified a separate **36-hour terminal-coupling boundary** for Wren/Kestrel. Story's obligation is to provide a legitimate evidence/reveal path for that urgency without granting the protagonist engine precision prematurely. The physical rule is strict: prevention must already have completed before the 36-hour boundary; Story must not imply that merely beginning the rescue before that point is sufficient.

---

## 9. Teacher / NPC narrative contract

Teachers are people with professions, obligations and standards. Gameplay owns the numerical effect of instruction; Story owns why instruction exists.

| Character | Plausible expertise | Why they teach | What they ask from the protagonist | What repeated loops streamline | What they do not remember |
| --- | --- | --- | --- | --- | --- |
| Maren | herbs, First Aid, practical Life foundations, local patients | usefulness and judgment matter | sorting, gathering, assisting real treatment | patient order, supply locations, preparation | every prior lesson/reset |
| Poll | Tool Use, mechanisms, practical Magitek | knowledge should be explained, not hoarded | diagnose/repair useful village machinery | parts, failure modes, assembly | prior demonstrations |
| Old Sema | literacy, simple Glyphs/wards, local records | precision and preservation of knowledge | copy/read correctly; prove attention | exercises, document locations | prior lessons |
| Serah Rook | footwork, safe weapon handling, road-guard combat | keep people alive rather than create duelists | drills, restraint, safe handling | drill sequence and proof of competence | prior training loops |
| Toren Vale | tracking, spoor, hunting routes, forest judgment | observation is a craft | notice signs; admit uncertainty; demonstrate in field | sign locations and movement patterns | prior field lessons |

A lesson should normally give the protagonist something self-teaching could not supply: correction, vocabulary, an external standard, guided practice, dangerous oversight or access to deeper knowledge.

NPCs reset. Later loops can make the protagonist astonishingly efficient at proving competence, but the teacher experiences that proof for the first time that loop.

---

## 10. Hollow / sentry narrative learning contract

The sentry should demonstrate the distinction between several systems without granting precognition.

### Discovery

The protagonist learns that the sentry exists, where he watches and which routes/patrol positions can be observed.

### Understanding / knowledge

Observation or survival in combat can establish facts such as stance, attention, pursuit behavior and specific attacks already witnessed.

### Skill

General combat Skills such as Footwork/Swordsmanship provide transferable technique: distance, balance, guard, recovery and timing.

### Exact Mastery

Repeated encounters teach this particular opponent: a shoulder tell, an overcommit, recovery cadence, preferred follow-up or pursuit habit.

Exact Mastery has a finite endpoint because eventually there is no useful repeatable sentry-specific information left to learn.

### Method

A Method is the solution used this loop: sword fight, slip past, equipment, magic, social leverage or another authored answer.

**Hard narrative rule:** no Journal entry, narration, mastery presentation or UI may reveal a sentry behavior the protagonist has not observed or validly inferred. Empty future slots, total hidden pattern counts and undiscovered Methods also leak information and should remain absent.

The sentry resets and does not remember the protagonist. The protagonist's increasingly intimate knowledge of a stranger who is meeting them for the first time is part of the emotional texture.

---

## 11. Post-rescue physical reset options

Story does not unilaterally select the final system.

### A — Repeat the full rescue every physical loop

Most literal use of current reset rules, but high risk of turning the emotional core into mandatory maintenance in later Acts.

### B — Personal rescue becomes heavily compressed

The physical event still happens, while learned travel, proof, Methods, exact Mastery and Routine Compression make it practiced choreography.

### C — Earn delegation / coordination

The protagonist eventually knows how to convince trusted people quickly enough that they can act while the protagonist pursues another objective. Reset NPCs still need current-loop proof/conditions.

### D — Move the loop anchor

Mechanically clean but narratively expensive. Story does not recommend changing the anchor merely to erase repetition; doing so would require major amulet lore and an Agent 00 decision.

### E — The optimal rescue migrates earlier

The first victory may require the tower. Later knowledge can allow interception at the camp, during transfer, before ritual setup or through a proof route that aborts the operation earlier.

### Cross-discipline ruling

**B + E are canonical for the implementation contract.** Wren/Kestrel physically resets; later loops recreate the rescue, while knowledge, Methods, exact Mastery, route migration and Routine Compression can move the successful intervention earlier and make it dramatically cheaper. Manual replay remains available.

**C remains a possible later earned option**, but its timing and requirements are genuinely unresolved. **D is not adopted** as a convenience solution; moving the loop anchor would require a separate future Story + Gameplay + Agent 00 decision.

---

## 12. Shipped-story migration work

Future Story implementation must explicitly handle these contradictions:

- `dlg_ending_plead` currently says the anchor is “held safely”; the new premise requires Vane to know terminal coupling is lethal.
- `dlg_scale_error` currently frames the central failure as arithmetic at the wrong scale.
- `evidence_unified_proof` currently proves the ritual itself consumes the continent and calls the conclusion simple arithmetic.
- `dlg_ending_argue` states that the doom clock is “Not paused — stopped.”
- `dlg_ending_fight` likewise treats physical interruption as complete salvation.
- current successful endings set `campaignComplete`, preventing the proposed post-rescue victory and later catastrophe from existing.
- `evt_doom_warning` exposes unjustified catastrophe precision.
- `dlg_wake` leaks the tower before investigation earns it.
- current Wren/Kestrel content provides little agency after kidnapping and no sustained post-rescue companion phase.
- the current four-evidence structure reaches the wrong final conclusion; preserve the observations and rewrite the causal interpretation.
- amulet prose that sounds as though the artifact has been “waiting for” this protagonist must not silently become chosen-one cosmology.
- `src/content/index.ts` runtime story mutations remain authoritative today; future authoring should reduce hidden narrative mutation where the normal content/event system can express the truth.

None of those changes are implemented by this documentation PR.

---

## 13. Decisions explicitly handed to other owners

### Agent 20 — Gameplay Mechanics & Balance

Agent 20 has resolved the Act 1 timing/learning questions relevant to this Story contract:

- uncorrected catastrophe: 48h from loop start; corrected post-prevention catastrophe: absolute 120h from loop start;
- Wren/Kestrel terminal coupling: qualifying prevention must complete at `< 36h`; exact-boundary completion is too late; intermediate progress buys no partial extension;
- observation can grant sentry Knowledge, while exact Mastery requires execution/practice;
- Skill and exact/group Mastery remain mechanically distinct.

Remaining Gameplay/Story coordination concerns are:

- what authored evidence earns precise HUD knowledge of the 36h, 48h and 120h timings;
- when a rescue/interception sequence becomes eligible for a Compound Action/Routine and what failure/risk remains visible;
- whether repeated physical rescue creates enough late-game maintenance burden to justify later delegation, if delegation is approved.

### Agent 00 — Planner / Game Director

Agent 00 must make the final cross-discipline rulings on:

- whether and when later delegation of a solved rescue is permitted;
- whether moving the loop anchor is ever an allowed future story intervention;
- how much of later-Act implementation detail should remain reserved while Acts 2–3 stay approved long-arc direction;
- whether Vane becomes a recurring reluctant collaborator after Act 1;
- whether the long-term catastrophe should ultimately be treated as one solvable physical cause or leave room for later loop/causality redefinition.

The settled Relief Anchor, physical reset, manual replay, 36h coupling and 48h→120h Act 1 timing contracts must not be reopened by implementation.
