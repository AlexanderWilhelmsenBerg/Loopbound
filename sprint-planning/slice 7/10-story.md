# Slice 7 — Story & Worldbuilding handoff

**Agent:** 10 — Story & Worldbuilding  
**Scope:** Slice 7 — Method integration  
**Planning PR:** Forgejo PR #4 — `Plan Slice 7 Method integration`  
**Branch:** `mcp/slice-7-readiness`

## Reviewed state

This handoff was written against the following exact Forgejo state:

- `main`: `31608053f88a71c405b9786932904d7c90c8f445`
- PR #4 HEAD reviewed before this handoff commit: `303a7a5304c0c1f87cf0d5df0883887e791461f8`
- Slice-6 implementation PR #5 HEAD: `fa452a40ecf3f165935b5a01810cde08a998b874`

Slice 5 is merged and independently accepted. Slice 6 is still an open implementation workstream and is **not yet independently accepted**. At the reviewed PR #5 HEAD, the generic Skill-ceiling primitives and the authored Serah reveal, demonstration and lesson content are present. The reviewed Serah prose remains strictly about Swordsmanship measure, recovery, balance and guard; the Slice-6 delta does not modify the Hollow sentry Method, `method_slip_past`, or `skill_shadowstep_known`. PR #5 is still active and not independently accepted, and its exact-head Forgejo Actions run #84 was failing at this review point. Agent 00 must therefore refresh and reconcile this Story handoff against the eventual independently accepted Slice-6 implementation before declaring Slice 7 implementation-ready.

At the reviewed PR #4 HEAD, neither `20-gameplay.md` nor `30-ux.md` has landed yet. There is therefore no Gameplay/UX specialist contract to override or reconcile in this pass. The cross-discipline dependencies below are explicit handoff items for Agent 00 once those reports exist.

## Story decision

The selected sentry alternative for the Slice-7 vertical slice is:

- action: `act_fight_bandit_sentry` — **Deal with the bandit sentry**
- Method: `method_slip_past` — **Slip past him**

This is the strongest Story proof among the current authored alternatives because the repository already contains all of the fiction needed to separate **conceiving a solution** from **being capable of executing it**.

The Hollow's existing 90% exploration milestone, `poi_hollow_west_watch` (**The Western Watch Route**), has the protagonist deliberately watch the sentry's beat. The existing dialogue establishes concrete local knowledge: the split oak, the sentry's repeated turn, an eleven-minute rhythm, and a gap in camp coverage before dawn. Most importantly, the protagonist already states the intended Slice-7 distinction:

> There is a way past him that costs nothing. I just don't know how to move like that.

That is exactly the fiction Slice 7 needs. The protagonist has discovered a contextual solution to **this sentry problem**, but does not automatically possess the capability required to perform it.

The alternative also stays cleanly orthogonal to Slice-6 Swordsmanship instruction. It proves that Methods are not branches of a Swordsmanship tree and avoids inventing a new Method merely to demonstrate the system.

## Discovery fiction — when the Method becomes conceivable

The canonical sentry-specific discovery is the existing Hollow exploration milestone:

`poi_hollow_west_watch` — **The Western Watch Route**

The Method becomes conceivable only after the protagonist has legitimately learned that exact observation.

The fiction learned at that moment is narrow:

1. the west sentry follows a repeatable beat rather than watching every approach continuously;
2. the protagonist has observed where he stands and turns;
3. the protagonist has identified the existing eleven-minute rhythm;
4. camp coverage has an observed weak period before dawn;
5. the protagonist can infer that a timed, non-combat passage is possible;
6. the protagonist also understands that knowing the opening is not the same as being able to move through it successfully.

This is sufficient to make **Slip past him** a legitimate known possibility.

Authored Method existence is not protagonist knowledge. Before `poi_hollow_west_watch` is known, `method_slip_past` must not be named, hinted, counted, represented by an empty slot, or otherwise advertised merely because its content definition exists.

### Why `topic_bandit_movements` is not enough by itself

The current Method requires `topic_bandit_movements`, and the west-watch observation grants that topic. However, that topic is broader patrol intelligence and can also be granted by other content. Its text says that guard coverage is lightest at dawn and the west sentry stands alone; it does not necessarily establish the exact local inference that the protagonist can personally time a passage past this sentry.

For Story purposes, `poi_hollow_west_watch` is therefore the canonical **Method-conception truth**. `topic_bandit_movements` may remain supporting Knowledge or an additional mechanical prerequisite, but possessing that broader topic alone must not advertise this sentry-specific Method unless the granting fiction genuinely supplies the same local inference.

Agent 20 / Agent 40 may choose the smallest generic representation that respects this boundary. Story does not require a duplicate permanent flag if the existing exact Journal/Knowledge truth can be used directly.

