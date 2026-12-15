# Act 1 playtest pacing

The opening screen offers **Standard** and **Short clock (experimental)** before choosing a character. This setting is part of the save, not a preference that can change mid-run. Older saves without a preset remain Standard. Export before wiping a save, or use another browser profile or origin for an independent fresh run.

| Preset | Terminal coupling | Uncorrected catastrophe | After successful intervention |
| --- | ---: | ---: | ---: |
| Standard | 36h | 48h | 120h |
| Short clock | 5h | 12h | 120h |

The table uses elapsed time. The civil clock starts at noon when the
amulet binds. The timed opening takes place before that origin. On Short Clock, the rescue cutoff falls at 17:00 on Day 1
and the catastrophe falls at 00:00 on Day 2. A rescue must **finish** before coupling; a tie loses. Selecting a preset does not reveal the story's deadlines in the HUD. The clock remains idle when no task is active. Missing the rescue does not end the run or seal the tower: visit the chamber to observe the failure, investigate, and carry the evidence into the next loop. Physical access and resources still reset.

### Forecasts earned in play

- **World ending:** dying to an ending gives its exact countdown on later loops. Each catastrophe profile is learned separately. Changing the ritual suppresses the old forecast; it does not reveal the later ending.
- **Rescue:** seeing the aftermath gives a rough window (4–6 hours on Short Clock). It does not expose the exact boundary or tell a player elsewhere that Kestrel or Wren just died. Read the living-anchor evidence and map the ritual layout, then calibrate the phase regulator to earn an exact countdown.
- **Optional camp supplies:** generic scouting and rumors do not expose the clock. Observe the supply watch from Forest Path to learn the recurring :10–:30 gap. The raid has to start in the gap and finish before the next watch; arriving too late does not block entry, investigation, or rescue. The same window is shown in Journal, Routes, and at the action. Tune the window after an unbriefed playtest.
- **Journal and task controls:** Sema’s request grows with the inkcap discovery; the Routes link opens a preview rather than starting travel. In-button progress belongs to the action and approach actually running, not a selected alternative or the permanent survey meter. A general action queue and pausing on important discoveries remain follow-up work.

The canonical authoring tools continue to validate Standard's baseline. The alternative values and their approximation text are defined in `src/content/playtestPacing.ts` and resolved by the same boundary, save-repair, and knowledge-projection code. Keep the uncorrected profile and its remembered window aligned if testing a new value.
