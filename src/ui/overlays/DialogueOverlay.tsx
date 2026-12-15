import { CastPortrait } from "../CastSprite";
import { game, useGameRev } from "../gameInstance";
import { allConditionsMet } from "../../engine/conditions";

/** Story/dialogue overlay. Displayed lines and taken choices reach the
 * transcript from the engine (Game.logDialogueLine / advanceDialogue), not from
 * here — logging from a render effect meant the story existed only if this
 * component happened to be mounted. */
export function DialogueOverlay() {
  useGameRev();
  const g = game();
  const ad = g.activeDialogue;
  if (!ad) return null;

  const line = ad.def.lines[ad.lineIndex];
  if (!line) {
    queueMicrotask(() => g.advanceDialogue());
    return null;
  }

  const speaker = g.speakerName(line.speaker);
  const visibleChoices = (line.choices ?? []).filter((c) => allConditionsMet(g.state, g.content, c.conditions));

  return (
    <div className="overlay">
      <div className="dialogue-box">
        <div className="dialogue-speech">
          {speaker && <CastPortrait actor={line.speaker} />}
          {speaker && <div className="speaker">{speaker}</div>}
          <div className="line">{g.dialogueLineText()}</div>
        </div>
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