## Current visibility conflict that Slice 7 must resolve

Current `ActionMethod` behavior has only usability requirements plus the opt-in `lockedHint` presentation. A Method with an unmet requirement and a `lockedHint` is deliberately shown by name as a locked Method.

`method_slip_past` currently has:

- an unmet Knowledge/capability requirement set; and
- `lockedHint: "a way of moving you have not been taught"`.

That means the current presentation can reveal **Slip past him** before the west-watch observation has made that idea conceivable.

This is incompatible with the Slice-7 Story boundary.

The Story requirement is not “hide all locked Methods.” It is the more useful separation:

**unknown Method → discovered but unusable Method → available Method**

A Method can only enter the middle state after a legitimate discovery. The existing locked-hint prose is appropriate **after** discovery; it is not an authorization to reveal the Method before discovery.

Gameplay/engineering should solve that generically. Story does not authorize a sentry-specific engine branch.

## Persistent Knowledge

The existing exact Journal topic `poi_hollow_west_watch` already records the sentry-specific fact:

> The west sentry walks a beat and the beat has a rhythm: where he stands, when he turns, and the hour the whole camp's coverage thins to nothing.

That is sufficient persistent Story Knowledge for this slice.

The broader `topic_bandit_movements` may continue to coexist as general patrol intelligence. No Method-specific codex entry is needed.

Once the protagonist has discovered the western watch route, they remember the concept across loops. They do **not** need to lie in the bracken and rediscover the idea every morning.

## Discovered but unusable — Story meaning

Slice 7 should intentionally support this state for `method_slip_past`.

After `poi_hollow_west_watch` is known but before the required movement capability is legitimately known, the protagonist may truthfully understand:

- there is a timing window past this particular sentry;
- the route can plausibly be crossed without defeating him;
- their current problem is execution, not ignorance of the opening;
- they do not yet know how to move through that opening reliably.

The existing locked prose — **“a way of moving you have not been taught”** — is Story-valid in this state.

It names the protagonist's deficiency without supplying the answer to it.

The presentation must **not** expose `skill_shadowstep_known` as an internal flag or automatically call the missing capability “Shadowstep” unless the protagonist has separately learned that name/concept from legitimate fiction. It must not reveal a teacher, school, location or acquisition route that the protagonist has not discovered.

If the protagonist acquires the required movement capability **before** observing the west sentry, that capability still must not reveal the Method. They know how to move; they do not yet know that this particular sentry has a timed opening. In that route, the Method should move directly from hidden to available when the western-watch discovery occurs.

## Availability — Story meaning

**Slip past him** is Story-available only when both kinds of truth have become legitimate protagonist knowledge:

1. the protagonist knows the west sentry's exploitable timing through the canonical western-watch discovery (or a future source that truthfully teaches the same exact fact); and
2. the protagonist has legitimately acquired the movement capability currently represented by `skill_shadowstep_known`.

Availability means only:

> I know the opening, and I know how to move through it.

It does **not** mean:

- the protagonist has broad expertise in every stealth problem;
- the protagonist has mastered this sentry;
- the protagonist knows every combat move the sentry can make;
- the protagonist knows every future phase or response;
- the protagonist knows every other Method that could solve the action;
- the protagonist knows how many total solutions exist;
- the protagonist has learned anything about later sentry behavior that was not observed.

The Method remains a contextual solution to this obstacle.

## Capability-source dependency

At the reviewed repository state, `skill_shadowstep_known` is defined and referenced, but there is no production content source that grants it.

The only current loaded-content occurrences are its definition plus the west-watch/method references. Therefore the selected Method can currently be **conceived but cannot become usable through ordinary production play**.

Agent 10 does not invent a Shadowstep trainer, guild, technique school or unrelated lesson merely to close that mechanical gap.

For the Slice-7 vertical slice to prove availability end to end, Agent 20 / Agent 00 must do one of the following during integration:

- identify a legitimate current acquisition path that exists by then; or
- approve the smallest contextual acquisition source needed for the existing capability, with Story review of any new prose.

Any such source must teach the **movement capability**, not automatically tell the protagonist that the west sentry has this solution. The interesting Method is the protagonist's synthesis of separately learned capability plus sentry-specific observation.

If no legitimate capability source is approved within Slice 7, Agent 00 must treat end-to-end availability as unresolved rather than setting the flag arbitrarily.

## Familiar / mastered Method language

Slice 7 does **not** need a new fictional “Method mastery” ladder.

The existing Mastery system already carries familiarity/execution truth. Current `method_slip_past` uses the ordinary sentry action's exact-task familiarity plus its authored broad stealth family rather than owning a separate Method progression track.

Story therefore approves reusing existing Mastery truth contextually:

