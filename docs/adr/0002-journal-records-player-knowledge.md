# 0002 · The Journal records what the protagonist knows

**Status** · Quests, Skills, Notes, People and Loops are implemented in the Act I draft.

## Context

A player returning after several loops needs to know where to go, what to
bring and why the last attempt mattered. The game also tracks facts the
protagonist has yet to witness, including events out of sight.

## Decision

- **Quests** show the next legitimate step and distinguish a lead, a
  current-loop result and a remembered accomplishment. Use the same
  conditions as the underlying content. Offer a route preview through
  known places and a link to a visible action when the player is there.
  Keep navigation and reading free of world time or grants. Expand quests
  inline with the next task, current supplies and known sources above the
  quest story. Show alternatives separately when methods use different
  materials. Derive current task costs from the underlying method. Reveal
  directions or story notes only after the relevant discovery. Give each
  open objective a short hint grounded in that stage of the quest.
- **Skills** records how to learn, practise and find a teacher once a real
  attempt has led to recognition. A rumour, a cancelled first drill or a
  single fatal working cannot establish that recognition. Use a landmark
  and role until the teacher is known. Offer a link to a local exercise
  only when it is available. Reading the entry never grants practice.
- **Notes** preserve learned clues, places, evidence and lore. Preserve the
  difference between a theory, an observation and a contradiction. Project
  deadlines with the precision the protagonist earned.
- **Loops** keep new observations and lore alongside noteworthy witnessed
  outcomes from each run. A historical rescue or repair is a record of
  that loop. Current availability comes from the present world. Preserve
  older summaries with the detail those saves actually recorded.
- **People** starts from observed conversations and uses retained notes to
  include people the protagonist has heard about. Reveal an
  identity, relationship, routine or later location only when the
  protagonist learns it. Name and role should follow the introduction
  the player received. Evidence from a previous loop can be remembered;
  claims about where someone is now need a current basis.

## Implementation boundary

The current draft projects quest guidance from
[`journalQuests.ts`](../../src/content/journalQuests.ts) and builds loop
recaps from witnessed outcomes through
[`journalHistory.ts`](../../src/engine/journalHistory.ts). People remembers
the last observed speaker location and loop and attaches known notes through
[`journalPeople.ts`](../../src/content/journalPeople.ts). Older saves can show
earned notes and record the next conversation, including one open on load.
Keep gameplay
eligibility with the engine and authored actions. Keep private motives,
unrevealed identities and future arcs in author-only cast notes outside
the game's content. A cast entry alone never establishes a meeting or
authorizes a Journal reveal.

[Journal authoring](../../CONTENT_AUTHORING.md#journal-quests-and-loop-changes) ·
[Deadline knowledge](../../CONTENT_AUTHORING.md#deadline-knowledge-engine-truth-versus-player-projection)

## Later acts and acceptance

Use the same evidence boundary for aliases, changing relationships and
disputed accounts. Test a fresh save, an observed meeting, a reset and an
older save. Check that a name or secret remains absent before its reveal,
that a witnessed fact can be recalled afterwards and that an offscreen
outcome appears only once the protagonist discovers it.
