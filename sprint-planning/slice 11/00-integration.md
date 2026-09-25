# Slice 11 — Final cross-discipline integration and implementation contract

**Owner:** Agent 00 — Planner / Game Director  
**Mode:** final Slice-11 cross-discipline integration and implementation-readiness  
**Repository:** alexander/Loopbound  
**Planning branch:** mcp/slice-11-readiness  
**Planning PR:** #13 — Plan Slice 11 rescue failed-salvation reveal and Act 1 acceptance

---

## 1. Readiness gate and reviewed baseline

Final integration began only after all three specialist plans existed:

- 10-story.md — STORY READY;
- 20-gameplay.md — GAMEPLAY READY;
- 30-ux.md — UX READY.

The planning branch was rebased after Slice 10 landed and is based on current main.

Authoritative dependency state at integration:

- current main: 059b848df4d7ac660494527d1b39723e1cd3a2ce;
- main commit is the merge of Slice-10 PR #14;
- independently accepted Slice-10 implementation HEAD: a751ed9f5d08064b45ef840c6754ece907019ef6;
- Agent-50 acceptance on PR #14 recorded no remaining blockers at that exact implementation HEAD;
- accepted Slice-10 Back Lanes, TravelEdge timing, Maren treatment, Survival composition and regression coverage are therefore real dependencies, not provisional assumptions.

The rebased Slice-11 planning HEAD before this integration file was 764c4615101760551983df80412e23f2fbdb8b14, 7 ahead / 0 behind current main. A fresh Forgejo PR run started automatically after that rebase. Exact-head CI remains a merge requirement for this planning PR, but there is no remaining Slice-10 acceptance dependency.

Current implementation facts that this contract must migrate rather than ignore:

- the engine baseline catastrophe is 172800s / 48h;
- LoopboundGame already partitions lived execution around Health, Survival, task-completion and catastrophe boundaries, including the accepted rule that Health death wins an exact completion tie;
- current catastrophe expiry also wins a same-time task completion;
- ordinary inLoopTimeAtLeast events run after task completion and therefore cannot implement the strict 36h friend boundary;
- safe offline execution uses a separate bounded loop and currently leaves completion at zero remaining for the next live settlement;
- DoomClock currently has elapsedSec and totalDurationSec but no authoritative profile identity;
- current hard-coded catastrophe copy still says Vane's ritual completes at dusk on day 2;
- current TopBar exposes ordinary Day N · HH:MM world time but no omniscient doom countdown;
- CharacterPanel already owns local physical/status information;
- World already owns contextual Action/Method duration, cost, exertion and danger presentation;
- Journal/Loop History, World activity log and Summary currently render exact elapsed durations/timestamps and can therefore leak hidden deadline precision;
- Learning currently owns Skill/Mastery only and must remain free of rescue/deadline progression;
- current Map/Routes behavior, including accepted Slice-10 keyboard interaction and Back Lanes, must remain intact;
- current climax still sets campaignComplete and ends the loop immediately, which is explicitly obsolete in Slice 11.

This file is the implementation contract. Where older Act-1 prose or shipped content disagrees, this file plus the specialist plans and current plan.md govern Slice 11.

---

## 2. Integrated objective and protected boundary

Slice 11 completes Act 1 by making the player able to:

1. understand why Wren/Kestrel was selected without turning them into a chosen one;
2. prove that Aldous Vane has a sincere, technically grounded salvation motive and a genuine history of kindness;
3. prove that Vane knowingly accepted the lethal human cost of terminal coupling;
4. prove that his Relief Anchor model cannot explain its own measurements;
5. complete a physical decoupling before terminal coupling;
6. prevent Vane's acceleration of the catastrophe;
7. live beyond the old catastrophe window;
8. later die to the deeper catastrophe anyway;
9. carry the causal lesson into the next loop while the physical rescue must be performed again.

Act 1 must not reveal:

- the imprisoned intelligence's identity;
- the true source of magic;
- the full prison topology;
- the complete containment system;
- the amulet's deepest origin;
- a chosen bloodline or unique Wren/Kestrel destiny;
- a complete Act-2 solution.

The player may conclude only that Vane's model is incomplete or false, his intervention accelerated a deeper failure, stopping him matters, and the deeper system still needs to be understood.

---

## 3. Canonical Slice-11 IDs

These IDs are bound for implementation so Agent 40 does not need to invent story/mechanics names.

### Physical state and deadlines

| Purpose | ID |
| --- | --- |
| loop-local state machine | terminal_coupling |
| state | unresolved |
| state | prevented |
| state | coupled |
| opening catastrophe profile | catastrophe_uncorrected |
| corrected catastrophe profile | catastrophe_corrected |
| strict 36h boundary event | evt_terminal_coupling_deadline |
| old-window comparison event | evt_old_catastrophe_window_passed |
| uncorrected expiry observation event | evt_catastrophe_uncorrected_observed |
| corrected expiry observation event | evt_catastrophe_corrected_observed |
| causal acceleration proof event | evt_vane_acceleration_proven |
| Act-1 completion event | evt_act1_complete |

### New retained evidence

| Purpose | Action | Journal topic | Event |
| --- | --- | --- | --- |
| candidate screening / non-uniqueness | act_read_candidate_screening | evidence_candidate_screening | evt_evidence_candidate_screening |
| Vane knowingly authorizes lethal coupling | act_read_vane_authorization | evidence_vane_authorization | evt_evidence_vane_authorization |

### Deadline Knowledge

| Purpose | Action/fact | Journal/flag |
| --- | --- | --- |
| first uncorrected catastrophe observed | catastrophe_uncorrected expiry | knowledge_catastrophe_uncorrected_observed |
| exact opening catastrophe calibration | act_calibrate_opening_catastrophe | Journal knowledge_catastrophe_uncorrected_exact + flag deadline_uncorrected_exact_known |
| exact terminal-coupling calibration | act_calibrate_terminal_mark | Journal knowledge_terminal_coupling_exact + flag deadline_terminal_exact_known |
| old forecast falsified after prevention | evt_old_catastrophe_window_passed | knowledge_old_forecast_invalidated |
| first corrected catastrophe observed | catastrophe_corrected expiry | knowledge_catastrophe_corrected_observed |
| exact corrected catastrophe calibration | act_calibrate_corrected_catastrophe | Journal knowledge_catastrophe_corrected_exact + flag deadline_corrected_exact_known |
| causal Act-1 conclusion | corrected catastrophe after old-window falsification | knowledge_vane_acceleration_proven |
| durable narrative progression | evt_act1_complete | persistent flag act1_complete |

Legacy campaignComplete and campaignEndingPeaceful are not Slice-11 authorities and must never map to physical rescue or corrected catastrophe state.

---

## 4. Story and evidence chain

### 4.1 Exact reveal order

The canonical chain is:

