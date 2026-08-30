import { useEffect } from "react";
import { game, useGameRev } from "../gameInstance";
import { allConditionsMet } from "../../engine/conditions";
import { appendActivityLog } from "../../engine/activityLog";

/** Story/dialogue overlay. Every displayed line is also written to the activity
 * transcript so a missed popup can be reread from World. */
export function DialogueOverlay() {
  useGameRev();
  const g = game();
  const ad = g.activeDialogue;
  const line = ad?.def.lines[ad.lineIndex];
  const speaker = line ? g.speakerName(line.speaker) : "";
  const renderedText = ad && line ? g.dialogueLineText() : "";

  useEffect(() => {
    if (!ad || !line) return;
    const key = `logged_dialogue:${ad.def.id}:${ad.lineIndex}`;
    if (g.state.loop.worldState[key] === true) return;
    g.state.loop.worldState[key] = true;
    appendActivityLog(g.state, {
      kind: "dialogue",
      title: speaker || "Narration",
      speaker: speaker || undefined,
      text: renderedText,
    });
    g.notify();
  }, [ad?.def.id, ad?.lineIndex, line, renderedText, speaker, g]);

  if (!ad) return null;
  if (!line) {
    queueMicrotask(() => g.advanceDialogue());
    return null;
  }

  const visibleChoices = (line.choices ?? []).filter((c) => allConditionsMet(g.state, c.conditions));

  function choose(index: number, text: string) {
    appendActivityLog(g.state, {
      kind: "choice",
      title: "Choice",
      text: g.template(text),
      speaker: "You",
    });
    g.advanceDialogue(index);
  }

  return (
    <div className="overlay">
      <div className="dialogue-box">
        {speaker && <div className="speaker">{speaker}</div>}
        <div className="line">{renderedText}</div>
        {visibleChoices.length > 0 ? (
          <div className="choices">
            {visibleChoices.map((c, i) => (
              <button key={i} className="primary" onClick={() => choose(i, c.text)}>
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