- **familiar with this sentry / this exact obstacle** is legitimate where exact Mastery supports it;
- broader stealth familiarity remains its separate existing execution truth;
- no “Method level,” “Method XP,” “Method mastered” progression is required.

A “fully familiar” sentry state must remain exactly what current exact Mastery means. It must never imply that all sentry Methods have been discovered, that every hidden move is known, or that an undiscovered alternative exists.

If Gameplay later proposes changing `method_slip_past` to a genuinely Method-specific exact-task ledger, that is a new mechanics decision and its Story-facing language must be rechecked. This Story handoff does not require that change.

## Sentry information boundary

The western-watch discovery may reveal exactly the authored observations that make the bypass conceivable:

- the sentry's repeated beat;
- the split-oak turn;
- the existing eleven-minute rhythm;
- the observed weak period in camp coverage before dawn;
- the inference that timing may permit a non-combat passage;
- the protagonist's current inability to execute that passage, when applicable.

It must not reveal:

- undiscovered sword/combat information beyond facts learned through the combat route itself;
- `method_evocation` or any other hidden alternative;
- a count or denominator of sentry solutions;
- hidden encounter completion percentage;
- future sentry phases or moves;
- guaranteed success against behavior the protagonist has not observed;
- the sentry's unresolved identity, allegiance or personal history;
- later camp/tower investigation facts merely because the protagonist watched this route.

The Act-1 contract intentionally leaves the sentry's exact identity/status unresolved. Slice 7 should not solve that Story question incidentally.

## Serah / Swordsmanship relationship

The selected Method is non-sword based. Serah Rook and the Slice-6 Swordsmanship lesson remain **orthogonal**.

Serah's measure/recovery correction may raise Swordsmanship learning potential and make the sword route a better long-term investment. It does not tell the protagonist that the sentry can be slipped past, teach the western-watch rhythm, grant the movement capability, or reveal another Method.

Likewise, plateauing Swordsmanship or completing Serah's lesson must not advertise **Slip past him**.

A protagonist who knows both Serah's correction and the western-watch route simply possesses two different strategic possibilities learned for different reasons. That is desirable: Methods should emerge from combining real knowledge and capabilities, not from a global progression tree.

The reviewed Slice-6 planning contract explicitly grants no Method or hidden sentry knowledge. The reviewed PR #5 implementation at `fa452a40ecf3f165935b5a01810cde08a998b874` still respects that boundary: Serah diagnoses and teaches Swordsmanship without mentioning a sentry bypass or non-sword Method. Agent 00 must nevertheless recheck the eventual independently accepted PR #5 implementation before final Slice-7 readiness.

## Loop reset behavior

Ordinary Loopbound memory semantics apply.

### Persists across loops

- the Journal/Knowledge that the western watch route exists;
- the remembered sentry timing already legitimately observed;
- the fact that a bypass is conceivable;
- the movement capability once it has a legitimate persistent acquisition route;
- existing applicable Mastery/familiarity.

### Resets with the world

- the sentry is physically back on duty;
- `sentry_down` / `sentry_slipped` and other loop-local physical outcomes reset;
- the camp's physical watch state resets;
- the sentry does not remember the protagonist;
- executing the bypass in one loop does not make the sentry permanently absent in the next.

The protagonist therefore does not rediscover the **concept**, but still has to recreate the **physical solution** each loop.

## Repeated-loop presentation

No large repeated dialogue tree is needed.

The existing western-watch discovery is already a persistent exploration/Journal reveal, so the normal repeated-loop presentation can simply rely on retained knowledge and make the contextual Method available/known without replaying the original discovery scene.

If future implementation does present the observation again after it is already known, the smallest Story-appropriate variant is recognition rather than rediscovery, for example:

> The beat is unchanged. Split oak, turn, eleven minutes.

That line is optional; Slice 7 does not require a new repeatable dialogue event merely for symmetry.

The sentry still behaves as if meeting the protagonist for the first time.

## Journal decision

Do **not** create a Method codex or a new “Slip past him” Journal category.

Use the existing Knowledge:

- `poi_hollow_west_watch` as the canonical sentry-specific discovery;
- `topic_bandit_movements` as broader supporting patrol intelligence where already relevant.

No additional Journal entry is required for the Slice-7 Story proof.

If implementation needs a read predicate for Method visibility, Story prefers consuming the existing retained Knowledge rather than duplicating the same fact into a second permanent “method discovered” story flag. Agent 20 / Agent 40 own the smallest generic technical representation.

## Narrow prose/content changes

The existing discovery dialogue and western-watch Journal entry are already strong enough to carry the Slice-7 fiction. No new Method, new NPC, new guild, new school, or large dialogue sequence is required.

The narrow Story-facing changes permitted/required are:

