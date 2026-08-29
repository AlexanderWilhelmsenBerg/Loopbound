import { game, useGameRev } from "../gameInstance";
import { allConditionsMet } from "../../engine/conditions";

/** Story/dialogue overlay (spec §11.2.5). Blocking modal; whether the sim
 *  pauses underneath is per-dialogue content (`pausesSim`). */
export function DialogueOverlay() {
  useGameRev();
  const g = game();
  const ad = g.activeDialogue;
  if (!ad) return null;

  const line = ad.def.lines[ad.lineIndex];
  if (!line) {
    // Rendering null here left an invisible modal open: activeDialogue stayed
    // set, so a pausesSim dialogue froze the simulation with no button to
    // dismiss it. Close it out instead.
    queueMicrotask(() => g.advanceDialogue());
    return null;
  }
  const speaker = g.speakerName(line.speaker);
  const visibleChoices = (line.choices ?? []).filter((c) => allConditionsMet(g.state, c.conditions));

  return (
    <div className="overlay">
      <div className="dialogue-box">
        {speaker && <div className="speaker">{speaker}</div>}
        <div className="line">{g.dialogueLineText()}</div>
        {visibleChoices.length > 0 ? (
          <div className="choices">
            {visibleChoices.map((c, i) => (
              <button key={i} className="primary" onClick={() => g.advanceDialogue(i)}>
                {g.template(c.text)}
              </button>
            ))}
          </div>
        ) : (
          <button className="primary" onClick={() => g.advanceDialogue()}>
            {ad.lineIndex + 1 < ad.def.lines.length ? "Continue" : "Close"}
          </button>
        )}
      </div>
    </div>
  );
}
