import { game, useGameRev } from "../gameInstance";
import { fmt, fmtLoopTime } from "../../engine/num";
import { xpForNextLevel } from "../../engine/LoopManager";
import { xpMultiplier } from "../../engine/modifiers";
import { ALL_SCHOOLS } from "../../model/types";

/** Magic Aptitude is practice; tiers are knowledge. A player may train all the
 * way to a boundary, but only a discovered tutor/book/spell lets that boundary
 * be crossed. */
export function SchoolsView() {
  useGameRev();
  const g = game();
  const task = g.state.loop.activeTask;
  const forcedAction = g.forcedAction();
  const forcedStudyMessage = forcedAction
    ? `Forced encounter — resolve ${g.template(forcedAction.displayName)} before studying.`
    : null;

  return (
    <div className="view">
      <h2 className="screen-title">Seven Schools</h2>
      <p className="dim">
        Practice builds Aptitude, but practice cannot invent magic. A school first has to be
        discovered from a tutor, book or other real source of instruction, and every tier boundary
        requires the spell, form or lesson that explains what comes next.
      </p>
      {forcedStudyMessage && (
        <div className="hint" role="status" style={{ marginBottom: 10 }}>
          {forcedStudyMessage}
        </div>
      )}
      {ALL_SCHOOLS.map((schoolId) => {
        const def = g.content.schools[schoolId];
        if (!def) return null;
        const apt = g.state.persistent.aptitude[schoolId];
        const maxTier = Math.max(...def.tiers.map((tier) => tier.tier));
        const maxed = apt.level >= maxTier;
        const next = maxed ? null : xpForNextLevel(apt.level, g.content);
        const pct = next ? Math.min(100, apt.xp.div(next).toNumber() * 100) : 100;
        const unlocked = g.schoolUnlocked(schoolId);
        const studying = task?.kind === "study" && task.id === schoolId;
        const nextTier = def.tiers.find((tier) => tier.tier === apt.level + 1);
        const knowledgeReady =
          !nextTier?.knowledgeFlag || g.state.flags[nextTier.knowledgeFlag] === true;
        const knowledgeCapped = unlocked && !knowledgeReady && pct >= 99.8;

        return (
          <div key={schoolId} className="card school-card" style={{ borderLeftColor: unlocked ? def.color : "var(--border)" }}>
            <div style={{ display: "flex", justifyContent: "space-between", gap: 10, flexWrap: "wrap" }}>
              <div>
                <h3 style={{ color: unlocked ? def.color : "var(--text-dim)" }}>
                  {unlocked ? (
                    <>{def.displayName} <span className="dim">— tier {apt.level}</span></>
                  ) : (
                    <>Undiscovered School</>
                  )}
                </h3>
                <div className="dim">
                  {unlocked
                    ? def.description
                    : "You know there are branches of magic you have never been taught. Knowing that is not the same as knowing their names."}
                </div>
              </div>
              <div>
                {unlocked ? (
                  maxed ? (
                    <span className="done-tag">Mastered</span>
                  ) : studying ? (
                    <button onClick={() => g.stopStudy()}>Stop studying</button>
                  ) : (
                    <button
                      disabled={g.state.loop.activeTask !== null || knowledgeCapped || forcedAction !== null}
                      onClick={() => g.startStudy(schoolId)}
                      title={
                        forcedStudyMessage ??
                        (knowledgeCapped ? (nextTier?.knowledgeHint ?? "Find the missing lesson first.") : "")
                      }
                    >
                      {def.studyActionLabel}
                    </button>
                  )
                ) : (
                  <span className="hint">🔒 {def.unlockHint ?? "Find a tutor or book that teaches this school."}</span>
                )}
              </div>
            </div>

            {unlocked && !maxed && next && (
              <div style={{ marginTop: 8 }}>
                <div className="dim" style={{ fontSize: "0.82em", marginBottom: 3 }}>
                  {fmt(apt.xp)} / {fmt(next)} XP toward tier {apt.level + 1}
                  {studying && knowledgeReady && (() => {
                    const xpPerLoopSec =
                      def.studyXpPerLoopSec *
                      (g.content.balance.xpSourceMultipliers.dedicatedStudy ?? 1) *
                      xpMultiplier(g.state, g.content, schoolId);
                    const etaLoopSec = next.sub(apt.xp).toNumber() / xpPerLoopSec;
                    return <> — tier {apt.level + 1} in ≈{fmtLoopTime(etaLoopSec)} of study</>;
                  })()}
                </div>
                <div className="xp-bar">
                  <div className="fill" style={{ width: `${pct}%`, background: def.color }} />
                </div>
                {!knowledgeReady && nextTier && (
                  <div className="hint" style={{ marginTop: 5 }}>
                    📖 {knowledgeCapped ? "Practice cap reached. " : "Tier boundary: "}
                    {nextTier.knowledgeHint ?? "Find the missing spell or lesson before this tier can be crossed."}
                  </div>
                )}
              </div>
            )}

            {unlocked && (
              <div className="school-tiers">
                {def.tiers.map((tier) => {
                  const reached = apt.level >= tier.tier;
                  const isNext = apt.level === tier.tier - 1;
                  const tierKnowledgeKnown = !tier.knowledgeFlag || g.state.flags[tier.knowledgeFlag] === true;
                  return (
                    <div key={tier.tier} className={`tier-row ${reached ? "reached" : "locked"}`}>
                      <span className="tier-num">{tier.tier}</span>
                      <span>
                        <strong>{tier.title}.</strong>{" "}
                        {reached || isNext ? tier.unlockText : "…"}
                        {isNext && !tierKnowledgeKnown && (
                          <span className="hint"> — requires knowledge: {tier.knowledgeHint ?? "unknown lesson"}</span>
                        )}
                      </span>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        );
      })}
    </div>
  );
}
