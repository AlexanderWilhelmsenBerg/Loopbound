# Agent 10 — Slice 11 Story & Worldbuilding handoff

**Status:** Story planning only  
**Owner:** Agent 10 — Story & Worldbuilding  
**Workspace:** `mcp/slice-11-readiness` / Forgejo PR #13  
**Objective:** Rescue / failed-salvation reveal / Act-1 acceptance

## 1. Exact reviewed state

Story reviewed Forgejo as the repository authority.

- `main`: `3ef3f10997da2ea12306f3669ef120cc38e02d63`, the merge of Slice-9 implementation PR #12.
- Slice-9 implementation PR #12 final implementation HEAD: `b61730d7c0a954a1fc14e1f6f04d1b3e9dfe94bb`; merged.
- Slice-10 planning PR #11 is merged. Its integrated contract declares Slice 10 implementation-ready and explicitly excludes Slice-11 rescue/reveal facts.
- Slice-10 implementation PR #14, `mcp/slice-10-implementation`, advanced during this planning pass. Story reviewed candidate HEAD `d6078fd63138b948951af1ee58effd7e96754494`, base `3ef3f10997da2ea12306f3669ef120cc38e02d63`, 7 commits ahead / 0 behind at that snapshot. Its 7 changed files implement the generic conditional TravelEdge base-time resolver/validation, the four Bellhollow Back Lanes overrides/discovery copy, and Maren wound treatment. No Slice-11 rescue, Relief Anchor, Vane-evidence, terminal-coupling, 36h/120h or Act-1-ending content appears in that reviewed diff. The candidate is partial/in progress and has not yet received independent Slice-10 acceptance.
- Slice-11 shared planning PR #13 uses `mcp/slice-11-readiness`.
- At Story finalization, `20-gameplay.md` and `30-ux.md` were not yet present. Per the parallel-specialist rule, Story does not wait for them; Agent 00 owns later reconciliation.
- The existing unrelated open issue #8 concerns UI flicker and is not a Story dependency.
- The current `main` push checks for the required core/static, tests, Playwright and production-audit lanes were green at the reviewed exact HEAD. Planning PR checks are not implementation acceptance.

Story read the current `AGENTS.md`, `.claude/agents/storyboard.md`, `plan.md`, `docs/story/acts/act-01-the-hollow.md`, `docs/story/acts/act-01-story-contract.md`, `CI_CHECKS.md`, the merged Slice-10 integration contract, current Act-1 story packs, the authoritative `src/content/index.ts` runtime composition, current climax tests and the current loop-end narration.

**Dependency gate:** final Slice-11 implementation readiness still requires Agent 00 to refresh and reconcile this handoff against an independently accepted Slice-10 implementation. Story is READY independently of that cross-discipline gate.

---

## 2. Story outcome

Slice 11 completes the emotional promise of Act 1:

> **Save Wren/Kestrel.**

The rescue is real. It is not a trick, dream, permanent off-screen abstraction or chosen-one reveal. Wren/Kestrel survives the current loop because the protagonist physically prevents terminal coupling before it becomes irreversible.

The victory then produces two discoveries:

1. the old catastrophe window passes and the world continues, proving the rescue and intervention mattered;
2. the world still ends later, proving Vane was accelerating a deeper failure rather than causing the whole problem.

The natural Act-2 question is:

> **If Vane was making it worse, what was already failing before he touched it?**

Act 1 does not answer that question.

---

## 3. Locked character truths

### Wren/Kestrel

Keep the current orchard person intact: crows, the brother's boots, Sema's bad turnip joke, the walk allowed to go nowhere, and the habit of looking properly before deciding.

Wren/Kestrel is **not chosen, prophesied, amulet-linked, uniquely magical or cosmically important**.

Their technical compatibility is unusually low **phase drift under an imposed magical field**. Several people satisfy Vane's viable range. Wren/Kestrel is selected because they are viable **and** healthy, nearby, predictable in routine and abductable before Vane's operational window closes.