1. **Specific abduction:** the existing command-tent clue identifies Wren/Kestrel or an unmistakably specific orchard target and forbids substitution. Camp arrival alone still does not reveal the tower.
2. **Living, undamaged:** lore_bandit_ledger remains the transport instruction. Its significance is technical handling, not mercy.
3. **Non-unique compatibility:** evidence_candidate_screening shows several screened people, more than one viable candidate, and Wren/Kestrel selected for unusually low imposed-field phase drift plus health, proximity and schedule.
4. **Living-anchor mechanism:** topic_ritual_anchor remains the fact that Wren/Kestrel is a component of the working.
5. **Terminal coupling is lethal:** act_read_anchor_bindings / evidence_living_anchor shows ordinary biological drift, Wren/Kestrel's low-but-nonzero drift, the one-way terminal lock, and that no safe release exists after lock.
6. **Vane knew:** evidence_vane_authorization is a separate signed authorization in Vane's hand acknowledging that the anchor will not survive terminal coupling and ordering continuation because he believes millions are at risk.
7. **Vane's motive is real:** lore_vane_kindness remains Maren's testimony; lore_ritual_purpose remains Vane's world-saving intent. Add topic_vane_relief_anchor_theory in the ritual reveal so the Journal can label his interpretation as Theory without converting lore into a checklist.
8. **The ritual appears to work locally:** act_trace_mana_flows / evidence_flow_imbalance must show a real local flow increase matching Vane's prediction while exposing an unaccounted source/boundary term.
9. **The system model fails:** evidence_glyph_grammar, legacy-ID evidence_scale_error and evidence_unified_proof are rewritten so they establish missing boundary conditions and a model that cannot explain its own measurements. They do not reveal the deeper cosmology.
10. **Intervention proves causality:** timely decoupling changes the physical catastrophe profile. The old expected window later passes without catastrophe.
11. **Deeper failure remains:** the corrected catastrophe later occurs. Only the comparison of old-window survival and later catastrophe supports knowledge_vane_acceleration_proven.

### 4.2 New evidence actions

Both new evidence actions live in wizard_tower_inner and are authored in normal story content, not as new hidden runtime mutation in src/content/index.ts.

**act_read_candidate_screening**

- display: Read the candidate screening record;
- region: wizard_tower_inner;
- category: Study;
- exertion: None;
- repeatable: false;
- persistence metadata: persistentCompletion;
- visible after topic_ritual_anchor is known;
- Method: m_read_candidate_screening;
- base duration: 1800s;
- primaryStat: muscleMemory:investigation;
- no resource cost;
- no Skill relationship;
- event grants evidence_candidate_screening and may show a short Story-authored reading beat.

Player-facing retained meaning:

> Vane screened multiple people. More than one was viable. Wren/Kestrel showed unusually low phase drift and was selected because they were healthy, close and reachable before the working's window closed.

**act_read_vane_authorization**

- display: Read Vane's authorization;
- region: wizard_tower_inner;
- category: Study;
- exertion: None;
- repeatable: false;
- persistence metadata: persistentCompletion;
- visible only after evidence_living_anchor is known, so the signed note confirms culpability rather than teaching lethality before the mechanism does;
- Method: m_read_vane_authorization;
- base duration: 1800s;
- primaryStat: muscleMemory:investigation;
- no resource cost;
- no Skill relationship;
- event grants evidence_vane_authorization and shows the signed note.

The authorization must preserve the Story-owned meaning:

> No safe separation exists after terminal coupling. The anchor will not survive it. Proceed. One life against the projected loss remains the lesser death.

The two evidence objects remain separate. One answers why this person. One proves what Vane knowingly chose.

### 4.3 Rewritten stable evidence IDs

Persisted IDs stay stable where possible.

- evidence_glyph_grammar: Vane's rings treat crossings he calls obstructed channels as though opening them simply continues circulation; the grammar has no adequate term for what lies beyond that assumed system boundary.
- evidence_living_anchor: a living anchor drifts with heartbeat, breath, fear and injury; Wren/Kestrel drifts unusually little but not zero; terminal lock is one-way and lethal.
- evidence_flow_imbalance: local flow genuinely rises as predicted, but the measured input/output cannot close under Vane's claimed circulation model.
- evidence_scale_error: keep the ID for save compatibility, but retitle/rewrite it as a missing-boundary or invalid-system-model finding. It is not “one forgotten remainder”.
- evidence_unified_proof: proves that the Relief Anchor model cannot explain its own measured behavior and that the intervention is worsening the instability it claims to relieve. It does not explain the true prison/containment cosmology.

### 4.4 Explicit technical proof gates

The current broad journalTopicCountAtLeast prefix=evidence_ gates are not valid after adding evidence_candidate_screening and evidence_vane_authorization.

Replace them with explicit topic requirements.

act_fuse_the_proof requires:

- Mana Fusion tier 2;
- evidence_glyph_grammar;
- evidence_living_anchor;
- evidence_flow_imbalance;
- evidence_scale_error.

Its 2400s duration and 30 mana cost remain unchanged. Completion grants evidence_unified_proof as today.

m_present_proof requires:

- evidence_unified_proof;
- evidence_candidate_screening;
- evidence_vane_authorization;
- terminal_coupling == unresolved.

Do not use an evidence-prefix count for either action. New moral/candidate evidence can never substitute for a missing technical observation.

---

## 5. Rescue and prevention contract

### 5.1 Canonical minimum production path

The canonical first Act-1 success is the cooperative route:

- action: act_confront_wizard;
- Method: m_present_proof;
- location: wizard_tower_inner;
- physical state requirement: terminal_coupling == unresolved;
- evidence requirements: evidence_unified_proof, evidence_candidate_screening and evidence_vane_authorization;
- existing base duration: 1200s;
- category/exertion remain Social / None;
- no resource cost;
- Method remains non-committed and therefore uses the existing Stop behavior;
- normal Method/Mastery behavior remains in force; there is no Rescue progression bar or rescue-specific XP.

On completion while elapsed in-loop time is strictly less than 129600s, the existing argue completion event lineage transitions terminal_coupling from unresolved to prevented before showing the rewritten rescue dialogue.

The transition, not dialogue completion or a persistent flag, is the physical success.

### 5.2 Force alternate

m_disrupt_by_force remains a genuine alternate Method on act_confront_wizard:

- location: wizard_tower_inner;
- base duration: 1200s;
- category/exertion: Combat / Heavy;
- requirements remain Evocation tier 3 and Mana Fusion tier 2;
- cost remains 60 mana;
- add discoveredIf requiring evidence_glyph_grammar and evidence_living_anchor so controlled decoupling is not visible before the player understands the inner bridge/mechanism;
- add execution requirement terminal_coupling == unresolved;
- Method remains non-committed and cancellable under existing Stop semantics.

On qualifying completion before 129600s it reaches the exact same prevented state and corrected catastrophe profile as the proof route.

Vane's consent is not required for the force route. Act-1 narrative completion still requires the full evidence/causal chain in section 12, so a player who physically rescues first and investigates later has not been given the missing story conclusions for free.

### 5.3 Pleading

m_plead remains:

- 600s;
- Social / None;
- no resource cost;
- non-qualifying.

Rewrite dlg_ending_plead so pleading does not kill the protagonist or end the loop. Vane explicitly admits that he knows terminal coupling is lethal and explains his one-life-versus-millions choice, but the separate signed evidence remains the retained proof.

Pleading never transitions terminal_coupling and never changes the catastrophe deadline.

### 5.4 Cancellation and partial progress

Both qualifying Methods keep normal cancellation:

- Stop is available because they are not committed;
- already-paid costs are not refunded under existing engine semantics;
- proof has no resource cost;
- force loses its paid 60 mana if abandoned;
- legitimate lived Skill/Mastery learning follows ordinary existing rules;
- partial progress creates no rescue fraction and grants no deadline extension.

