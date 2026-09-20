# Slice 7 — Story & Worldbuilding handoff

**Agent:** 10 — Story & Worldbuilding  
**Scope:** Slice 7 — Method integration  
**Planning PR:** Forgejo PR #4 — `Plan Slice 7 Method integration`  
**Branch:** `mcp/slice-7-readiness`


## Reviewed state

This capability-source reconciliation was written against the following exact Forgejo state:

- `main`: `31608053f88a71c405b9786932904d7c90c8f445`
- PR #4 HEAD before this reconciliation commit: `7d938088f4da632bde1860bca98fac55af70b6d3`
- Slice-6 implementation PR #5 exact HEAD: `5549f1186b9ea801fd10862c692608d417c1749f`

Slice 5 remains merged and independently accepted. Slice 6 remains open and has not yet recorded an independent Forgejo PR review/acceptance, but the exact-head Forgejo Actions run for `5549f1186b9ea801fd10862c692608d417c1749f` succeeded. The current Slice-6 implementation contains the authored Serah reveal, demonstration and Swordsmanship lesson plus the generic Skill-ceiling plumbing; it still does not modify `method_slip_past`, the western-watch discovery, or grant `skill_shadowstep_known`.

PR #4 now contains the landed `20-gameplay.md` and `30-ux.md` handoffs. Both preserve the Story boundary already established here: the exact western-watch observation makes the sentry bypass conceivable, while a separate persistent movement capability makes it executable. Gameplay's remaining Story dependency is therefore only the missing legitimate source for that movement capability; this reconciliation resolves that dependency without broadening Slice 7.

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


## Capability source — Serah Rook's quiet-footwork lesson

The authoritative existing-world source of `skill_shadowstep_known` is **Serah Rook at Bellhollow's existing watch drill**, teaching the protagonist **quiet footwork** as a small, separate physical lesson.

This is the smallest coherent source already supported by current fiction:

- `plan.md` already establishes Serah's Bellhollow role as **footwork, Swordsmanship and guarding**;
- the Slice-6 content already shows her correcting a watchman's feet, balance and guard at the drill;
- Bellhollow is already the first local teacher hub and is reachable before the west sentry is solved;
- the existing Train/instruction content pattern can represent one compact lesson without a new NPC, guild, school, curriculum or formal Skill tree.

The lesson is **not** the Slice-6 Swordsmanship lesson and must not be bundled into it. Serah's existing measure-and-recovery correction remains Swordsmanship-only. Quiet footwork is a second, narrow teaching beat that can be learned independently of Swordsmanship competence, Swordsmanship plateau state, and the western-watch observation. This preserves both route orders:

1. learn quiet footwork first → the protagonist knows how to move quietly, but `method_slip_past` remains undiscovered until `poi_hollow_west_watch`;
2. discover the western watch first → **Slip past him** may be known but unavailable until the protagonist later learns quiet footwork.

### Player experience

The protagonist practices crossing part of Serah's watch yard without advertising each step: place the foot under the body rather than reaching, settle weight before transferring it, keep balance through the next step, and stop fighting the ground. Serah corrects posture and weight transfer until the protagonist understands the movement principle well enough to retain it across loops.

This beat teaches **how to move quietly and with control**. It does not teach a particular bandit route or obstacle solution.

One compact new Serah dialogue/content beat is required for this lesson. No new character arc or repeated dialogue tree is required. Agent 20 owns the final time/access cost and Agent 40 owns the implementation using existing content primitives; Story does not require a new progression subsystem.

### Information boundary

The quiet-footwork lesson may reveal only that:

- Serah can teach controlled, quiet movement;
- foot placement, balance and weight transfer matter;
- the protagonist has learned that general movement capability.

It must **not** reveal or mention:

- the west sentry;
- `poi_hollow_west_watch`;
- the split oak, eleven-minute beat, dawn coverage gap or any patrol timing;
- **Slip past him** or any other sentry Method;
- `topic_bandit_movements`;
- the existence or number of alternate sentry solutions.

The sentry solution remains the protagonist's later synthesis of two independently earned truths:

> **quiet footwork capability + The Western Watch Route = Slip past him becomes usable**

### Player-facing terminology

Use **quiet footwork** for the taught capability and lesson. Do not expose `skill_shadowstep_known` to the player, and do not introduce **Shadowstep** as a formal technique, Skill, school or curriculum name in Slice 7. The internal flag may retain its existing identifier; the fiction should stay grounded.

### Story constraints for Agent 20 / Agent 40

- Keep the capability persistent once learned.
- Keep the quiet-footwork lesson independent of `poi_hollow_west_watch`; learning the capability first must not reveal the Method.
- Keep the lesson independent of the Slice-6 Swordsmanship plateau/lesson chain; the stealth alternative must not secretly require completing the sword route.
- Do not have the lesson grant sentry Journal Knowledge, Method discovery, sentry Mastery, Swordsmanship competence, or a new Method progression track.
- Do not infer that quiet footwork automatically creates bypass Methods for other obstacles. Each contextual Method still requires its own authored discovery.
- Use the existing Serah/Bellhollow fiction and existing content/event primitives rather than creating a new trainer, guild or formal movement Skill system.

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

Serah now has two narratively coherent but mechanically separate teaching roles inside her already-established expertise:

- the Slice-6 **measure and recovery** lesson corrects Swordsmanship and raises future Swordsmanship learning potential;
- the Slice-7 **quiet footwork** lesson teaches the discrete persistent movement capability represented internally by `skill_shadowstep_known`.