The cruelty is mundane:

> **The universe did not choose Wren/Kestrel. Logistics did.**

“Living, undamaged” is a technical transport condition. Injury increases biological variation and field instability and may disqualify the anchor.

Wren/Kestrel should remain conscious enough during captivity to contribute ordinary observation. They do not become a magic expert. They can notice that the amber pressure tightens before a mechanical click, remember a phrase Vane repeated, or tell the protagonist which brace changes temperature. When the field finally drops, they should help get themselves out rather than remaining an inert object carried through the entire climax.

### Aldous Vane

Vane's old kindness remains true.

Keep `lore_vane_kindness`: Maren's memory of him healing her mother for nothing is exactly the kind of evidence the act needs. Keep the ritual chamber beautiful. Keep `lore_ritual_purpose` in spirit: Vane is trying to restore a mana-starved world.

His want, flaw and culpability are now explicit:

- **Want:** prevent the catastrophe he believes he has diagnosed.
- **Flaw:** once convinced an outcome is necessary, he treats consent and individual lives as variables in a larger calculation.
- **Culpability:** by the time he authorizes the abduction, he knows terminal coupling will kill the living anchor and proceeds anyway.

The unknown ancient intelligence deceives him about the world, not about the human cost.

Act 1 may show a short dated validation trail in Vane's notes: predictions that proved correct, a ward stabilized as described, a depleted local channel temporarily restored. That establishes how trust was earned without identifying the source. The source remains an unnamed correspondent, voice, recovered instruction or equivalent ambiguous referent. Do not name the imprisoned entity or imply that Vane understands its true nature.

---

## 4. Evidence audit and required reveal order

The current content already contains useful scaffolding. Slice 11 should complete and migrate it rather than replace it with one exposition scene.

| Reveal | Current carrier | Slice-11 Story ruling |
| --- | --- | --- |
| 1. Deliberate candidate selection | Orchard kidnapping takes only `{friend}`; runtime-patched `act_search_command_tent` / `dlg_camp_trail_found` earns the written delivery order | **Keep and strengthen minimally.** The command-tent order should identify `{friend}` or an unmistakably specific orchard target and forbid substitution. Bandits need not know why. |
| 2. Living / undamaged requirement | `lore_bandit_ledger`: “cargo, living, undamaged” | **Keep.** Reinterpret explicitly as technical handling, not mercy. The camp does not yet explain the magic. |
| 3. Low phase drift and non-uniqueness | Not currently authored | **Add one tower screening record.** It shows multiple screened people, more than one marked viable, and `{friend}` selected for low imposed-field drift plus health/proximity/window. No prophecy, bloodline or amulet link. |
| 4. Terminal coupling is lethal | `act_read_anchor_bindings` / `evidence_living_anchor` currently only says living drift compounds | **Expand this existing investigation.** Life-reading shows a one-way terminal-lock stage after which safe decoupling is impossible and the anchor dies. This teaches lethality from the mechanism, not from Vane's confession. |
| 5. Vane knows | Current `dlg_ending_plead` incorrectly says “held safely” | **Add a separate signed authorization / margin note in Vane's hand.** It acknowledges that the anchor will not survive terminal coupling and nevertheless orders continuation because he believes millions are at risk. This is the moral evidence. |
| 6. Ritual increases local flow | `act_trace_mana_flows` / `evidence_flow_imbalance` | **Preserve, but correct the interpretation.** The protagonist measures a real local flow increase matching Vane's prediction, alongside an unaccounted boundary/source term. The apparent success is why Vane keeps believing. |
| 7. Vane interprets that increase as relief | `lore_ritual_purpose`, Vane's chamber line about the “sea” returning, Maren's memory | **Keep and connect.** Vane's notes call the local result restored circulation/relief. A small validation-history note may show earlier useful successes that earned trust. |
| 8. Evidence disproves Vane's model | Current grammar/anchor/flow/scale/unified evidence reaches the wrong “one arithmetic error destroys continent” conclusion | **Preserve observations; rewrite conclusion.** The working treats ancient boundaries as channels, produces energy/flow the closed-channel model cannot account for, and behaves differently at system scale. The evidence proves Vane's model is incomplete/false, not what the true cosmology is. |
| 9. Stopping it changes catastrophe timing but does not solve catastrophe | Current successful ending immediately stops the “doom clock” and ends the campaign | **Replace with lived causal evidence.** After successful prevention, the previously expected catastrophe window passes. Much later, catastrophe still occurs. Only that comparison establishes “bought time, not salvation.” |

