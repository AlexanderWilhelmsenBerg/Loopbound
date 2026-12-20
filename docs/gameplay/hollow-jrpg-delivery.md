# The Hollow · Implementation and playtest plan

**Proposal 0.1 · No runtime changes**

[Architecture decision](hollow-jrpg-architecture.md) · [Design brief](hollow-jrpg-design.md) · [Skill and encounter rules](hollow-jrpg-skills.md)

## Starting point

The [main baseline](https://github.com/AlexanderWilhelmsenBerg/Loopbound/tree/e6ae0411000c4963b54291f9187a4bf425b422ad) contains the incremental game. The [standalone prototype in PR #101](https://github.com/AlexanderWilhelmsenBerg/Loopbound/pull/101) was inspected at [619060b](https://github.com/AlexanderWilhelmsenBerg/Loopbound/tree/619060be32b17110d65bb2770b5827051b7e5ee8/src/jrpg). Paths below refer to that revision. Reconcile the implementation branch before coding. This design can be reviewed independently of that PR.

| Verified at that revision | Proposed change |
| --- | --- |
| [Journey rules](https://github.com/AlexanderWilhelmsenBerg/Loopbound/blob/619060be32b17110d65bb2770b5827051b7e5ee8/src/jrpg/game.ts) compute Tracking by adding two discovery flags. Observing the bridge or attuning immediately enables a bypass. | Keep the facts. Add separate XP earned through use and training. Derive competence and command availability from the same rules everywhere. |
| The 60-minute chapter already has three walkable fields, cut-ins, a duel, two bypasses, an ending and rewind. | Reuse those situations to test meaningful decisions before adding more territory. |
| [The Android build and field pipeline](https://github.com/AlexanderWilhelmsenBerg/Loopbound/blob/619060be32b17110d65bb2770b5827051b7e5ee8/docs/gameplay/hollow-jrpg.md) have local saves, touch controls, a journal, layered scenery, character animation and lighting. | Keep the working build as a reference. Review character legibility and feedback in context. Avoid another whole-map art pass while the rules are changing. |

### Route budget

Measured with the prototype’s [movement test method](https://github.com/AlexanderWilhelmsenBerg/Loopbound/blob/619060be32b17110d65bb2770b5827051b7e5ee8/tests/hollow-jrpg.test.ts). Start as Kestrel, route to each named interaction centre, walk in steps of at most eight units and resolve each action. Use Strike, Guard, Strike, Guard for the duel. Times are **in-game minutes**, rounded to two decimals. They measure a reproducible path through collision geometry. Human exploration and approaches from the edge of interaction range will differ.

| First journey | Measured now | Proposed, same path | Reason for difference |
| --- | ---: | ---: | --- |
| Pack → west → duel | 17.51 | 17.51 | Fighting requires no prior training. |
| Pack → west → bridge → sneak | 15.53 | 17.53 | Add 2 minutes to match steps to creaks. |
| Pack → spring → wall → altar → south → west → cast | 34.64 | 40.64 | Add two 1-minute studies, 2 minutes following stems and 2 lighting a wick. |
| Same detour, taking the chest before leaving and observing the bridge before a duel | 44.10 | 48.10 | Add the 4 minutes of Tracking uses. No spell or footwork practice. |

Guarding for eight turns also wins at full HP in 21.51 minutes on the direct route. Under the proposed curve it would earn 8 Swordsmanship XP, twice the gain of the four-turn sequence. Compare this safe tactic with choosing a drill.

The first two proposed routes land within seconds of one another. **Test whether risk and curiosity actually change the choice.** Learning and using Evocation still leaves nearly 20 minutes. No evidence here justifies a shorter clock or a forced death.

On a learned route after rewind, west → sentry → bypass measured 11.78 minutes. With the proposed benefits, a skilled sneak from the bridge would take about 8.83 minutes (6.83 to the bridge plus 2). A skilled cast at the gate would take about 11.28. The bridge may become the universal late shortcut. Test that before giving it consequences elsewhere in Act I.

## Build order and stop conditions

Begin with the [engine and rendering trial](hollow-jrpg-architecture.md#how-to-accept-or-reject-the-choice). Use the existing game as the behavioural reference. The measured timings and narrative gates remain useful in either engine.

| Stage | Deliverable and responsible roles | Exit gate |
| --- | --- | --- |
| 0a · Agree on the game | Planner with Story, Gameplay and Design. Walk the two Tracking routes on paper, agree the reveal order, and capture the reference build at the pack, spring, wall and sentry. | Everyone can explain what a clue, a skill rank and a remembered passage do. Record disputed values as playtest questions. |
| 0b · Test the architecture | Coder, cross-lane, and Design. Use one placeholder room, headless rules, a save round trip and an Android build. | Choose the runtime after testing collision, camera scale, touch, suspend and frame pacing. No full conversion or asset production yet. |
| 1 · Prove Tracking | Gameplay defines the small data table. Coder, cross-lane, implements only Tracking end to end, including the drill, field uses, wall, save upgrade, journal, cues and tests. Keep the other three skills outside this first implementation. | Both clue orders, optional training, a death and an old save all work. A player recognises the gap from the field. Stop here for a phone playtest. |
| 2 · Prove transfer | Gameplay and Coder apply the same resolver to the duel, bridge and altar. Add command previews, rank effects and encounter results. Story checks what each character can know. | Every route works from a fresh save without drills. A failed duel teaches Swordsmanship. Returning players can exploit the learned options. |
| 3 · Approve the look | Designer and Coder, Lane B, compare the reference shots, tune the weakest crop, then check all fields, title and cut-ins. | Pass the [art sample](hollow-jrpg-design.md#art-direction-for-a-32-bit-pixel-jrpg), touch checks and reduced-motion review. Keep existing assets that pass. |
| 4 · Validate the chapter | Independent Agent 50 review, repository checks and a new Android playtest from the reviewed game branch. Record results and revise the numbers. | Ship a test APK only after save, route and rendering checks. Decide whether to extend beyond the sentry using observed play. |

Defer extra regions, a full magic curriculum, campaign-wide mastery formulas and new authoring tools. Keep the incremental game independent.

## Reference implementation in the TypeScript prototype

The file paths and commands below apply to the existing prototype if development continues there. In a Godot project use the [new boundaries](hollow-jrpg-architecture.md#one-owner-of-game-state). Port the behaviours and test cases. The React components and Capacitor storage calls remain specific to the prototype.

1. **Data.** Keep stable skill IDs `tracking`, `swordsmanship`, `sneaking` and `evocation`. Define thresholds, benefits, awards, costs and repeat limits once in standalone balance data beside `src/jrpg/content.ts`. Give each use its own ID. Keep prose and site associations in content. Validate unique IDs, positive durations, valid skills, reachable prerequisites and defined feedback.
2. **Simulation.** Extend `Journey` and the pure transitions in `game.ts`, extracting a small skill module as needed. One query returns hidden, blocked with a reason, or available with a cost, effect and actual gain. The transition rechecks against live state. Both the preview and resolution use the same query. The field, menu, journal and touch handlers must never calculate different gates.
3. **Commit once.** Identify an offer by journey, loop, action and state revision. Consume it once, even on two simultaneous taps. Persist XP, elapsed time, effects, exercise usage and outcome together through the existing save adapter. Serialize writes so an older delayed movement save cannot overwrite a completed action. Pause repeat input while saving. On failure keep a retryable result and a visible warning. Retrying writes the same snapshot. Never replay the command to retry storage.
4. **Presentation.** `Field.tsx`, `FieldJournal.tsx`, `journalEntries.ts`, `main.tsx` and `Scene.tsx` consume those results. Use the passage rule for trail hints as well as entry. Keep the wall solid outside its interaction. No walking, tapping or pathfinding through the collision mask. Display time in minutes and seconds when precision matters. Compare the actual remaining duration before allowing an action to finish.
5. **Feedback.** Record the last completed use per skill and the current loop’s actual gains for the recap. Preserve the twelve-record history bound. Use the same result for animation, sound, journal and summary. A skipped animation, cold restart or muted device yields the same gameplay state.

### Save upgrade

For an in-place update of the prototype, use a new versioned standalone slot `loopbound.hollow.jrpg.v2`. Store bounded integer XP per skill and derive rank. Store per-loop field exercise IDs, gains and any combat state separately from permanent memory. Rewind clears exercise use and restores supplies, HP, gear, enemies, position and time to their initial values. Keep XP, discoveries, dates, hero, learned methods, last practice and loop records.

- Prefer a validated v2. If absent, validate the original `loopbound.hollow.jrpg.v1` using the **old** checks, upgrade in memory, then write and read back v2. Retain the original during migration. A failed write cannot destroy the only good copy. A damaged v2 requires explicit recovery before reverting to an older journey.
- Preserve the original hero, loop, elapsed time, physical state, safe location, valid mid-battle turn, ending and journal. Preserve unknown dates as unknown. Never infer previous kills, drills or precise XP from playtime.
- For a v1 import only, give **4 Tracking XP for one clue, 12 for both**, zero for neither. Start Swordsmanship at zero. Never derive Tracking XP from v2 flags. These compatibility floors preserve earned routes. An upgrade produces no gain animation, new journal fact or retroactive history.
- Mark the v2 rules revision. Stage 1 still grants both bypasses by knowledge alone. When upgrading either v1 or stage 1 to stage 2, give a minimum of 4 Sneaking XP for the old bridge method and 4 Evocation XP for the old flame. Save the new revision with this one-time conversion. A known method with rank 0 is a valid stage 2 save. A player who has observed but never practised stays at zero after reload.
- Validate rank prerequisites for remembered passage, zone, battle, and learned flame against the correct save version. Reject invalid values and impossible combinations. Support missing optional recap fields on older saves.
- For a confirmed New Journey, retain a verified backup of any current v2 before overwriting it. Write the replacement v2 with a pending retirement flag, then read it back. On a failed write or read-back, keep the old journey available for recovery. Only after verification, persist a retirement marker for v1, remove the legacy slot and backup, then clear the flag. On startup, finish any verified pending retirement before resuming. Once retired, an absent v2 offers a new journey and a damaged v2 offers recovery. Neither silently imports v1.

## Acceptance evidence

| Check | Required result |
| --- | --- |
| Rules and content | Exercise XP boundaries 0, 3, 4, 11 and 12. A +4 award at 11 displays +1. No XP spills to another skill. Check all gates with missing knowledge, missing skill and both present. |
| Time and combat | Complete just before dusk and interrupt exactly at dusk. Test loss on the second strike, a finishing hit, heavy counter, full-HP drink, gear, rank on a lethal turn, bridge bypass and 30-second cast. |
| Persistence | Test untouched v1, one clue, both clues before crossing, ruins, both bypasses, mid-duel, ended loop, corrupt data and repeated imports. Interrupt New Journey before and after v2 verification. Fail read-back after a successful write. Check absent and damaged v2 after retirement. Reload during a cut-in and after rewind. Simulate a failed write and double-tap. |
| Field and interface | Walk, tap and use the stick at each blocked edge. Exercise both heroes, every facing, full flasks, journal focus, font fit, still scenery and a route without audio. No unknown title, command, map marker or destination leaks. |
| TypeScript regression | Extend `tests/hollow-jrpg.test.ts`, `jrpg/tests/journey.pw.mjs` and `jrpg/tests/layers.pw.mjs`. Run the [core CI checks](../../CI_CHECKS.md), `npm run jrpg:test` and `npm run jrpg:build`. Build with `npm run jrpg:apk` and test on Android, including suspend and resume. Verify the default web and BookWave entries and saves are untouched. |

For the Godot trial, use headless rules and physics tests, separate project export checks and the [phone acceptance steps](hollow-jrpg-architecture.md#how-to-accept-or-reject-the-choice). The web checks alone cannot verify a native Android build.

### First phone playtest

Give five new players the same opening and no instructions about the thorn wall. Record the route, elapsed game time, practice choices, first misunderstanding, what they expect to keep and the next thing they try after rewind. Invite a second attempt after a success as well as a defeat.

- Can at least four explain the difference between a clue and a skill after the first rewind?
- Can at least four explain why the wall did or did not open once they have examined it with both clues? Record who never finds it separately.
- Does someone reach the passage through field practice alone, and can someone intentionally train for it? Check both paths in a directed follow-up if needed.
- Do players plan a different next step after a loss? If a player repeats a failed action without understanding why, examine the feedback before changing the numbers.
- Do repeated drills, repeated Guard or the bridge shortcut crowd out the other choices? Ask why before tuning. Treat the five sessions as design feedback, without claiming statistical confidence.

**Stop if the player cannot explain what changed.** Fix the clue, response, route or cost that caused the confusion. Repeat the same test before commissioning more maps or extending these numbers to the whole game.