They must remain separate interactions. Completing, plateauing or improving Swordsmanship must not automatically grant quiet footwork, and learning quiet footwork must not grant Swordsmanship competence or ceiling progress.

Most importantly, Serah still teaches **no sentry-specific knowledge**. She does not mention the western watch, the patrol rhythm, the split oak, the dawn gap, or **Slip past him**. Her contribution is general movement instruction. The protagonist must separately observe `poi_hollow_west_watch` and synthesize that route knowledge with the capability.

This keeps the selected Method orthogonal to the sword route even though the same believable local instructor can teach more than one kind of footwork. It also preserves the current Slice-6 contract: the existing measure/recovery lesson itself still grants no Method and no movement capability.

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

The existing western-watch discovery dialogue and Journal entry are already strong enough to carry the sentry-specific half of the Slice-7 fiction. No new Method, NPC, guild, school, Journal category or large dialogue sequence is required.

The narrow Story-facing changes permitted/required are:

1. stop exposing **Slip past him** and its locked hint before the western-watch discovery makes the idea conceivable;
2. after discovery, reuse the current **Slip past him** label and the existing “a way of moving you have not been taught” deficiency language where the capability is still missing;
3. ensure the exact western-watch knowledge participates in Method discovery/availability so a broader patrol topic obtained elsewhere cannot accidentally reveal the sentry-specific solution;
4. add one compact, separate Serah **quiet footwork** lesson beat in Bellhollow that teaches only the persistent movement capability;
5. keep that lesson independent of the Slice-6 Swordsmanship lesson and free of west-sentry/patrol information.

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

Current PR #4 now contains both `20-gameplay.md` and `30-ux.md`. Their Method-state and information-boundary contracts align with Story. This pass supplies Gameplay's one missing fiction decision: the legitimate production source of the movement capability is Serah Rook's separate quiet-footwork lesson in Bellhollow.

Agent 00 should reconcile the integrated contract against these Story requirements:

| Question | Story requirement |
| --- | --- |
| What makes the Method known? | Exact west-watch observation/Knowledge, not authored Method existence. |
| Can it be known while unusable? | Yes; that is the preferred proof for this slice. |
| What may the locked state say? | A timed bypass is known; execution capability is missing. Do not reveal the undiscovered source/name of that capability. |
| What happens if capability is learned first? | Method remains hidden until the sentry-specific observation is learned. |
| What happens if observation is learned first? | Method may be shown locked with the existing deficiency copy. |
| What teaches the movement capability? | A separate Serah Rook quiet-footwork lesson at the Bellhollow watch drill. |
| Is the capability tied to Swordsmanship? | No. It must not require or be bundled into the Slice-6 Swordsmanship lesson. |
| What makes the Method available? | Exact observation plus legitimately learned quiet footwork. |
| Does Serah reveal the sentry Method? | No. Serah teaches movement only; the western-watch observation reveals the contextual solution. |
| Does availability imply mastery? | No. Mastery remains separate existing truth. |
| Does full familiarity reveal other Methods? | No. |
| Does it need a new Journal entry? | No. |
| Does it need a global Method system in fiction? | No. |

If Gameplay treats “discovered” as arbitrary state unrelated to protagonist Knowledge, if quiet footwork itself reveals the sentry Method, or if UX displays a hidden alternative before the observation, that is a Story conflict and must come back to Agent 00 rather than being silently accepted.


## Remaining dependencies for Agent 00

### 1. Slice-6 final acceptance

PR #5 remains open at exact HEAD `5549f1186b9ea801fd10862c692608d417c1749f`. Its exact-head Forgejo Actions run succeeded, but no independent Forgejo PR review/acceptance is recorded yet.

Before final Slice-7 implementation readiness, refresh the independently accepted Slice-6 result and verify:

- Serah's existing measure/recovery lesson still grants no Method or quiet-footwork capability;
- Swordsmanship source/lesson knowledge does not leak **Slip past him**;
- no Slice-6 content redefines the western-watch observation or the movement-capability flag;
- persistence semantics remain ordinary retained Knowledge/capability versus loop-local physical state.

### 2. Movement capability source — resolved by this Story pass

The missing production fiction is now settled: **Serah Rook's separate quiet-footwork lesson at the Bellhollow watch drill** is the source of `skill_shadowstep_known`.

Agent 20 must reconcile the lesson's final time/access tuning with the existing Slice-7 balance contract. Agent 40 must implement only the approved source later; it must not invent a different acquisition path during implementation.

### 3. Discovery and usability representation

Gameplay has proposed the generic `discoveredIf` separation in `20-gameplay.md`, and UX is aligned with it. The Story requirement remains:

**unknown → conceived but unusable → available**

The exact western-watch Knowledge controls conception; quiet footwork controls execution capability. No duplicate fictional Method ledger is required.


## Story readiness verdict

The Story/Knowledge contract for the selected sentry Method is settled, and the missing capability-source dependency is now resolved.

The protagonist learns **quiet footwork** from Serah Rook in a separate Bellhollow watch-drill lesson and learns the west sentry's exploitable route independently through `poi_hollow_west_watch`. Neither discovery grants the other. Only their combination makes **Slip past him** usable.

No new NPC, guild, curriculum, formal movement Skill, Method codex or large character arc is required. No Story blocker remains for Agent 20 to update Gameplay readiness. Slice-6 independent acceptance and Agent-00 integration remain project-level gates, not unresolved Story fiction.

STORY READY