### Minimum evidence objects

Use existing stable Journal IDs where their persisted identity can survive a semantic migration:

- `topic_ritual_anchor` remains the first “`{friend}` is a living component” fact.
- `evidence_glyph_grammar` remains, but its text should describe a structural assumption about bindings/boundaries rather than a magic typo that alone ends the world.
- `evidence_living_anchor` remains and should carry biological drift plus the lethal terminal-lock mechanism.
- `evidence_flow_imbalance` remains and should explicitly include the **real local increase** plus the unaccounted source/boundary behavior.
- `evidence_scale_error` may keep its legacy ID for save compatibility, but its player-facing title/text should become a **missing-boundary / invalid-system-model** finding rather than “Vane forgot a remainder.”
- `evidence_unified_proof` remains, but now proves: **Vane's Relief Anchor model cannot explain its own measurements and the intervention is worsening the instability it claims to relieve.** It does not prove the imprisoned-entity cosmology.

Add the smallest new retained evidence needed for facts the existing IDs cannot honestly carry:

- **candidate-screening evidence** — multiple viable candidates; `{friend}` low drift + practical selection;
- **Vane-authorization evidence** — Vane knew terminal coupling was lethal when he ordered the abduction.

Do not merge those into one “everything you need to know” folio. One explains *why this child*. The other proves *what Vane chose*.

---

## 5. Reframing the four existing technical investigations

### `act_study_ritual_rings` / `evidence_glyph_grammar`

Keep the masterwork quality. The problem is not that Vane is an incompetent glyph writer.

The rings encode an assumption: crossings Vane calls obstructed channels are treated as if opening them simply continues circulation. The grammar has no adequate representation of what lies beyond that assumed system boundary.

The current “undefined scale constant” may remain as an anomaly, but it must no longer be framed as the single fatal typo.

### `act_read_anchor_bindings` / `evidence_living_anchor`

This becomes the strongest physical evidence around Wren/Kestrel.

The protagonist learns:

- living anchors drift with heartbeat, breath, fear and injury;
- Wren/Kestrel drifts unusually little, but not zero;
- the coupling sequence has a terminal lock;
- after terminal lock, the working no longer has a safe release state for a living body.

This is where the protagonist first understands that “living” was never synonymous with “surviving.”

### `act_trace_mana_flows` / `evidence_flow_imbalance`

Do **not** turn this into “the ritual fails immediately.”

It works locally.

Channels near the working brighten. A depleted local flow rises. Vane predicted that. The problem is that the measured input/output cannot be reconciled with his claimed closed circulation model. Something is crossing a boundary his theory calls mere obstruction.

This is a falsification clue, not the cosmology reveal.

### `act_run_scale_calculation` / legacy `evidence_scale_error`

Remove “he did the math at the wrong size” as the central explanation.

Scaling Vane's model exposes that the boundary conditions do not close. The residual is evidence that the model is missing part of the system. Changing one coefficient cannot fix it.

A suitable protagonist conclusion is:

> “The numbers aren't telling me which constant he got wrong. They're telling me his diagram leaves something out.”

Do not answer what.

---

## 6. Vane motive and culpability — exact proof shape

Three independent strands must survive route order:

