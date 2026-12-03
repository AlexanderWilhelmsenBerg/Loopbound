import { useEffect, useRef, type KeyboardEvent } from "react";
import { game, useGameRev } from "../gameInstance";
import { fmt, fmtLoopTime } from "../../engine/num";
import { safeDeadlineTimestampText } from "../../engine/deadlines";
import { masterySpeedFromReps } from "../../engine/modifiers";
import { Sprite } from "../Sprite";
import { nextLoopLead } from "../worldIntel";

export function SummaryModal() {
  useGameRev();
  const g = game();
  const s = g.summary;
  const dialogRef = useRef<HTMLDivElement>(null);
  const interruptionRef = useRef<HTMLElement>(null);
  const beginButtonRef = useRef<HTMLButtonElement>(null);
  const detailsRef = useRef<HTMLElement>(null);
  const interrupted = Boolean(s?.interruptedAction);
  const act1CompletedThisLoop = g.state.loop.worldState["act1_completed_this_loop"] === true;
  const summaryKey = s
    ? `${s.loopNumber}:${interrupted ? "interrupted" : "complete"}`
    : "";

  useEffect(() => {
    if (!summaryKey) return;
    (interrupted ? interruptionRef.current : dialogRef.current)?.focus();
  }, [interrupted, summaryKey]);

  if (!s) return null;

  const lead = nextLoopLead(g);
  const retainedKnowledge = s.journal.map((id) => g.template(g.content.journalTopics[id]?.title ?? id));
  const practiceLabel = (id: string, fallback: string) => {
    const taskId = id.startsWith("rep_task_") ? id.slice("rep_task_".length) : null;
    const action = taskId && Object.values(g.content.actions).find((candidate) =>
      (candidate.taskMasteryId ?? candidate.id) === taskId
    );
    return action ? g.template(action.displayName) : fallback;
  };
  const keepFocusInSummary = (event: KeyboardEvent<HTMLDivElement>) => {
    if (event.key !== "Tab") return;
    event.preventDefault();
    if (!event.shiftKey && document.activeElement === beginButtonRef.current) {
      detailsRef.current?.focus();
    } else if (event.shiftKey && document.activeElement !== detailsRef.current) {
      detailsRef.current?.focus();
    } else {
      beginButtonRef.current?.focus();
    }
  };

  return (
    <div className="overlay">
      <div
        ref={dialogRef}
        className="summary-box"
        role="dialog"
        aria-modal="true"
        aria-labelledby="loop-summary-title"
        tabIndex={s.interruptedAction ? undefined : -1}
        onKeyDown={keepFocusInSummary}
      >
        <div style={{ display: "flex", gap: 14, alignItems: "center" }}>
          <Sprite />
          <div>
            <h2 id="loop-summary-title">
              {act1CompletedThisLoop
                ? "Act I complete — The Hollow"
                : `Loop ${s.loopNumber} — ${g.template(s.headline)}`}
            </h2>
            <div className="flavor">{g.template(s.flavor)}</div>
            <div className="dim">
              Lasted {safeDeadlineTimestampText(g.state, g.content, s.inLoopDurationSec, fmtLoopTime)} of in-loop time.
            </div>
            {/* The sprite used to say this under itself on the World screen,
                where it was a caption nobody was looking at. Here it sits
                beside the one large drawing of the body it is about, on the
                screen the player reads once a loop with full attention. */}
            {g.state.meta.totalLoops >= 20 && (
              <div className="hint">Older than this night should allow</div>
            )}
          </div>
        </div>

        {act1CompletedThisLoop && (
          <section className="summary-section act-complete-summary" aria-label="Act I completion">
            <h4>The rescue mattered. The mystery did not end.</h4>
            <div className="dim">
              {g.friendName()} was saved from terminal coupling in this loop. The ending you had
              learned to expect did not arrive when it used to. Days later, the world still broke.
              Vane changed the timing, but he was not the root cause. Whatever lies beneath that
              contradiction belongs to the next question, not a solved world.
            </div>
          </section>
        )}

        {s.interruptedAction && (
          <section
            ref={interruptionRef}
            className="summary-section health-death-summary"
            role="alert"
            tabIndex={-1}
            aria-labelledby="loop-interruption-title"
            aria-describedby="loop-interruption-detail"
          >
            <h4 id="loop-interruption-title">Attempt ended before completion</h4>
            <div>
              <strong>{g.template(s.interruptedAction.actionLabel)}</strong>
              {s.interruptedAction.methodLabel ? ` — ${s.interruptedAction.methodLabel}` : ""}
            </div>
            <div id="loop-interruption-detail" className="dim">
              Health reached 0 before the action completed. No completion reward fired.
              Experience earned during the execution you actually lived is retained below.
            </div>
          </section>
        )}

        {lead && (
          <section className="summary-section" aria-label="Next attempt">
            <h4>Next attempt</h4>
            <p>{lead}</p>
            {retainedKnowledge.length > 0 && <p className="dim">Remembered: {retainedKnowledge.join(" · ")}</p>}
          </section>
        )}

        {s.loopNumber === 1 && s.nextLoopNumber === 2 && g.state.flags.wore_amulet_once && (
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

        <button ref={beginButtonRef} className="primary" onClick={() => g.beginNextLoop()}>
          Begin Loop {s.nextLoopNumber}
        </button>

        <details className="summary-section">
          <summary ref={detailsRef}>Full loop breakdown</summary>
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
                    {practiceLabel(row.repId, row.label)} <span className="dim">+{fmt(row.reps)} practice</span>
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

        </details>
      </div>
    </div>
  );
}
