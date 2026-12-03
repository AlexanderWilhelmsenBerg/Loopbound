# Act 2: project time, provisions, and seasonal work

**Status: specification for a later update. Nothing in this document changes
Act 1, current save behavior, or an existing catastrophe deadline.**

Related: [Act 2 story brief](../story/acts/act-02-the-schools-and-the-prison.md),
[Expansion plan](../../plan.md), and [Survival](survival.md).

## Design goal

Act 1 asks what the player can learn and do over hours. Act 2 gives them
reasons to commit weeks: staying at a school, commissioning a workshop,
or bringing a crop to harvest. The player should experience that greater
scale without waiting through every in-world hour. A place still feels
like a place: getting to a school, winning admission, securing workspace
or seed, and handling a problem in person remain normal playable actions.

The new time scale makes a project playable in real time; it never grants
more world time. A longer project must fit the timeline the player has
causally earned. The existing corrected 120-hour timeline is five in-game
days and **cannot fit a fourteen-day course**. A future act needs an
explicit story-approved longer timeline or a course divided into
meaningful pieces across loops. Do not stretch the current catastrophe,
move the reset anchor or grant credentials without the work just to make
a demo fit. The exact Act 2 limits remain open.

## Two scales, one world clock

| Activity | Player experience | Calendar effect |
| --- | --- | --- |
| Talk, travel a normal leg, prepare food, inspect a field | Normal action and current pace | Elapsed time passes as today |
| Enrol in a school block, work on a commission, or commit to tending a crop | Explicit **long project**; show both durations before committing | All authored days pass on the same world clock |
| Pause a project to get food or drink, handle a decision, or switch to another action | Progress stays where it stopped | No time passes while idle; the chosen ordinary action spends its actual time |

Use **14 in-game days in about 4 real minutes** as the first school
prototype, not a global multiplier. It represents 5,040 in-world seconds
per real second for that example, or about 17 real seconds per in-game day.
Other projects can choose a different real-time presentation. Changing the
presentation rate does not change training earned, growing time, prices, or
what fits before a physical deadline.

Show the active project in place: **Term study · 5 of 14 days** with a
compact real-time estimate and separate **Pause** control. Keep that view
legible on a phone and under large text. On interruption, say what happened
and what the player can do. Label estimated calendar finish only with the
precision the character has earned for any relevant external deadline.

## Decisions worth a pause

- The opening summary states the location, commitments, and expected
  provisions. Plan for ordinary meals, water and sleep in meaningful
  supply blocks. At 17 seconds a day, asking the player to click breakfast
  and a drink on every day is not gameplay.
- The player can pause voluntarily, leave the project site where allowed,
  get food or water through ordinary actions and return. Pausing freezes
  project work, not the rest of the world while another chosen activity
  runs. A plant may age while the player does something else; a term
  does not study itself in their absence.
- Interrupt at a real choice: supplies won't cover the next stage; the
  instructor offers an alternative line of study; the school closes for
  a known ceremony; the field needs attention; the workshop lacks a beam.
  Never consume unrelated quest stock silently. Provide a clear named
  cost or a reservation, not an unannounced deduction.
- Scope for first build: one school block, one resupply or academic
  checkpoint, one safe return path. No absent-time acceleration of these
  experimental projects initially. Test workshop and crop milestones
  against that same model before publishing multiple projects.

## Persistence and resolution

Use the existing boundary resolver. A large simulation step must stop at
the **earliest** consequential event: a physical time boundary, upkeep or
supply decision, meaningful narrative checkpoint, or completion. Settle
each in order. A completion exactly at the catastrophe loses. Keep the
ordinary clock, active-task and no-idle-time rules; never change time scale
for the entire application or simulate unbounded ticks to catch up.

- **This loop / same save:** retain completed stages, paid inputs, current
  local work and pause state on reload. Allow resume only when physical
  location, materials and admission are still valid. Saving or pausing at
  a stage boundary cannot spend supplies, advance growth or grant rewards
  twice.
- **Next loop:** building progress, crops, stock, money, boarding and NPC
  arrangements reset unless later story explicitly establishes an exception.
  Retain actual skills, a studied technique, memorized plans, where seed
  comes from, and what persuaded a sponsor. Replaying known preparation is
  cheaper because the protagonist knows what works, not because the
  workshop or diploma teleported through the reset.
- **Schools:** stages award knowledge of what was actually studied; only
  a finished assessed project can grant its own completion. Admission is
  still a social and geographical expedition, not a menu shortcut.
- **Construction:** secure a place and materials, then commit real days
  to milestones such as foundation, framing and fitting. Local people can
  be doing this work too. No instant production from buying a blueprint.
- **Crops:** sow only in suitable ground, let time and conditions actually
  pass, tend at meaningful windows and harvest only when ready. Know-how,
  seasonal observations and field locations may persist; seeds and yield
  do not. Wild plant gathering from Act 1 remains useful and distinct
  from cultivation.

## Future acceptance

1. A qualified student starts a fourteen-day project, sees the calendar
   and real-time estimate, and completes it in roughly four active real
   minutes without mandatory chores every day.
2. Pause mid-project, gather provisions with ordinary action time, reload,
   and resume. Exactly the earned project work and paid supplies persist.
3. With known insufficient provisions, the same block stops once at its
   meaningful resupply decision. Ingredients reserved for a separate
   commission are not drunk or eaten by project upkeep.
4. Given competing work, a restricted library window or a reset boundary,
   the project steps each earlier event once. A deadline tie never grants
   a completion, mastery, crop yield or study checkpoint it did not earn.
5. At a reset, the player remembers actual education and plans but does not
   keep a partially built workshop or a growing crop. Act 1 actions and
   both current clock presets remain unchanged.