1. **Prior kindness:** `lore_vane_kindness` and Bellhollow testimony establish that helping people is not a cover story invented for the climax.
2. **Sincere world-saving theory:** `lore_ritual_purpose`, flow measurements and dated validation notes show real symptoms, useful prior successes and Vane's belief that he is restoring circulation.
3. **Conscious lethal choice:** a signed private authorization proves he understood terminal coupling kills the anchor before ordering the abduction.

The third strand must not be softened.

Recommended line for the authorization, in Vane's terse technical voice:

> “No safe separation exists after terminal coupling. The anchor will not survive it. Proceed. One life against the projected loss remains the lesser death.”

Recommended confrontation correction for `dlg_ending_plead`:

> **Player:** “You know it kills them.”
>
> **Vane:** “Yes.”
>
> **Player:** “And you ordered it anyway.”
>
> **Vane:** “I ordered one death because I believed the alternative was millions. I still believe that. Give me a reason not to.”

That keeps him sincere, culpable and persuadable by evidence without turning the scene into a confession that absolves him.

---

## 7. The 36-hour knowledge ladder

**Engine truth is not Story knowledge.**

### Stage A — vague urgency

The targeted delivery order and bandit handling instructions make clear that the captive must reach the tower promptly and intact. They can mention a closing preparation window, but they do **not** provide “36 hours.”

Player takeaway:

> They are on a schedule.

### Stage B — approximate coupling window

Tower preparation records and the anchor sequence reveal that terminal lock occurs in a later phase of the working. The protagonist can place it roughly in the next day / second phase of the operation.

Player takeaway:

> There is a deadline for `{friend}`, and arriving “eventually” is not enough.

### Stage C — exact 36-hour precision

Exact timing is earned by combining:

- the memorized cadence/layout from `act_study_ritual_rings`;
- the lethal terminal-lock understanding from `act_read_anchor_bindings`;
- a **visible phase regulator / calibration mark in the ritual chamber** that is tied to ordinary world time.

The regulator is an in-world instrument, not a hidden UI countdown. Because the loop repeats from the same world state, the protagonist can map its terminal mark to the ordinary world clock and retain that calibration.

Only after those facts are combined may a retained Journal fact state the exact deadline: terminal coupling resolves at **36 in-loop hours from loop start**, and prevention must already be complete before that boundary.

One catastrophic failure or one loop number does not magically grant stopwatch precision.

At the exact 36-hour boundary, Story language must agree with Gameplay: it is already too late. “I started before the bell” is not enough.

---

## 8. Qualifying prevention / rescue fiction

### Where

The first successful Act-1 rescue completes in `wizard_tower_inner`, inside the ritual chamber.

Later learned routes may eventually migrate the intervention earlier to transfer/camp stages, but Slice 11 does not need to implement that migration to establish the first canonical victory.

### What physically prevents terminal coupling

The **qualifying prevention transition is complete decoupling of Wren/Kestrel from the ritual's inner anchor field before terminal lock**.

The protagonist must bring the inner anchor bridge to a true open state and get Wren/Kestrel clear of the imposed field. At that point the working can no longer terminally couple to that living anchor, and Vane's acceleration has been stopped for the current loop.

This is the Story meaning of the mechanics transition that changes the current-loop world state.

### Why partial progress buys no fractional time

The seven-ring working is designed to stabilize itself while the inner anchor remains present. Outer-ring damage, interrupted flow, loosened restraints, partial argument progress or an unfinished unbinding sequence can be rebalanced or re-driven.

Until the **inner anchor bridge is fully open and the living anchor is clear**, terminal coupling is still scheduled.

Therefore:

- starting the final Method before 36h is insufficient;
- damaging three of seven rings is insufficient;
- persuading Vane halfway is insufficient;
- reducing field strength is insufficient;
- only the completed decoupling transition qualifies.

This gives the strict mechanical boundary a coherent fiction instead of a game-rule-shaped coincidence.

### Two converging first-success routes