Starting before the boundary is not success. Only completed decoupling counts.

### 5.5 Late failure

At 129600s, if terminal_coupling is still unresolved:

1. evt_terminal_coupling_deadline transitions unresolved -> coupled;
2. any active act_confront_wizard task is synchronously interrupted before completion can fire;
3. no completion grants, qualifying state transition, corrected catastrophe profile or completion-only Mastery is granted;
4. no paid resources are refunded;
5. ordinary learning legitimately earned from lived execution remains under existing rules;
6. dlg_terminal_coupling_failed or equivalent authored feedback makes the irreversible loss understandable;
7. the loop continues toward the uncorrected catastrophe.

After coupled, qualifying rescue Methods cannot start or complete that loop. No action can transition coupled -> prevented.

---

## 6. Generic loop-state and catastrophe-deadline primitive

Slice 11 requires a generic content/state mechanism. Story IDs and 36h/120h constants must not appear as branches in Game.ts, LoopboundGame.ts or React.

### 6.1 Content API

The required semantic API is:

~~~ts
interface LoopStateMachineDef {
  id: string;
  initialState: string;
  states: Array<{
    id: string;
    catastropheDeadlineProfileId?: string;
  }>;
  allowedTransitions: Array<{ from: string; to: string }>;
}

interface CatastropheDeadlineProfile {
  id: string;
  absoluteFromLoopStartSec: number;
  expiryHeadline: string;
}

type Condition =
  | existing conditions
  | { type: "loopState"; stateMachineId: string; equals: string }
  | { type: "loreKnown"; loreId: string };

type Effect =
  | existing effects
  | { type: "transitionLoopState"; stateMachineId: string; to: string }
  | {
      type: "interruptActiveTask";
      actionId?: string;
      methodIds?: string[];
      logText?: string;
    };

type Trigger =
  | existing triggers
  | { type: "inLoopBoundary"; sec: number }
  | { type: "catastropheDeadlineReached"; profileId: string };
~~~

Exact TypeScript file placement/function names remain Agent-40-owned; these content semantics do not.

### 6.2 Slice-11 definitions

~~~text
catastrophe_uncorrected.absoluteFromLoopStartSec = 172800
catastrophe_corrected.absoluteFromLoopStartSec   = 432000

terminal_coupling:
  initialState = unresolved

  unresolved -> catastrophe_uncorrected
  prevented  -> catastrophe_corrected
  coupled    -> catastrophe_uncorrected

allowed:
  unresolved -> prevented
  unresolved -> coupled
~~~

Only one active loop-state machine may control the catastrophe profile in the Slice-11 content set.

### 6.3 transitionLoopState semantics

transitionLoopState must:

- permit only an authored allowed transition;
- be idempotent if asked to enter the already-active state;
- atomically update state and catastrophe profile;
- assign the target profile's absolute deadline from loop start;
- never add seconds to the previous deadline;
- never infer or grant protagonist Knowledge;
- reject coupled -> prevented;
- leave unrelated loop-local and persistent state unchanged.

The successful transition therefore sets the deadline to absolute 432000s. It does not calculate 172800 + 259200, current-time + 259200, or any other additive extension.

### 6.4 interruptActiveTask semantics

interruptActiveTask is generic content-driven cancellation:

- optional actionId/methodIds restrict what may be interrupted;
- a mismatch is a no-op;
- a match clears the active task synchronously;
- completion-only grants and actionPerformed events do not fire;
- already-paid costs are not refunded;
- legitimate lived progression already accrued remains;
- authored logText is the only story-specific text;
- static/runtime validation checks referenced action/method IDs.

evt_terminal_coupling_deadline uses it for act_confront_wizard so an in-progress rescue cannot finish after terminal coupling.

### 6.5 catastropheDeadlineReached semantics

When the authoritative active profile reaches its absolute deadline, the scheduler:

1. resolves the profile-expiry observation hook catastropheDeadlineReached for that active profile;
2. permits only narrative/knowledge/progression-safe expiry effects; the expiry hook cannot replace the active profile, start an action, prevent expiry or move physical rescue state;
3. automatically ends the loop with cause doom_clock_expired and the active profile's authored expiryHeadline;
4. does so before any task completion tied to the same timestamp.

This generic hook is how Story records that the protagonist witnessed the opening or corrected catastrophe without hard-coding profile IDs into settleLoop.

Use profile-authored headlines rather than Game.ts prose.

Bound headline intent:

- catastrophe_uncorrected: “The sky gives way. The world ends — and rewinds.”
- catastrophe_corrected: “Days beyond the old ending, the world breaks anyway — and rewinds.”
- generic engine fallback if content is malformed: “The world ended — and rewound.”

Do not say that Vane's ritual itself completed after the ritual has been prevented.

---

## 7. Strict 36-hour state machine and ordering

The physical terminal-coupling boundary is exactly:

**129600s from loop start.**

evt_terminal_coupling_deadline:

- trigger: inLoopBoundary at 129600;
- condition: terminal_coupling == unresolved;
- effects: transition terminal_coupling -> coupled, interrupt active act_confront_wizard, Story feedback/log;
- non-repeatable.

Rules:

- prevention completing at elapsed <129600 succeeds;
- completion at exactly 129600 loses;
- completion after 129600 loses;
- starting before 129600 and finishing at/after it loses;
- partial progress buys 0 seconds;
- coupled is irreversible until loop reset;
- coupled does not itself end the loop.

### Boundary scheduler ordering

For each live or offline simulation interval, find the earliest relevant boundary among:

- Health zero;
- Survival reconciliation/zero-pressure boundaries already used by the current engine;
- finite task completion;
- inLoopBoundary events;
- the active catastrophe profile deadline;
- existing engine boundaries.

At a shared timestamp resolve in this order:

1. Health death wins a same-time completion tie, preserving current accepted behavior.
2. Active catastrophe expiry ends the loop before same-time task completion.
3. Strict inLoopBoundary events resolve before same-time task completion.
4. If the loop is still legal/alive and the task remains active, task completion resolves.
5. Ordinary post-step/tick events, including legacy inLoopTimeAtLeast, resolve afterward.

Do not change historical inLoopTimeAtLeast semantics.

A save restored already at or beyond a due strict boundary must settle the due boundary before any new action, zero-time task completion or UI interaction can claim a favourable state.

### Partition invariance

The following must produce equivalent physical state, progression and event results:

- one large tick crossing 36h;
- arbitrary smaller ticks crossing 36h;
- a boundary that is not divisible by the internal 30-second step;
- safe offline progression crossing 36h;
- save/load immediately before or immediately after the boundary.

Internal step size is an implementation detail, not game truth.

---

## 8. Deadline Knowledge is separate from engine truth

### 8.1 Required domain separation

Player-facing timing must never derive directly from DoomClock.totalDurationSec or the raw 129600 boundary.

The domain must expose two separate questions:

~~~ts
getActiveCatastropheTruth(state, content)
  -> { profileId, elapsedSec, absoluteDeadlineSec }

getPlayerDeadlineProjection(state, content, knowledgeId)
  -> {
       status: "unknown" | "approximate" | "exact" | "historical",
       text?: string,
       targetLoopSec?: number,
       comparisonAllowed: boolean
     }
~~~

Function names may differ. The semantic separation may not.

### 8.2 Generic knowledge authoring

