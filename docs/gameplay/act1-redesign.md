# Act-1 progression redesign

The redesign is implemented in the slices below. GitHub
`AlexanderWilhelmsenBerg/Loopbound` is authoritative; resolve current `main`, PRs
and exact-head checks during each acceptance pass. This numbering is separate
from the original expansion slices in `plan.md`.

Agent 40 owns implementation in Lane A (engine, content, persistence and tests)
and Lane B (presentation and browser coverage). Agents 10, 20 and 30 own Story,
Mechanics and UX design; Agent 50 independently reviews each implementation.
Earlier chats supplied handoffs and briefs, while some completed specialist
reports were unavailable as readable text. The contracts here record the
reconciled source and the specialists' subsequent explicit decisions.

## Delivery

| Slice | Implementation | Player outcome |
| --- | --- | --- |
| 1 | [PR #58](https://github.com/AlexanderWilhelmsenBerg/Loopbound/pull/58) | Persistent surveys and independent retained research |
| 2a | [PR #59](https://github.com/AlexanderWilhelmsenBerg/Loopbound/pull/59) | Earned Sneaking through Serah's drill |
| 2b | [PR #60](https://github.com/AlexanderWilhelmsenBerg/Loopbound/pull/60) | Tracking, Mycology, Hunting and Field Dressing |
| 3 | [PR #61](https://github.com/AlexanderWilhelmsenBerg/Loopbound/pull/61) | Prepared camp approach and physical infiltration |
| 4 | [PR #62](https://github.com/AlexanderWilhelmsenBerg/Loopbound/pull/62) | Sema's material commission and current-loop key |
| 5 | [PR #63](https://github.com/AlexanderWilhelmsenBerg/Loopbound/pull/63) | Seven independent foundations and legitimate formula sources |
| 6 | [PR #64](https://github.com/AlexanderWilhelmsenBerg/Loopbound/pull/64) | Observed ward danger, independent research and physical release |
| 7 | [Integrated acceptance](../../tests/act1-redesign-journey.test.ts) | Novice progression, faster remembered rescue and both endings |

## Protected opening and clock

Kidnapping → Hide → sword → sentry retains its accepted timing and difficulty.
Only practice and witnessed experience grant their authored progression; death
itself grants no XP, Skill, successful action or solution. The protagonist remains
an ordinary person learning to save Wren/Kestrel.

Prevention must complete strictly before 36 hours. Exact completion ties lose.
The baseline catastrophe remains at 48 hours; legitimate prevention replaces it
with the absolute 120-hour deadline. It never adds 120 hours to elapsed time or
stacks extensions. Each new loop starts at 48 hours. Ordinary Skills, Mastery,
survival supplies and ward release do not extend that clock. In-world time still
advances only during chosen actions, travel or study.

## Discovery, instruction and mundane competence

Surveys retain the ground actually walked, including interrupted attempts.
Independent work projects retain only their own effort. An unfinished survey
keeps its original same-loop duration and work allotment, including legacy
in-flight repair; cancellation cannot farm allotment. Physical death and deadline
settlement precede final completion rewards.

Serah's existing 900-second quiet-footwork lesson retains its movement capability
and grants no competence. A separate 600-second adaptive drill earns Sneaking,
with self ceiling 30, rate 5 per effective hour and snap 0.05. Its exact, broad and
legacy Mastery gains are zero. Capability-only old saves gain practice access,
without inferred Sneaking or recognition.

Raw Hollow herb banks and the game trail expose beginner Mycology and Tracking
practice without requiring the Skills they teach. Their 600-second adaptive
drills have self ceilings 15, rates 3.5 / 5 and snap 0.05. Maren's 900-second
Mycology lesson raises its ceiling to 40; Toren Vale's 900-second Tracking lesson
raises its ceiling to 50. Neither lesson grants competence or recognition.

Tracking 5 permits a separate trail investigation (100 units, 50 per 900-second
session). Completing it and retaining Tracking 5 unlocks Toren's 1,200-second
Hunting instruction, raising its ceiling to 50. Hunting self practice uses a
600-second approach-and-withdrawal drill, ceiling 15 and rate 3.5. All three drills
grant zero Mastery. Hunting 5 permits the 600-second Field Dressing lesson on
Toren's market catch. Field Dressing is retained technique Knowledge; it never
requires the player's own first carcass or creates a separate Skill.

## Camp access

Tracking 5 permits independent Forest Path patrol research (100 units, 25 per
900-second session). Prepared arrival requires that Knowledge, Tracking 5 and
Sneaking 5. Arrival itself is not successful infiltration. The separate committed
900-second infiltration uses Sneaking time performance and 0.75 fixed-challenge
practice, with exact/broad Mastery 1/0.15. Every camp search, equipment source and
book requires this loop's physical infiltration. Only the command tent proves
the captive's destination; eavesdropping does not reveal its documentary ledger.

Unprepared arrival starts a committed 600-second ambush at 36,000 Health/hour.
Full Health dies after ten lived seconds. The observed warning persists, with no
Skill, Mastery, success or loot. Old saves already inside the camp retain that
loop's legitimate access through restore reconciliation, without invented Skills.
A new arrival records its evaluation before a save can bypass its sprung trap.

Learned warnings appear in action and route presentation. Route danger projects
only an authored arrival encounter; it does not scan unrelated interior fights.
Fatal Health/completion ties share a microsecond tolerance so floating-point dust
cannot award a survived completion.

## Sema's commission and physical access

Sema's 300-second request records a practical copying-ink/ivory commission.
Mycology 5 permits inkcap identification (100 units, 50 per 900-second session).
Gathering a correctly identified specimen costs 600 seconds. Optional ingestion
of an unidentified fungus is a separate committed hazard, not an identification
prerequisite: its symptoms teach only a warning, with no Skill, XP or material
reward. Ordinary collection and touch are harmless.

The prepared boar hunt requires Hunting 5, the genuine trail investigation and a
current sword. It costs 3,600 seconds at 45 Health/hour, using 0.75 fixed-challenge
Hunting practice. A reckless 5,400-second charge risks 180 Health/hour. Only a
survived completion grants a carcass. Extraction consumes it at start: forcing
costs 900 seconds and ruins the tusks; Field Dressing and Hunting 5 permit the
1,200-second intact extraction.

The committed 600-second delivery consumes one exact inkcap and intact tusk pair
for one current-loop key, without competence. Request, identification and
technique persist. Specimens, carcasses, tusks, delivery, key and cabinet opening
reset. Quest resources have zero defaults and no Survival auto-use behavior.
Serah remains the separate movement/sword instructor.

## Magical literacy and the source ladder

The seven magical Aptitudes and their tier numbering remain intact. A 300-second
current-key opening reveals seven primer titles. Catalogue Knowledge persists;
the physical opening resets. Each foundation is independent retained work
(100 units, 25 per 900-second session), without an Aptitude prerequisite, XP or
Mastery. Comprehension does not grant a practical tier. Every cabinet reading or
formula session requires the current key and open cabinet.

Book formula Methods require their own foundation. Public Glyphs, Life and
Magitek teachers remain independent first sources. The cabinet teaches
Evocation 1, Mana Control 1 and Transmutation 1, plus tier 2. Infiltrated camp
grimoires teach tier 3 and Mana Fusion 1; Fusion retains its Evocation 1 and
Mana Control 1 prerequisites. Outer library and inner folios teach tiers 4 and 5.
Tower arrival grants observation rather than free Transmutation comprehension.

Catalogue discovery may reveal school names before practical access. Name-only
cards have neutral access copy without tiers, XP, study buttons or practical plot
descriptions. Untaught future tier names/rewards remain hidden. Practical study
still needs a first formula or lesson; a full survey never completes literacy.
Early discipline descriptions do not disclose the ritual, anchor or proof route.

## Vane's ward

A separate committed assault (600 seconds, 36,000 Health/hour) is intercepted by
the ward. It teaches the observed response before death, never a solution, Skill
or XP. Safe 600-second observation provides the same response Knowledge. The
outer library independently explains the release: Glyphs 2 permits retained
research (100 units, 25 per 1,200-second session), with no assault, death or inner
entry prerequisite. Journal copy supports either source.

The separate 900-second release opens only this loop's defense. It does not mark
the confrontation done, rescue the living anchor, prevent terminal coupling or
extend the clock. The strict 36-hour boundary interrupts release and wins exact
completion ties. Knowledge persists and physical release resets. Existing proof,
controlled-force and pleading Methods retain their rules. Legitimate old proof
saves do not acquire a new ward prerequisite. There is no second unsafe tower
gate or mandatory first-visit death.

## Existing saves and acceptance

Existing formulas, Aptitudes, practice and factual accomplishments remain valid.
Old Mastery, deaths and surveys never manufacture new competence, literacy,
quest inventory or ward solutions. Sparse/default repair and the camp restore
hook preserve the distinction between historical Knowledge and current access.

`tests/act1-redesign-journey.test.ts` drives the full production opening from
`newTestGame()` with player commands only: no assigned Skill, XP, inventory,
Knowledge or clock. It earns discovery, practice, curricula, repeated commissions,
camp investigation, foundations and practical formulas across loops. Genuine
study reaches Glyphs 2, Life 2, Mana Control 2, Transmutation 3 and Mana Fusion 2;
actual controlled Overchannel supplies proof mana. The player researches the ward,
releases it, gathers every proof source and completes a first rescue before 36h.

After reset, ordinary carried supplies and ongoing activity reach the real 48h
uncorrected ending. That earned save is exported/imported and reused for a direct
rescue within a conservative 4,815-second base-route bound, faster than the first
research/rescue loop. No new key, camp infiltration or ward release is inferred.
The corrected world then passes the old ending and reaches its actual 120h
deadline, satisfying the original Act-1 completion conditions. Repeated drills
in this check exercise elapsed-time boundaries; they add no new progression gate.

The per-slice `tests/act1-*.test.ts` suites cover cancellation, save/reset/offline
behavior, old saves, physical settlement and source locks. The original
`tests/slice11-acceptance.test.ts` retains the strict clock/evidence contract.
`tests/e2e/act1-sneaking.spec.mjs` covers the new Learning, camp, commission,
literacy and ward presentation, including 400px and text-scaling cases.

Use `CI_CHECKS.md` for the complete validation contract. Substantial changes need
independent Agent-50 acceptance and all four exact-head GitHub checks. Merging
and manual CI dispatch still require explicit user authorization.