Reuse the existing confrontation shape rather than inventing a separate mandatory finale if the current mechanics contract permits it.

**Evidence / cooperative unbinding — current `m_present_proof` lineage**

The protagonist presents the evidence that Vane's model does not explain its own measured behavior. Crucially, the argument does **not** prove the true cosmology. It destroys the certainty on which Vane justified one deliberate death.

Vane chooses to abort. He speaks the shutdown sequence / opens the bridge while the protagonist stabilizes the release. Wren/Kestrel steps clear.

His choice to stop now does not erase his choice to abduct them earlier.

**Force / controlled decoupling — current `m_disrupt_by_force` lineage**

The protagonist uses already-earned magical capability to collapse the outer load in a controlled sequence, hold the backlash away from Wren/Kestrel, then physically open the inner bridge and pull/guide them clear.

This route proves that Vane's consent is not mandatory. It should be more physically demanding and may teach Vane less, but Story does not set its numbers.

**Pleading — current `m_plead` lineage**

Pleading alone is non-qualifying because Vane has already accepted the death in his moral calculus. It is a legitimate failed attempt and can reveal his explicit culpability. It should **not** kill the protagonist or arbitrarily end the loop merely because the conversation failed.

### Prerequisites and preparation

The minimum rescue route must depend on accumulated Act-1 learning rather than a new “rescue” button appearing on arrival:

- camp investigation earns the tower destination;
- tower/chamber investigation earns the living-anchor truth and terminal danger;
- cooperative success depends on a technical evidence case Vane considers stronger than pleading;
- force success depends on the already-established magical capability route;
- Hollow/Bellhollow route Knowledge, sentry Methods, Mastery, Skill, supplies, Health management and—if independently accepted from Slice 10—Back Lanes/Maren preparation can all help the player arrive early and capable enough.

Those preparation systems are **convergent options**, not mandatory Story flags. Story must not require every player to buy the same ration, take the same sentry Method or visit the same healer.

---

## 9. First-success narration and corrected world state

The rescue must not end the loop immediately.

The first successful decoupling beat should be quiet enough to feel different from the old false “world saved” ending:

> The final inner line goes dark.
>
> The amber field does not explode. It lets go.
>
> `{friend}` lands badly, catches the rail, and is already swearing before you reach them.
>
> Behind you, the remaining rings keep turning down one by one.
>
> Outside, the night continues.

Do **not** say:

- “the doom clock stopped”;
- “the world is saved”;
- “120 hours remain”;
- “the prison is stabilized.”

The physical truth is that Vane's acceleration has been prevented and the current loop has entered the corrected state. The protagonist does not yet know the new deadline.

Wren/Kestrel should remain present for at least a short post-rescue sequence. A minimal implementation can do this through authored dialogue/events and current-loop state; Slice 11 does not require a new generic companion subsystem.

---

## 10. How the 48-hour expectation is falsified

If the protagonist has only approximate catastrophe knowledge, the game should refer to the **remembered window**. If exact 48-hour knowledge has already legitimately been earned, the old exact timestamp may be used.

At the old expected moment:

- the protagonist braces for the familiar sensory precursor;
- the precursor does not culminate;
- Bellhollow/the sky/the ordinary world continues;
- Wren/Kestrel is alive.

A retained Journal beat can state:

> **The old ending did not happen. Whatever stopping Vane changed, it mattered.**

That proves causality without revealing 120 hours.

The absence of catastrophe at 48h is the emotional payoff: for the first time, the protagonist reaches hours they have never lived.

---

## 11. Later catastrophe and earning 120-hour knowledge

The corrected world's later catastrophe is essential. It is not a failure-state footnote.

On the first corrected-state loop, the world eventually ends again. The narration must not blame Vane's now-stopped ritual. It should reuse recognizable large-scale catastrophe signatures while making clear this happens **far later than before**.

First corrected-catastrophe knowledge is approximate:

> The rescue bought days, not forever.

Exact **120-hour** precision is earned later, not granted by the engine transition.