Add a generic DeadlineKnowledgeDef:

~~~ts
interface DeadlineKnowledgeDef {
  id: string;
  target:
    | { type: "catastropheProfile"; profileId: string }
    | { type: "boundaryEvent"; eventId: string };
  appliesWhen?: Condition[];
  stages: Array<{
    id: string;
    rank: number;
    precision: "approximate" | "exact";
    conditions: Condition[];
    text?: string;
  }>;
  historicalWhenInactive?: boolean;
}
~~~

Resolver rules:

- choose the highest-rank stage whose conditions are met;
- exact targetLoopSec is derived from the referenced profile/boundary, never duplicated in the knowledge entry;
- approximate stages require authored text and never synthesize a range by rounding the hidden exact target;
- exact stages expose the referenced absolute target;
- if a learned target is not currently applicable and historicalWhenInactive is true, return historical;
- comparisonAllowed is true only for exact active Knowledge;
- React must consume this resolver rather than raw engine truth.

### 8.3 Terminal-coupling Knowledge

Deadline knowledge ID: deadline_terminal_coupling.

Target: evt_terminal_coupling_deadline.  
Applies only while terminal_coupling == unresolved.

Stages:

1. **Vague narrative only, no deadline UI:** command-tent/order knowledge says the abductors are on a schedule.
2. **Approximate:** evidence_living_anchor + persistent ritual_layout_memorized. Authored display: “Terminal lock comes in the later phase of the second day.”
3. **Exact:** deadline_terminal_exact_known == true. Display target: **complete before Day 2 · 12:00**.

Exact Knowledge is earned through act_calibrate_terminal_mark:

- region: wizard_tower_inner;
- visible after evidence_living_anchor and ritual_layout_memorized;
- hidden once deadline_terminal_exact_known is true;
- category/exertion: Study / None;
- Method: m_calibrate_terminal_mark;
- base duration: 1200s;
- no resource cost;
- primaryStat: muscleMemory:investigation;
- no Skill relationship;
- completion grants Journal knowledge_terminal_coupling_exact and persistent flag deadline_terminal_exact_known.

The fiction is Story's visible phase regulator/calibration mark tied to ordinary world time. It is an in-world measurement, not a UI reveal of engine constants.

The exact 36h Knowledge persists across resets because the loop recurs from the same calibrated world state.

### 8.4 Opening catastrophe Knowledge

Deadline knowledge ID: deadline_catastrophe_uncorrected.  
Target: catastrophe_uncorrected.  
historicalWhenInactive: true.

Stages:

1. unknown before legitimate observation;
2. approximate after knowledge_catastrophe_uncorrected_observed, granted by first uncorrected profile expiry; authored display: “Around the end of the second day.”
3. improved-but-still-approximate after the observed topic plus evidence_flow_imbalance and ritual_layout_memorized; authored display: “Late in the remembered second-day window.”
4. exact after deadline_uncorrected_exact_known; target displays as **Day 3 · 00:00**.

Exact opening timing is optional Knowledge, not required for rescue.

act_calibrate_opening_catastrophe:

- region: wizard_tower_inner;
- visible after knowledge_catastrophe_uncorrected_observed, evidence_flow_imbalance and ritual_layout_memorized;
- hidden once deadline_uncorrected_exact_known is true;
- category/exertion: Study / None;
- Method duration: 1800s;
- no resource cost;
- primaryStat: muscleMemory:investigation;
- completion grants Journal knowledge_catastrophe_uncorrected_exact and flag deadline_uncorrected_exact_known.

This is the meaningful instrumentation step required to turn remembered catastrophe timing into exact prediction. Loop count alone never improves precision.

### 8.5 Old 48h prediction after prevention

On successful prevention, the active physical profile immediately becomes catastrophe_corrected.

Any learned deadline_catastrophe_uncorrected projection becomes historical for the current loop. The Knowledge is retained; its applicability changes.

The UI must not show an active 48h countdown after prevention.

evt_old_catastrophe_window_passed fires at 172800 only when:

- terminal_coupling == prevented;
- knowledge_catastrophe_uncorrected_observed is known.

It does not alter the physical deadline.

It grants knowledge_old_forecast_invalidated and produces the Story beat:

> You brace for the ending you remember. It does not come. The ordinary world continues.

If the opening forecast was exact, the player can understand the exact comparison. If it was only approximate, log/Summary/Journal presentation must remain approximate and must not leak 172800 through timestamps.

### 8.6 Corrected catastrophe Knowledge

Deadline knowledge ID: deadline_catastrophe_corrected.  
Target: catastrophe_corrected.  
historicalWhenInactive: true.

Immediately after prevention: **unknown**. The engine is at 432000s; the protagonist is not.

At first corrected profile expiry, evt_catastrophe_corrected_observed grants knowledge_catastrophe_corrected_observed. That supports only approximate wording:

> Days beyond the old ending, but not forever.

No exact 120h/Day-6 presentation is earned.

Exact corrected timing requires a later corrected loop and act_calibrate_corrected_catastrophe:

- Wren/Kestrel must have been rescued again this loop, so terminal_coupling == prevented;
- knowledge_catastrophe_corrected_observed must already persist from a prior corrected catastrophe;
- evidence_flow_imbalance and ritual_layout_memorized must be known;
- region: wizard_tower_inner;
- category/exertion: Study / None;
- Method: m_calibrate_corrected_catastrophe;
- base duration: 1800s;
- no resource cost;
- primaryStat: muscleMemory:investigation;
- completion grants Journal knowledge_catastrophe_corrected_exact and flag deadline_corrected_exact_known.

Only then may the corrected forecast display **Day 6 · 00:00**.

On a fresh next loop, exact 120h Knowledge remains retained but inactive/historical because physical reality has reset to catastrophe_uncorrected. It becomes active again only after the player physically prevents terminal coupling in that loop.

---

## 9. Reset, repeated rescue and persistence

Every new loop physically resets to:

- Wren/Kestrel kidnapped again;
- terminal_coupling = unresolved;
- catastrophe profile = catastrophe_uncorrected;
- absolute deadline = 172800;
- Health = 100;
- Hydration = 100;
- Satiety = 100;
- loop-local supplies/resources at authored start values;
- sentry/gate/rescue/current-location/current-loop world state reset.

Retained progression remains:

- Journal/Lore/Story Knowledge;
- map and route Knowledge;
- Back Lanes Knowledge;
- Skill competence and ceilings;
- exact and broad Mastery;
- learned/discovered Methods;
- magic aptitude;
- deadline Knowledge legitimately earned;
- act1_complete once the later causal conclusion is actually earned.

Physical rescue, prevented state and corrected catastrophe profile never persist across loop reset.

There is no persistent rescued checkbox.

Manual rescue replay remains available.

Slice 11 does not implement broad Routine Compression. Repeated rescue becomes cheaper now through existing retained evidence, route knowledge, Back Lanes, sentry Methods, Skill, magic and finite Mastery. Later Routine Compression may further reduce maintenance, but it is not pulled into this slice.

---

## 10. Feasibility against accepted Slice 10 and Survival

No Survival rebalance is authorized.

### Cooperative rescue benchmark

With the relevant evidence already retained from prior loops, zero-Travel-Mastery representative path:

- Slip Past Him: 660s;
- Hollow -> Forest Path: 900s;
- Forest Path -> Wizard Tower outer: 2400s;
- crack tower gate: 1800s;
- outer -> inner: 300s;
- m_present_proof: 1200s.