1. stop exposing **Slip past him** and its locked hint before the western-watch discovery makes the idea conceivable;
2. after discovery, reuse the current **Slip past him** label and the existing “a way of moving you have not been taught” deficiency language where the capability is still missing;
3. ensure the exact western-watch knowledge participates in Method discovery/availability so a broader patrol topic obtained elsewhere cannot accidentally reveal the sentry-specific solution;
4. if Agent 00 approves a real acquisition source for the currently unobtainable movement capability, author only the minimum prose needed to teach that capability, without having the source reveal the sentry Method automatically.

No other Story expansion is authorized by this handoff.

## Explicit non-reveals

Slice 7 must not reveal, directly or by UI implication:

- that there are three authored sentry Methods;
- that any undiscovered Method exists;
- a blank/locked slot for an undiscovered Method;
- `method_evocation` before its own legitimate requirements make it available;
- the internal name `skill_shadowstep_known` or a “Shadowstep” curriculum before that concept has been fictionally learned;
- where or from whom the missing movement capability can be learned unless that source has itself been discovered;
- hidden sentry phases, future moves or counters;
- encounter completion percentages or hidden denominators;
- the sentry's unresolved identity/status;
- Serah as a source of non-sword sentry knowledge;
- a global list of techniques, Methods, trainers or approaches.

## Cross-discipline handoff

At PR #4 HEAD `303a7a5304c0c1f87cf0d5df0883887e791461f8`, `20-gameplay.md` and `30-ux.md` are not yet present, so no specialist conflict can be adjudicated here.

Agent 00 must specifically reconcile the eventual Gameplay/UX reports against these Story requirements:

| Question | Story requirement |
| --- | --- |
| What makes the Method known? | Exact west-watch observation/Knowledge, not authored Method existence. |
| Can it be known while unusable? | Yes; that is the preferred proof for this slice. |
| What may the locked state say? | A timed bypass is known; execution capability is missing. Do not reveal the undiscovered source/name of that capability. |
| What happens if capability is learned first? | Method remains hidden until the sentry-specific observation is learned. |
| What happens if observation is learned first? | Method may be shown locked with the existing deficiency copy. |
| What makes it available? | Exact observation plus legitimately learned movement capability. |
| Does availability imply mastery? | No. Mastery remains separate existing truth. |
| Does full familiarity reveal other Methods? | No. |
| Does Serah reveal it? | No. |
| Does it need a new Journal entry? | No. |
| Does it need a global Method system in fiction? | No. |

If Gameplay treats “discovered” as arbitrary state unrelated to protagonist Knowledge, or UX displays a hidden alternative before the observation, that is a Story conflict and must come back to Agent 00 rather than being silently accepted.

## Unresolved dependencies for Agent 00

### 1. Slice-6 final acceptance

PR #5 is still open and not independently accepted. This handoff reviewed HEAD `fa452a40ecf3f165935b5a01810cde08a998b874`; exact-head Forgejo Actions run #84 was failing at the review point.

Before final Slice-7 readiness, refresh the exact accepted Slice-6 implementation and verify:

- Serah still grants no Method or hidden sentry knowledge;
- Swordsmanship source/lesson knowledge does not leak **Slip past him**;
- no new Slice-6 content redefines the western-watch observation or the movement-capability flag;
- persistence semantics remain ordinary retained Knowledge versus loop-local physical state.

### 2. Movement capability has no current production acquisition source

`skill_shadowstep_known` is currently not granted anywhere in loaded production content. Agent 00 / Agent 20 must resolve how the selected Method becomes executable end to end without inventing arbitrary state.

This is a Gameplay/integration dependency, not an invitation for Agent 40 to fabricate a trainer.

### 3. Discovery and usability need separate representation

Current `lockedHint` semantics conflate “known but unavailable” with “authored but unavailable.” Slice 7 needs a generic way to preserve the Story sequence:

**unknown → conceived but unusable → available**

The technical primitive belongs to Gameplay/implementation. The information boundary above is authoritative Story truth.

### 4. Gameplay and UX reports have not landed yet

Agent 00 must reconcile this handoff with `20-gameplay.md` and `30-ux.md` after they are committed. Do not let a later specialist report overwrite the Story knowledge boundary by implication.

## Story readiness verdict

The Story/Knowledge contract for the selected sentry Method is settled.

The existing fiction already supports a strong contextual Method discovery, a legitimate discovered-but-unusable state, ordinary loop-memory semantics, and a clean separation from Serah/Swordsmanship. No new global Method fiction is needed.

The remaining blockers are cross-discipline implementation-readiness dependencies: the currently absent movement-capability acquisition path, the generic discovery-versus-usability representation, the still-active Slice-6 implementation, and the not-yet-landed Gameplay/UX reports.

Those dependencies require Agent-00 integration, but they do not require Agent 10 to invent further Story rules.

STORY READY
