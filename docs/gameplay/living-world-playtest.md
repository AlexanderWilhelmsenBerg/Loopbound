# Living World: player-led Act I pass

**Scope:** First-chase presentation, the Hollow-to-camp learning handoff, useful death feedback. Implementation: Agent 40, cross-lane content/UI; awaiting independent game acceptance. This is not a new NPC scheduling system, a rebalance, or a replacement for the existing Act I plan.

## What the player should feel

- The chase is happening in the woods, not inside the route editor. Each forward step has a real route cost; the creek still breaks the trail until the player reads it.
- Toren points at a real place. Instruction helps you know where to start, but it does not award the Tracking competence that has to be earned there.
- Camp reconnaissance changes what the player can see before taking a risk. Patrol timing is not the same thing as a safe route, and surviving entry still requires the existing preparation.
- A death recap gives you a next idea before it gives you a ledger. Prior discovery, practice, settlement, time, and resource rules still apply.

## Player log: baseline

- Loop 1: Kestrel's orchard advice paid off at Creek Ford. The chase repeatedly asked me to switch screens and select a single forward destination.
- Loops 2–3: Remembering the sword felt tangible. My first quick retry still failed; a drill before the third fight helped me survive with 1.8 health.
- Loop 3: Scouted from Forest Path, read about dawn, then traveled into the guarded approach and died. The recap taught me about the second watcher, but the map had made the trip look routine.
- Loop 4: Toren taught me to read spoor. Back on Forest Path, “Needs more Tracking practice” told me what I lacked, not where to build it. The Bracken Blind felt promising, but it did not itself resolve the camp gate.

## Acceptance

1. The World continuation uses the existing travel engine, displays the same time as Routes, never reveals locked destinations, and does not advance the clock while reading.
2. Phone-width players can read and activate the chase control. Keyboard users can still leave a death recap and can optionally inspect the breakdown.
3. A lesson already completed in a prior build exposes the same lead without reopening the lesson or granting competence. Camp warnings appear only from learned evidence and do not present a prepared arrival as guarded.
4. Re-play from the existing Loop 4 save with ordinary controls. Log where the next intended decision is clear and where it is not; distinguish observations from follow-up proposals.

## Player log: branch replay

- I imported the same save at Forest Path, Loop 4, Day 1 at 15:44. Toren’s remembered clue gave me a reason to return to the Hollow. I already had 49% surveyed; the next sweep revealed the Deer Trail. The landmark looked locked even though “Read the game-trail signs” worked. The second pass now distinguishes finding the trail from following it and names the practice action.
- I read the signs until Tracking reached 5.39, traced all four parts of the covered approach, then practiced Serah’s quiet footwork until Sneaking reached 5.19. The complete route had still shown a disabled “1s” action; it now reads as knowledge retained across loops.
- With the updated build loaded, I returned to Forest Path. The Bracken Blind read like a place I had been before: the protagonist remembered where to watch the track. This is narrated recognition, not a stealth perk or a route bypass.
- I reached the Bandit Camp on Day 2 at 02:08 without an ambush, physically crossed the watch gap, and searched the command tent. The delivery order made Aldous Vane and the tower feel like a real next destination. I used normal UI controls and earned the progression; browser waits were accelerated, so this does not measure real-time pacing.
- I followed the route back via Forest Path and reached Tower Approach on Day 2 at 03:12, still alive. I stopped at the field library; this was not a full Act I clear.
- Inside the camp at 02:22 I could choose an action named “Raid the supply tent at dawn.” The shipped action is tied to learned patrol knowledge, not a world-clock window. The second pass removes the false dawn promise without changing the raid’s rules.

## What to test next

- Is the first trip to the Deer Trail still too much surveying for a new player? This replay started near the threshold. Test from zero before proposing a different milestone or cost curve.
- If we want genuine NPC or patrol schedules, prototype one narrow, observable behavior first. A player should be able to observe a repeatable rhythm, make a different choice because of it, and see the same physical rules on the next loop. Do not add a time window merely to match old prose.
- After the command-tent reveal, Routes names the tower but first says “No direct route from Bandit Camp.” Check whether a player can infer the intermediate region without visiting nodes at random. Keep branch choices real; show a usable step when the route has been learned.

## Player log: Tower Approach and Bellhollow

- Resumed the same Loop 4, Day 2 at 03:12. The tower has a strong arrival line: the landscape itself reads like someone else's textbook. I surveyed three times and found the supply track at 30%. It gave me a place in the world to picture instead of an abstract progress bar.
- The ward annotations named Glyphs but didn't point me toward a teacher, and the field library looked like an action with its controls missing. I used Schools to infer Bellhollow and asked about the cabinet. This pass brings that lead to the tower itself, without exposing undiscovered spells or moving the gate.
- Old Sema's commission felt earned as fiction: the cabinet key is in exchange for actual ink and tool materials, and he corrects you about which part is the payment. The conversation displayed his raw speaker ID. The pass registers him as a named character and also resolves the name in already saved transcripts.
- The camp-to-tower leg had already cost a map hunt in the previous pass. The map now previews an already known passable chain and focuses the next leg's detail. It does not move the player, grant knowledge, or skip the existing travel check. A route preview is not a safety guarantee.
- Following the deer trail and learning Mycology gave me distinct activities with useful outcomes. The weakest stretch was repeatedly inspecting fungi before “Compare the whole specimens” became possible. I liked looking at cap, gills, and stem, but one line of feedback based on what I noticed would teach more than another nearly identical button press. That's a future playtest question, not a competence rebalance in this PR.
- I gathered the identified inkcap, practised hunting and learned field dressing from Toren. The boar hunt from cover still cost roughly 40 health, so the preparation mattered. Choosing the slower dressing method mattered more than rushing: it returned the intact pair. I delivered both specimens and opened the cabinet at Day 2, 16:00. Sema's distinction between teaching me to read and the books teaching the forms was a strong payoff.
- The rescue failed as I was preparing for the hunt; I saw the failure state before I understood its ritual terminology, and the run continued. I would keep that costly choice. For a first failure away from the tower, test a short character-facing beat before the technical status wording, so the player feels what was lost and understands what carrying on can still accomplish. That is a narrative follow-up only; this PR does not move the boundary.
- I completed the Glyphs primer and saved at Bellhollow, Loop 4, Day 2 at 17:00. It remained distinct from practical Aptitude. After reloading the updated build, the saved dialogue displayed Old Sema by name.

## Loop-first quest pass

The seven-primer cabinet described earlier is the old playtest result. This
branch now has a first implementation of the Mycology-to-Glyphs route, and a
design for the remaining schools in [Loop-first quest design](loop-first-quests.md).

- Maren remembers a landmark, not an answer. A dark-ring bite can end the loop;
  the resulting memory makes it possible to test the pale-rib lookalike next
  time. A separate edible find becomes a small, repeatable source of food.
- Sema asks for a fresh inkcap only. The cabinet contains one Glyphs scroll;
  take its lesson to the Hollow shrine. The other schools' existing gates and
  rescue-critical formulas remain available from the reading table and their
  established sources, not the cabinet reveal.
- Tracking now leaves a precise memory of where the trail diverges. Charging
  the boar can teach why the approach failed. Bring intact tusks to Toren for
  provisions rather than replaying that hunt for magic access.