Total: **7260s / 2h 01m**.

Latest Hollow departure under that representative budget is strictly before 122340s / 33h 59m.

Latest start of the final 1200s chamber Method is strictly before 128400s / 35h 40m.

Accepted Gameplay/Survival arithmetic projects approximately:

- Hydration loss: 5.84;
- Satiety loss: 3.92.

The route is therefore feasible from a fresh full body without forcing supplies, healing or Survival tuning.

### Slice-10 Back Lanes composition

A preparation/detour route using accepted Back Lanes/provisions remains a valid strategic alternative. Representative budget is about 8160s / 2h 16m with approximately 6.50 Hydration and 4.38 Satiety loss.

It is not automatically faster for the direct rescue, which is desirable: Bellhollow preparation is a strategic choice that becomes more attractive when exploiting the corrected world's extra days.

Maren's accepted 600s / 4-herb / +30 Health treatment remains optional and does not alter deadline rules.

### Force benchmark

The accepted representative self-funded force route remains mechanically feasible:

- two Overchannels to obtain enough mana;
- sentry bypass;
- direct tower travel/gate/inner access;
- m_disrupt_by_force.

Representative zero-Mastery total: about **9060s / 2h 31m**.

The 60-mana force cost and Heavy lived time remain meaningful. No special rescue supply is introduced.

### Evidence acquisition

The two new 1800s evidence reads and optional calibration actions are retained Knowledge work. A successful rescue loop is not required to rediscover them. This is intentional: uncertainty is converted into permanent understanding over prior loops, then execution becomes a route-planning problem.

---

## 11. UI and information-boundary contract

### 11.1 TopBar

Keep the ordinary world clock as the primary time display.

Add one compact Catastrophe forecast slot only when getPlayerDeadlineProjection for the active catastrophe target is not unknown.

Allowed states:

- unknown: no catastrophe label, target, countdown, bar, hidden percentage or ARIA precision;
- approximate: authored approximate text only;
- exact uncorrected: Catastrophe forecast · Day 3 · 00:00;
- after prevention: prior forecast becomes historical/inapplicable; no 120h replacement appears unless separately earned;
- corrected approximate: authored approximate wording only;
- corrected exact: Catastrophe forecast · Day 6 · 00:00.

No permanent red doom bar, fraction, pulse or secretly rescaled 48h->120h meter.

### 11.2 CharacterPanel

Rescue-local timing belongs below current place and above Health/Survival, because it is a current physical situation, not global progression.

Before local timing Knowledge: no numeric rescue deadline.

Approximate local Knowledge may show:

**Rescue · terminal lock in the later phase of the second day**

Exact local Knowledge shows:

**Rescue · complete before Day 2 · 12:00**

The word **before** is mandatory.

After prevented:

**Wren/Kestrel safe this loop · terminal coupling prevented**

After coupled:

**Terminal coupling completed · rescue failed this loop**

States must be textually distinct without relying on colour.

### 11.3 World / Actions

Keep rescue as the existing contextual act_confront_wizard action in wizard_tower_inner. Do not add a global Rescue button, quest panel or rescue progress system.

Method cards continue to show:

- resulting duration;
- resource cost;
- exertion;
- known danger;
- Stop/committed behavior.

Only when exact local deadline Knowledge is active may the UI compare:

elapsed + resultingMethodDuration < 129600

and show a learned feasibility label.

Exact tie must say, in substance:

**Too late — completion at the boundary loses.**

Use strict <, never <=.

No hidden engine value may disable, colour or label a Method before the protagonist knows the deadline.

### 11.4 Journal evidence

Within existing Journal Intel presentation, add optional authored semantic metadata:

~~~ts
evidenceKind?: "theory" | "observed" | "contradiction"
~~~

Do not infer it from IDs.

Use visible labels:

- Theory — Vane's interpretation;
- Observed — direct evidence/measurement;
- Contradiction — evidence that does not fit the theory.

No evidence percentage, evidence graph or “2/4” checklist.

Recommended classification:

- topic_vane_relief_anchor_theory: theory;
- evidence_candidate_screening: observed;
- evidence_vane_authorization: observed;
- evidence_glyph_grammar: observed;
- evidence_living_anchor: observed;
- evidence_flow_imbalance: observed;
- evidence_scale_error: contradiction;
- evidence_unified_proof: contradiction.

### 11.5 Summary and Act-1 transition

Rescue success does not open Summary and does not end the loop.

The Act-1 transition crystallizes only after the corrected catastrophe has later occurred and evt_act1_complete has set act1_complete.

On that corrected-catastrophe Summary, add one section:

**Act I complete — The Hollow**

It must communicate:

- Wren/Kestrel was saved in that loop;
- the old expected ending did not happen;
- the world still ended later;
- stopping Vane mattered but did not solve the deeper problem;
- the next question is larger than Vane's ritual.

The normal primary action remains Begin Loop N+1.

Do not use objective_complete for the rescue. Do not set campaignComplete.

### 11.6 Knowledge-safe timestamps

Current exact elapsed display in Summary, Journal Loop History and World activity can leak hidden 36h/48h/120h values.

Create one shared player-safe timing formatter/resolver for deadline-sensitive records.

Rules:

- ordinary non-deadline actions/deaths may retain exact elapsed time;
- deadline-sensitive log entries expose only the protagonist's earned precision;
- catastrophe-ended Summary duration must not print an engine-perfect hidden deadline unless exact Knowledge was already earned;
- Loop History must follow the same rule;
- a hidden precise value must not exist in title, aria-label, data attributes or visually hidden text;
- previously observed events may become interpretable more precisely later only when the fiction legitimately supports that inference.

### 11.7 Map and Learning

Map/Routes:

- no rescue deadline overlay;
- no route “safe/late” comparison until exact local deadline Knowledge exists;
- preserve accepted Slice-10 Back Lanes labels and keyboard operation.

Learning:

- no Rescue XP, rescue bar, deadline meter or evidence checklist;
- preserve current Skill/Mastery terminology, plateau feedback and divergence;
- new rescue Methods use ordinary contextual Method discovery.

### 11.8 Responsive and accessibility

Acceptance target remains approximately 400 CSS px width / 800 px height at 1.3x text scale.

Require:

- no horizontal overflow in TopBar, CharacterPanel, World Method cards, Journal evidence labels or Summary;
- interactive targets remain approximately 44 CSS px where applicable;
- keyboard operation remains complete;
- status is never colour-only;
- no countdown is aria-live;
- success/failure/forecast changes announce once rather than ticking continuously;
- screen-reader precision exactly matches visible precision.

---

## 12. Act-1 causal completion

Rescue is the Act-1 **victory**, but durable Act-1 narrative completion is earned only after the player has enough evidence to understand what that victory means.

### 12.1 Corrected catastrophe observations

Three authored catastropheDeadlineReached events run for catastrophe_corrected in explicit priority order. Conditions are evaluated after higher-priority same-boundary effects, so the first corrected catastrophe can resolve the causal chain deterministically in one expiry.

**evt_catastrophe_corrected_observed — priority 300**

Always grants:

- knowledge_catastrophe_corrected_observed;
- normal corrected-catastrophe notable/log evidence.

This is observation of the deeper catastrophe. By itself it teaches only the approximate corrected timing defined in section 8.6.