A believable exact-learning path is:

1. witness the catastrophe once in the corrected state and retain its physical signature;
2. on a later corrected loop, use the tower's existing flow-measurement setup / phase instrumentation after Vane's ritual is disabled;
3. compare the background instability curve to the remembered terminal signature and calibrate it against ordinary world time.

That combination can justify a precise retained prediction of the corrected deadline. Neither “I once survived longer” nor the hidden value in `doomClock.totalDurationSec` is enough.

This path works after either first-success route: Vane can help if persuaded, but his cooperation is not required for the instrument to exist.

---

## 12. Failure, success and replay variants

### First failed rescue

The most useful first failure is not “you lacked the right stat.”

The player reaches Vane with urgency but not yet enough truth. Pleading reveals the moral wall: Vane knows the anchor dies and believes that death is justified.

If terminal coupling occurs before the protagonist completes a qualifying prevention, the working crosses its one-way lock. Wren/Kestrel dies. Vane may grieve; he continues because he still believes stopping now would waste the sacrifice and condemn millions.

The loop **continues** toward the uncorrected catastrophe so the failure can still teach.

### Evidence-rich failed attempts

Later failures should become more informative:

- arrive too late and recognize the terminal-lock state immediately;
- begin a valid shutdown but fail to complete before the boundary, proving partial progress does not count;
- bring an incomplete technical case and identify which contradiction Vane can still answer;
- attempt force without enough execution capability and survive long enough, where mechanically permitted, to learn something useful.

Do not make every failure a compulsory instant reset.

### First success

Successful decoupling before 36h:

- saves Wren/Kestrel;
- prevents terminal coupling for the loop;
- stops Vane's acceleration;
- establishes the corrected current-loop state;
- leaves the new catastrophe time unknown;
- keeps the loop playable;
- allows the relief scene and the old expected window to pass;
- later reveals the deeper catastrophe.

### Subsequent informed replays

On the next loop:

- Wren/Kestrel is kidnapped again;
- Vane has not met the protagonist's proof;
- Bellhollow NPCs do not remember;
- physical rescue/corrected state/supplies/wounds reset;
- retained Knowledge, capabilities, Skill, Mastery and known routes remain.

A suitable post-success `dlg_wake` variant is:

> “The clasp clicks shut. `{friend}` is captive again. You know why. You know what Vane will do. The route is yours to run.”

Persistent evidence means the protagonist does not need to rediscover every paper to **know** the case. But Vane still needs to be shown or demonstrated the proof in the current loop if the cooperative route depends on his choice.

Future Routine Compression may make this choreography much cheaper. Manual entry into Act-1 regions and manual rescue replay remains valid.

---

## 13. Wren/Kestrel post-rescue character beats

The current story gives Wren/Kestrel strong pre-kidnapping texture and almost no life after rescue. Slice 11 should fix that with a small number of reusable beats, not a companion novel.

**Immediate release**

> **Wren/Kestrel:** “You followed me.”
>
> **Player:** “Yes.”
>
> **Wren/Kestrel:** “I specifically told you not to.”
>
> **Player:** “Also yes.”
>
> **Wren/Kestrel:** “Good. Just checking the kidnapping hadn't improved your judgment.”

**Noticing impossible familiarity on later successful loops**

> “You reached for that latch before he moved. Don't tell me that was luck.”

**At the old expected catastrophe window**

> **Wren/Kestrel:** “You're staring at the sky.”
>
> **Player:** “I'm waiting for something.”
>
> **Wren/Kestrel:** “Is it allowed to be late?”

These keep the friend observant, socially fearless and ordinary. They do not give them cosmic insight or cross-loop memory.

---

## 14. Act-1 ending contract

Saving Wren/Kestrel is the **Act-1 victory**.

Do not set “campaign complete” as though Loopbound is over and do not force an immediate objective-complete rewind.

The full Act-1 closing sequence is:

