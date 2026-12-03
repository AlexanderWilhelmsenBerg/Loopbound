# Act 1 playtest pacing

The opening screen offers **Standard** and **Short clock (experimental)** before choosing a character. This setting is part of the save, not a preference that can change mid-run. Older saves without a preset remain Standard. Export before wiping a save, or use another browser profile or origin for an independent fresh run.

| Preset | Terminal coupling | Uncorrected catastrophe | After successful intervention |
| --- | ---: | ---: | ---: |
| Standard | 36h | 48h | 120h |
| Short clock | 5h | 12h | 120h |

All times are measured from the start of the loop. A rescue must **finish** before coupling; a tie loses. Selecting a preset does not reveal the story's deadlines in the HUD. The clock remains idle when no task is active. Missing the rescue does not end the run or seal the tower: visit the chamber to observe the failure, investigate, and carry the evidence into the next loop. Physical access and resources still reset.

The canonical authoring tools continue to validate Standard's baseline. The alternative values and their approximation text are defined in `src/content/playtestPacing.ts` and resolved by the same boundary, save-repair, and knowledge-projection code. Keep the uncorrected profile and its remembered window aligned if testing a new value.