**evt_vane_acceleration_proven — priority 200**

Requires:

- knowledge_old_forecast_invalidated.

Effects:

- grant knowledge_vane_acceleration_proven;
- add the causal notable/log beat.

Player-facing meaning:

> Stopping Vane changed the timing. The world still ended. Vane accelerated a failure he did not create.

This is the deepest Act-1 causal conclusion. It does not name what the deeper system is.

### 12.2 Act-1 completion event

**evt_act1_complete — priority 100** is a catastropheDeadlineReached event for catastrophe_corrected and requires all of:

- knowledge_old_forecast_invalidated;
- knowledge_vane_acceleration_proven;
- evidence_candidate_screening;
- evidence_vane_authorization;
- evidence_living_anchor;
- evidence_flow_imbalance;
- evidence_unified_proof;
- loreKnown(lore_vane_kindness);
- act1_complete == false.

Effects:

- set persistent act1_complete = true;
- add one Act-1 completion notable/log marker used by Summary;
- no physical rescue/catastrophe change;
- no campaignComplete;
- no permanent suppression of Wren/Kestrel's next-loop kidnapping.

Same-deadline event ordering is therefore fixed: corrected observation (300) -> causal acceleration proof (200) -> Act-1 completion (100), with stable event ID as the secondary order for any equal priority. No implementation may depend on JSON/pack iteration order.

This ensures a force-first player can physically succeed before fully understanding Vane, but the story does not falsely claim the Act's moral/cosmological proof is complete until the evidence exists.

---

## 13. Existing-content migration matrix

| Current content | Slice-11 ruling |
| --- | --- |
| Wren/Kestrel orchard characterization | KEEP. Crows, boots, Sema joke, curiosity and ordinary observation remain. |
| lore_vane_kindness | KEEP verbatim in meaning. It is independent evidence of prior kindness. |
| lore_ritual_purpose | KEEP as Vane's sincere theory/want, not objective cosmology. |
| command-tent clue / topic_wizard_trail | KEEP. Camp arrival alone still does not reveal tower. Strengthen order to identify the specific target/no substitution. |
| lore_bandit_ledger | KEEP. “living, undamaged” becomes technical handling evidence. |
| topic_ritual_anchor | KEEP stable ID. |
| evidence_glyph_grammar | REINTERPRET as missing system-boundary representation, not a fatal typo. |
| evidence_living_anchor | EXPAND with low-but-nonzero living drift, terminal lock and lethal no-safe-release state. |
| evidence_flow_imbalance | REWRITE so local flow really improves while the model fails to account for source/boundary behavior. |
| evidence_scale_error | KEEP ID, replace title/text with missing-boundary/model-nonclosure finding. |
| evidence_unified_proof | KEEP ID, replace “ritual consumes continent by arithmetic” with falsification of Vane's Relief Anchor model. |
| act_fuse_the_proof prefix count | REPLACE with four explicit technical evidence topics. |
| m_present_proof prefix count | REPLACE with explicit unified/candidate/authorization + unresolved requirements. |
| m_disrupt_by_force | KEEP duration/cost/capability; add legitimate discovery + unresolved physical requirement. |
| m_plead | KEEP as failed social route; remove arbitrary death/end-loop consequence. |
| dlg_scale_error | REWRITE. The conclusion is “the model leaves something out,” not “he did math at the wrong size.” |
| dlg_ending_plead | REWRITE with Vane's explicit knowing lethal choice; no death/reset. |
| dlg_ending_argue | REWRITE as cooperative decoupling. Remove “doom stopped”, world-saved claim, campaignComplete and objective_complete. Loop continues. |
| dlg_ending_fight | REWRITE as controlled force decoupling. Remove world-saved/campaign ending. Loop continues. |
| campaignComplete / campaignEndingPeaceful new grants | REMOVE from new flow. Legacy saved values remain inert and do not map to act1_complete or physical rescue. |
| old ending achievements | Do not newly grant misleading “end of world” achievements. Existing saved achievement strings remain loadable/inert. |
| evt_doom_warning | KEEP ID if useful, but remove “Four hours” leakage. It may provide sensory precursor prose only; timestamp rendering remains Knowledge-safe. |
| dlg_wake | REMOVE early tower/doom-clock omniscience. Default wake knows only what retained Knowledge legitimately supports. |
| evt_wake log | REMOVE “doom clock is running” omniscience. |
| hard-coded Game/LoopboundGame/LoopManager catastrophe prose | REMOVE story-specific wording from core; use active profile authored headline plus generic fallback. |
| current story regression expecting campaignComplete/objective_complete | REPLACE with rescue -> continued loop -> old-window survival -> corrected catastrophe -> reset tests. |
| src/content/index.ts runtime story mutations | Do not add new Slice-11 story there. Existing runtime-injected command-tent material may be migrated only where necessary; new evidence/deadline story belongs in normal content JSON. |

Legacy campaignComplete on an imported save is historical debris only. It does not mark act1_complete, prevented, corrected, rescued or 120h-known.

---

## 14. Save/load, old-save repair and offline rules

### 14.1 Same-loop save/load

A valid Slice-11 save/load round-trip preserves:

- elapsed in-loop time;
- terminal_coupling current state;
- active catastrophe profile identity;
- deadline total consistent with that profile;
- active task and remaining time;
- current physical friend outcome derived from state;
- all normal Health/Survival/resources/current-loop state.

Required valid pairs:

- unresolved + catastrophe_uncorrected + 172800;
- prevented + catastrophe_corrected + 432000;
- coupled + catastrophe_uncorrected + 172800.

Loading prevented may not collapse to 48h. Loading coupled may not revive Wren/Kestrel.

### 14.2 DoomClock persisted shape

DoomClock needs an authoritative profile identity or equivalent persisted validated association. The minimum semantic shape is:

~~~ts
interface DoomClock {
  profileId: string;
  totalDurationSec: number;
  elapsedSec: number;
}
~~~

totalDurationSec remains for compatibility/current callers, but profileId is authoritative for repair and content lookup. The two must agree.

### 14.3 Legacy saves

If Slice-11 current-loop state/profile fields are absent:

- initialize terminal_coupling = unresolved;
- initialize profile = catastrophe_uncorrected;
- initialize/repair totalDurationSec = 172800;
- never infer prevented from campaignComplete, evidence, prior endings, loop count, Journal topics or achievements;
- after repair, if elapsed/inLoop time is already >=129600 and state is unresolved, settle evt_terminal_coupling_deadline before gameplay resumes;
- no old save receives a free rescue or 120h state.

### 14.4 Malformed saves

Unknown machine state, unknown profile, inconsistent state/profile pair, non-finite deadline, negative deadline or impossible profile duration is corruption.

Fail conservatively to:

unresolved + catastrophe_uncorrected + 172800

then immediately settle any already-due strict boundary from elapsed time.

Never repair corruption into prevented/corrected.

This may deny a corrupted save an earned rescue; it must never manufacture one.

### 14.5 Offline progression

Safe offline progression must use the same boundary scheduler semantics as live play.

Required cases:

- a safe task whose true completion timestamp is <129600 may remain at zero remaining and complete on the next live zero-time settlement before the boundary;
- completion timestamp exactly 129600 loses because the strict boundary settles first;
- large offline intervals split/stop at 129600 when unresolved;
- corrected profile 432000 is respected after a saved rescue;
- no offline path adds +72h, skips coupled, or manufactures 120h Knowledge;
- dangerous current behavior remains live-only unless separately changed by an accepted future contract.