**rescue → relief → old expected catastrophe fails to arrive → unprecedented lived time → later catastrophe → reset with the larger question retained.**

The rescue is the victory. The later catastrophe is the reveal that defines what victory means.

A persistent achievement/Journal fact may record that the protagonist has **successfully saved Wren/Kestrel before**. It must not make the physical rescue remain completed in later loops.

The Act-2 handoff question is:

> **What was Vane actually disturbing, and why was the world already failing without him?**

Do not answer with “prison,” the entity's identity, the source of magic or a seal solution in Slice 11.

---

## 15. Explicit shipped-history migration

Implementation must treat these as intentional migrations, not silently claim the old content already means the new thing.

| Current content | Ruling |
| --- | --- |
| Orchard Wren/Kestrel ordinary-life dialogue | **KEEP.** This is the emotional foundation. |
| Opening raid taking only `{friend}` | **KEEP.** Supports targeted abduction. |
| Runtime `act_search_command_tent` / `dlg_camp_trail_found` destination gate | **KEEP.** It correctly prevents tower-location leakage before investigation. Strengthen the order only enough to prove a specific target. |
| `lore_bandit_ledger` “living, undamaged” | **KEEP / REINTERPRET.** Technical requirement, not mercy. |
| `lore_vane_kindness` | **KEEP.** Essential proof of genuine prior kindness. |
| `dlg_ritual_reveal` chamber beauty and Vane wanting the “sea” back | **KEEP IN SPIRIT.** It correctly avoids generic villain framing. |
| `topic_ritual_anchor` | **KEEP.** First anchor-role fact. |
| `lore_ritual_purpose` | **KEEP IN SPIRIT.** Sincere relief motive. |
| `evidence_glyph_grammar` | **REINTERPRET.** Structural/system-boundary assumption, not one magic typo. |
| `evidence_living_anchor` | **EXPAND.** Low/nonzero drift plus terminal-lock lethality. |
| `evidence_flow_imbalance` | **REINTERPRET.** Real local success plus unexplained boundary/source behavior. |
| `evidence_scale_error` | **MIGRATE SEMANTICS.** Keep stable ID if save-compatible; remove “mountain-sized rounding error” as root cause. |
| `evidence_unified_proof` | **REWRITE CONCLUSION.** Falsifies Relief Anchor model; does not identify true cosmology. |
| `dlg_layout_memorized` | **KEEP LOOP-learning function, REWORD causal claim.** Memorizing the layout can remain worth a deliberate reset, but is not an Act-1 ending. |
| `dlg_scale_error` | **REWRITE.** Remove “he did the math at the wrong size.” |
| `dlg_ending_plead` | **REWRITE.** Remove “held safely”; make Vane explicitly acknowledge lethal coupling and refuse on moral-calculus grounds. Do not auto-end the loop merely because pleading failed. |
| `dlg_ending_argue` | **REWRITE.** Vane stops because the evidence breaks the premise that makes one death defensible, not because he notices a rounded term. Rescue does not end the loop. |
| `dlg_ending_fight` | **REWRITE.** Finish with actual inner-anchor decoupling; it prevents acceleration but does not save the world. Rescue does not end the loop. |
| `campaignComplete` / `campaignEndingPeaceful` usage in current Act-1 endings | **REMOVE FROM ACT-1 rescue semantics / MIGRATE.** Act 1 victory is not game completion. Preserve old-save compatibility as an engineering concern. |
| `dlg_wake` “carried toward a tower” | **FIX LEAK.** Early loops cannot name the tower before command-tent evidence. |
| `evt_wake` “doom clock is running” | **FIX LEAK.** Before catastrophe knowledge, the protagonist knows urgency, not an apocalypse clock. |
| `dlg_wake` post-`campaignComplete` “world is saved” variant | **REMOVE / REPLACE.** Later loops kidnap `{friend}` again and the deeper catastrophe persists. |
| `evt_doom_warning` at 158400 with “Four hours, maybe less” | **REMOVE OR KNOWLEDGE-GATE.** It currently manufactures precision from hidden engine time. |
| `Game.ts` / `LoopboundGame.ts` catastrophe headline “Dusk, day 2. Far away, the ritual completes.” | **MIGRATE.** The catastrophe cannot remain hard-coded as Vane's ritual completing once corrected and deeper states exist. Story-specific deadline narration must be authored/state-appropriate. |
| `LoopManager.ts` doom headline “The ritual completed. The world ended” | **MIGRATE.** Same causal contradiction. |
| Current climax regression test expecting `campaignComplete` + immediate `objective_complete` | **REPLACE ACCEPTANCE.** New proof is rescue/current-loop corrected state, continued play, old-window survival, later catastrophe and reset semantics. |

