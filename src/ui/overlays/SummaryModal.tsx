import { game, useGameRev } from "../gameInstance";
import { fmt, fmtLoopTime } from "../../engine/num";
import { masterySpeedFromReps } from "../../engine/modifiers";
import { Sprite } from "../Sprite";

export function SummaryModal() {
  useGameRev();
  const g = game();
  const s = g.summary;
  if (!s) return null;

  return (
    <div className="overlay">
      <div className="summary-box">
        <div style={{ display: "flex", gap: 14, alignItems: "center" }}>
          <Sprite />
          <div>
            <h2>Loop {s.loopNumber} — {g.template(s.headline)}</h2>
            <div className="flavor">{g.template(s.flavor)}</div>
            <div className="dim">Lasted {fmtLoopTime(s.inLoopDurationSec)} of in-loop time.</div>
            {/* The sprite used to say this under itself on the World screen,
                where it was a caption nobody was looking at. Here it sits
                beside the one large drawing of the body it is about, on the
                screen the player reads once a loop with full attention. */}
            {g.state.meta.totalLoops >= 20 && (
              <div className="hint">Older than this night should allow</div>
            )}
          </div>
        </div>

        {s.interruptedAction && (
          <div className="summary-section health-death-summary">
            <h4>Attempt ended before completion</h4>
            <div>
              <strong>{g.template(s.interruptedAction.actionLabel)}</strong>
              {s.interruptedAction.methodLabel ? ` — ${s.interruptedAction.methodLabel}` : ""}
            </div>
            <div className="dim">
              Health reached 0 before the action completed. No completion reward fired.
              Experience earned during the execution you actually lived is retained below.
            </div>
          </div>
        )}

        {s.loopNumber === 1 && s.nextLoopNumber === 2 && (
          <div className="summary-section">
            <h4>The amulet remembers practice</h4>
            <div className="dim">
              Your body resets. Experience does not. Repeating the same work makes that work faster
              automatically, with diminishing returns; there are no points to spend. Travel teaches
              routes and shortcuts. Combat teaches timing during the exchanges you live, even when
              the attempt ends before completion. Death itself grants nothing extra. Magic
              is different: practice persists, but new schools and tier boundaries still require
              actual tutors, books or spells.
            </div>
          </div>
        )}

        {(s.newLearning?.length ?? 0) > 0 && (
          <div className="summary-section">
            <h4>New learning recognized</h4>
            {s.newLearning!.map((entry, index) => (
              <div key={`${entry.title}-${index}`} className="summary-row">
                <span>
                  <strong>{entry.title}</strong> — {entry.text}
                </span>
              </div>
            ))}
          </div>
        )}

        <div className="summary-section">
          <h4>Experience retained</h4>
          {s.muscleMemory.perAction.length === 0 && (
            <div className="dim">No practical experience survived this loop.</div>
          )}
          {s.muscleMemory.perAction.map((row) => {
            const retained = g.state.persistent.muscleMemory.lifetimeReps[row.repId] ?? 0;
            return (
              <div key={row.repId} className="summary-row">
                <span>
                  {row.label} <span className="dim">+{fmt(row.reps)} practice</span>
                </span>
                <span className="val">{masterySpeedFromReps(retained).toFixed(2)}× speed</span>
              </div>
            );
          })}
        </div>

        <div className="summary-section">
          <h4>Magic aptitude</h4>
          {s.aptitude.length === 0 && (
            <div className="dim">No school progressed this loop.</div>
          )}
          {s.aptitude.map((row) => (
            <div key={row.school} className="summary-row">
              <span>
                {g.content.schools[row.school]?.displayName ?? row.school}
                {row.levelAfter > row.levelBefore && (
                  <strong> — tier {row.levelBefore} → {row.levelAfter}!</strong>
                )}
              </span>
              <span className="val">+{fmt(row.xp)} XP</span>
            </div>
          ))}
        </div>

        {(s.journal.length > 0 || s.lore.length > 0) && (
          <div className="summary-section">
            <h4>Learned forever</h4>
            {s.journal.map((id) => (
              <div key={id} className="summary-row">
                <span>📖 {g.template(g.content.journalTopics[id]?.title ?? id)}</span>
              </div>
            ))}
            {s.lore.map((id) => (
              <div key={id} className="summary-row">
                <span className="dim">✦ {g.content.loreFragments[id]?.title ?? id}</span>
              </div>
            ))}
          </div>
        )}

        <button className="primary" onClick={() => g.beginNextLoop()}>
          Begin Loop {s.nextLoopNumber}
        </button>
      </div>
    </div>
  );
}