---

## 15. Static/runtime validation

Every new primitive receives both repository/static validation and editable/runtime validation.

### State machines

Validate:

- nonblank unique machine IDs;
- nonempty unique state IDs;
- initial state exists;
- transition from/to states exist;
- duplicate/contradictory transitions rejected;
- referenced catastrophe profiles exist;
- at most one active machine controls catastrophe profile;
- loopState conditions reference real machine/state IDs;
- loreKnown conditions reference real Lore IDs;
- transitionLoopState effects reference real machine/state IDs;
- illegal runtime transitions fail closed.

### Catastrophe profiles

Validate:

- nonblank unique IDs;
- finite positive absoluteFromLoopStartSec;
- catastrophe_uncorrected is exactly 172800;
- catastrophe_corrected is exactly 432000;
- baseline profile agrees with legacy balance.doomClockTotalSec while that compatibility field exists;
- expiryHeadline is nonblank;
- no additive extension field is introduced.

### Strict boundaries

Validate:

- finite nonnegative boundary time;
- evt_terminal_coupling_deadline is exactly 129600;
- conditions/effects/references are valid;
- multiple same-time strict events resolve by priority, then stable event ID order;
- inLoopBoundary remains distinct from inLoopTimeAtLeast.

### Expiry observation hooks

Validate catastropheDeadlineReached profile references.

Same-profile expiry hooks must resolve by descending authored priority and then stable event ID, with later conditions seeing earlier effects at that same boundary. Slice 11 specifically requires corrected-observed 300 -> acceleration-proven 200 -> act1-complete 100.

Runtime must guarantee expiry still occurs even if observation content is malformed. Observation hooks cannot change the active catastrophe profile or escape the deadline.

### interruptActiveTask

Validate actionId and methodIds against content. Malformed references fail closed/no-op rather than cancelling unrelated work.

### Deadline Knowledge

Validate:

- unique DeadlineKnowledgeDef IDs;
- target profile/boundary exists;
- stage ranks are unique/deterministic;
- exact stage has no authored duplicate target number;
- approximate stage has nonblank authored text;
- all conditions are valid;
- exact target is unavailable unless exact conditions pass;
- inactive/historical behavior is deterministic.

### Journal evidence metadata

evidenceKind, when present, is one of theory / observed / contradiction. Do not derive it from an evidence_ prefix.

### Content-specific regression validators

Require:

- no technical proof gate uses journalTopicCountAtLeast with prefix evidence_;
- successful rescue content does not set campaignComplete;
- rescue success does not end the loop;
- no core clock branch contains Wren/Kestrel/Vane/tower IDs;
- no core catastrophe headline claims “ritual completes” as universal truth.

---

## 16. Deterministic Slice-11 acceptance tests

Agent 40 must add focused Slice-11 tests at minimum for:

### State/deadline

1. prevention completion at 129599.x succeeds;
2. completion at exactly 129600 loses;
3. completion after 129600 loses;
4. start-before / finish-after loses;
5. partial work changes no deadline;
6. unresolved -> coupled at 129600;
7. coupled is irreversible until reset;
8. coupling does not end the loop;
9. both proof and force qualifying routes reach prevented + corrected;
10. pleading changes neither state nor deadline;
11. duplicate prevention is idempotent/non-stacking;
12. coupled -> prevented is rejected;
13. opening loop starts at absolute 172800;
14. timely prevention assigns exactly absolute 432000;
15. the transition is not additive;
16. uncorrected catastrophe ends at 172800;
17. prevented loop survives 172800;
18. corrected catastrophe ends at 432000.

### Scheduler/determinism

19. one large step crossing 36h equals equivalent partitions;
20. internal step divisibility does not affect result;
21. Health death tie still beats completion;
22. catastrophe expiry tie still beats completion;
23. strict 36h boundary tie beats rescue completion;
24. same-time strict events use priority then stable ID;
25. restored save at/after due 36h settles before new action;
26. safe offline crossing 36h matches live state;
27. offline exact-tie completion loses.

### Rescue/action behavior

28. proof prerequisites are explicit topics, not an evidence count;
29. candidate/authorization topics cannot substitute for missing technical proof;
30. force remains hidden until anchor/bridge understanding is earned;
31. force pays 60 mana;
32. cancellation refunds nothing;
33. 36h interruption suppresses completion grants/events;
34. no Rescue XP/bar/progress field exists.

### Knowledge

35. raw 129600 does not create rescue UI;
36. raw 172800 does not create catastrophe UI;
37. first uncorrected expiry grants approximate observation only;
38. exact terminal Knowledge requires calibration;
39. exact opening Knowledge requires calibration;
40. prevention makes opening forecast historical in current loop;
41. prevention grants zero corrected precision;
42. old-window pass grants historical causal evidence without revealing 120h;
43. first corrected catastrophe grants approximate corrected Knowledge only;
44. exact corrected 120h requires a later corrected-loop calibration;
45. exact 120h Knowledge is inactive on a fresh uncorrected loop;
46. Summary, Loop History, activity log, title/ARIA/hidden DOM never leak more precision than Knowledge;
47. exact feasibility uses strict <.

### Save/reset/repair

48. save/load unresolved;
49. save/load prevented + corrected;
50. save/load coupled;
51. next loop resets to unresolved + uncorrected 172800;
52. physical Wren/Kestrel rescue resets;
53. Knowledge/Skill/Mastery/Methods/routes persist;
54. legacy campaignComplete does not grant rescue/act1_complete/corrected profile;
55. legacy save already past 36h becomes coupled before play;
56. malformed state/profile never repairs into prevented/corrected.

### Story/content

57. camp arrival still does not reveal tower;
58. command-tent clue still does;
59. candidate screening proves multiple viable candidates;
60. Vane authorization proves knowing lethal choice;
61. prior kindness and world-saving theory remain present;
62. flow evidence includes real local improvement;
63. unified proof falsifies the model without naming protected cosmology;
64. rescue does not end the loop;
65. old expected window can pass in corrected state;
66. later corrected catastrophe still happens;
67. corrected catastrophe resolves observed -> acceleration proof -> act1_complete in priority order on the same expiry when all prerequisites are present;
68. loreKnown(lore_vane_kindness) is required and validated for Act-1 completion;
69. next loop still kidnaps Wren/Kestrel;
70. protected Act-2 mysteries are absent from player-facing content/metadata.

### Feasibility/regression

71. zero-Mastery 7260s cooperative rescue benchmark remains feasible;
72. Survival projection remains approximately 5.84 Hydration / 3.92 Satiety;
73. force self-funding benchmark remains feasible;
74. Back Lanes compose without changing deadlines;
75. Maren treatment composes without changing deadlines;
76. sentry alternate Methods remain functional;
77. finite exact Mastery remains finite;
78. Swordsmanship plateau/teacher behavior remains intact;
79. Health/Hydration/Satiety/auto-supply suites remain green.

Run the current CI_CHECKS.md contract on the implementation PR: content validation, typecheck, lint, format check, web build, content tests, unit tests, browser Playwright smoke and production audit, plus platform checks if platform paths change.

---

## 17. Complete plan.md Act-1 acceptance matrix