The existing `src/content/index.ts` runtime composition is authoritative today. Slice-11 implementation should not add new hidden Story patches there merely because older content already uses them when the normal validated content/event system can express the new truth.

---

## 16. Protected mysteries

Slice 11 may establish only that Vane's model has a missing system boundary and that his intervention makes a deeper instability worse.

It must **not** reveal:

- the imprisoned entity's identity;
- that magic ultimately derives from the imprisoned entity;
- the full planetary prison architecture;
- the purpose/layout of the complete containment system;
- the amulet's deepest origin or maker;
- later antagonist cross-loop memory;
- the detailed Act-2 seal solution;
- a chosen bloodline or prophetic role for Wren/Kestrel.

An “unmodeled boundary” is allowed. Naming that boundary as a prison is not.

---

## 17. Agent-00 reconciliation dependencies

Story has no Story-owned blocker. Agent 00 must reconcile these points after the parallel handoffs arrive:

### With Agent 20 — Gameplay

- bind the exact qualifying mechanical transition to Story's **complete inner-anchor decoupling** fiction;
- decide whether the existing `act_confront_wizard` action can cleanly carry the two qualifying Methods or whether a small final release action is mechanically clearer;
- preserve the strict `<36h` completion boundary and no-partial-time rule;
- settle exact current-loop state representation for unresolved coupling, terminal coupling, rescued/corrected state and post-rescue reset;
- ensure existing/current Slice-10 routes and supplies are optional preparation vectors rather than one mandatory rescue recipe;
- retain Gameplay ownership of action durations, mana/resource costs, damage and balance.

### With Agent 30 — UX

- expose vague → approximate → exact 36h knowledge without hidden countdown leakage;
- invalidate learned 48h forecast after successful prevention without exposing 120h;
- represent “old expected window passed” clearly;
- reveal exact 120h only after its authored calibration path is earned;
- make failed coupling, successful decoupling and corrected-state status understandable without colour alone;
- preserve Journal distinction between retained knowledge and current-loop physical rescue.

### With accepted Slice 10

Story reviewed Slice-10 PR #14 candidate HEAD `d6078fd63138b948951af1ee58effd7e96754494`. The reviewed delta is compatible with this Story plan: Back Lanes remains route Knowledge, Maren remains contextual wound treatment, and no Slice-11 reveal/timing/end-state facts are authored there.

That candidate is still in progress and is not independent acceptance evidence. Before Slice-11 implementation readiness, Agent 00 must refresh the independently accepted exact Slice-10 HEAD and check that:

- any later Back Lanes / Maren / route-UI changes still do not leak Slice-11 facts;
- Bellhollow/Hollow preparation remains optional but composable with rescue routing;
- no later Slice-10 content rewrites evidence IDs or timing assumptions used above;
- the exact accepted Slice-10 state, not this intermediate candidate, is the implementation dependency used for Slice-11 integration.

### With Agent 40 later

Implementation owns schema/state/API shape and save migration. Story requires stable meaning, not Story-ID branches in engine code. Old saves containing current evidence/campaign flags must be handled deliberately rather than having their old text silently imply the new facts.

---

# STORY READY