| ID | plan.md acceptance | Deterministic Slice-11 proof |
| --- | --- | --- |
| A01 | death/reset preserves intended learning, not physical state | existing loop/progression suites + S11 reset tests 51-53 |
| A02 | Hollow becomes an efficient repeated launch route | existing exploration/Mastery/Slice-10 route regressions remain green |
| A03 | exploration persists | existing exploration reset tests remain green |
| A04 | missing capability creates a real problem before solution | sentry/tower gates remain; force/proof discovery remains Knowledge-gated |
| A05 | broad Skill improves, slows and reaches self-taught ceiling | existing skill-learning plateau suites |
| A06 | believable teacher raises learning potential, not competence | existing Slice-6 Serah regression + Slice-10 retained regression |
| A07 | exact repeated-action Mastery can outrun broad Skill | existing exact-mastery tests |
| A08 | west-sentry exact Mastery is finite | existing hard-cap tests + S11 regression 77 |
| A09 | magic, Skill, equipment, observation and Methods provide alternatives | existing sentry families + proof/force rescue Methods |
| A10 | Health, faster Hydration and slower Satiety matter | existing Slice-8/9 + S11 feasibility 71-73 |
| A11 | carried food/water auto-use works | existing Slice-9 auto-supply suite |
| A12 | injuries recover through time/resources, not free regen | existing Hollow/Maren recovery suites |
| A13 | dangerous failure can teach without suicide optimum | current lived-learning/finite caps + coupling gives no special reward |
| A14 | sentry is beatable/bypassable in substantially different ways | retained Sword/Evocation/Slip families |
| A15 | catastrophe first appears without omniscient countdown | S11 Knowledge tests 35-37 + UI E2E |
| A16 | later timing precision never exceeds protagonist Knowledge | DeadlineKnowledge resolver + tests 38-47 |
| A17 | Discovery, Skill, Mastery and Method stay distinct | no new rescue progression system; existing Learning contract retained |
| A18 | player-facing Mastery/Skill terminology remains consistent | Learning untouched except regressions |
| A19 | plateau feedback and renewed post-instruction learning remain truthful | existing Skill UI/tests |
| A20 | broad Skill and exact Mastery can diverge visibly | existing Learning regressions |
| A21 | sentry hidden information stays hidden until observed | existing discovery conditions + no new deadline leakage |
| A22 | Methods remain contextually discovered | force discoveredIf + existing Method rules |
| A23 | resulting action time/cost is available to optimizers | World Method cards retained; deadline feasibility only when exact knowledge |
| A24 | ~400px / 1.3x UI is usable and non-colour-only | S11 responsive/accessibility E2E |
| A25 | Bellhollow remains a community, not trainer menu | accepted Slice-10 Maren/Back Lanes remain; no deadline dashboard there |
| A26 | Vane has sincere salvation motive and prior kindness while knowingly choosing lethal cost | kindness + ritual purpose + authorization + rewritten confrontation |
| A27 | save Wren/Kestrel and prevent Vane's acceleration | proof/force -> prevented before 36h |
| A28 | old catastrophe moment passes | evt_old_catastrophe_window_passed at corrected 48h |
| A29 | world later ends anyway | catastrophe_corrected expiry at 120h |
| A30 | later loops require rescue again and get cheaper through retained learning | physical reset + retained Knowledge/Skill/Mastery/Methods/routes; no Routine Compression implementation |
| A31 | Act 1 leaves a bigger causal question | knowledge_vane_acceleration_proven without protected cosmology |
| A32 | farther content becomes reachable through compression plus story-earned time | corrected 120h physical state plus existing route/Mastery systems |
| A33 | Act 2 can treat formal magic schools as long discovery/admission projects | no school shortcut added by Slice 11 |
| A34 | ordinary magic remains a years/decades mastery problem, with looping as lethal accelerator | no global magic rebalance; existing aptitude/progression retained |

Agent 50 must evaluate the full matrix, not only the new rescue/deadline tests.

---

## 18. Implementation lanes and order

Agent 40 should implement the smallest coherent vertical change in this order:

1. **Model/content primitives:** state machine, deadline profiles, loopState condition, transitionLoopState, inLoopBoundary, catastropheDeadlineReached, interruptActiveTask, DoomClock profile identity, DeadlineKnowledgeDef and evidenceKind metadata.
2. **Validation/repair:** repository validator, editable/runtime validator, old-save repair and state/profile consistency.
3. **Scheduler:** extend the existing LoopboundGame boundary scheduler and safe offline path; preserve Health/Survival/current task tie contracts.
4. **Story content migration:** tower/bandit/wake/evidence/ending/headline changes, new evidence actions, calibration actions, old-window and catastrophe observation events.
5. **Knowledge projection:** one domain resolver for active truth vs player-safe projection.
6. **UI:** TopBar forecast, CharacterPanel rescue state, World Method feasibility, Journal evidence labels, Knowledge-safe time formatting, Act-1 Summary transition.
7. **Tests/docs:** focused Slice-11 unit/content/E2E matrix, current authoring docs for new primitives, CI contract.

Do not create parallel rescue/deadline systems. Extend existing EventEngine/content primitives and the established boundary scheduler.

---

## 19. Final cross-discipline resolutions

### Story / Gameplay

- Wren/Kestrel is non-unique and selected for low phase drift plus logistics.
- Vane is sincere and previously kind, but knowingly authorizes lethal coupling.
- The ritual genuinely improves local flow.
- The technical case falsifies Vane's model without revealing the true cosmology.
- Physical prevention is full decoupling before terminal lock.
- Rescue success changes the catastrophe profile but not protagonist Knowledge.
- The later catastrophe proves acceleration rather than root causation.

### Gameplay / UX

- 36h, 48h and 120h are exact engine truths.
- UI precision is entirely Knowledge-owned.
- Exact feasibility is allowed only with exact local Knowledge and uses strict <.
- No Rescue bar, doom percentage, hidden denominator or deadline-derived colour state.
- Current action duration/cost and normal Method discovery remain the optimizer surface.

### Story / UX

- The old 48h forecast becomes historical after prevention.
- The first corrected world has no known exact deadline.
- The old expected window passing is a causal story beat, not a numeric reward notification.
- Act-1 completion appears only after later catastrophe and full causal evidence.
- Summary/log/history wording must not accidentally teach exact hidden timing.

### Persistence

- physical rescue/corrected state is loop-local;
- Knowledge/Skill/Mastery/Methods/routes are retained;
- act1_complete is retained narrative progression only;
- legacy campaignComplete is inert and does not migrate into favourable new state;
- repaired/corrupt saves fail away from free rescue.

---

# SLICE 11 IMPLEMENTATION READY

Story, Gameplay and UX are READY. Slice 10 is independently Agent-50 accepted and merged into current main. The Slice-11 planning branch has been rebased onto that accepted implementation. Rescue, evidence, strict 36h coupling, absolute 48h->120h catastrophe replacement, deterministic ordering, Knowledge disclosure, repeated-loop semantics, accepted Slice-10 feasibility, UI, migration, old-save repair, validation and complete Act-1 acceptance are reconciled.

No implementation-critical design choice remains for Agent 40. Agent 40 still owns ordinary implementation structure — TypeScript file/function decomposition, exact internal helper names, migration mechanics and test organization — but not the gameplay/story/UX semantics above.
