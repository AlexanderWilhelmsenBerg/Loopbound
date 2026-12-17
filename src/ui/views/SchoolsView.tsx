import { game, useGameRev } from "../gameInstance";
import { fmt, fmtLoopTime } from "../../engine/num";
import { xpForNextLevel } from "../../engine/LoopManager";
import { magicPracticeTimeLeft } from "../../engine/magicInstability";
import { ALL_SCHOOLS } from "../../model/types";
import { MagicSensation } from "./MagicSensation";

/** Each tier needs its own learned form before practice can begin. */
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
        Learn a form, then practise it until its tier reads Mastered.
        Only then can you learn the next form in that school.
      </p>
      {forcedStudyMessage && (
        <div className="hint" role="status" style={{ marginBottom: 10 }}>
          {forcedStudyMessage}
        </div>
      )}
      {ALL_SCHOOLS.some((school) => g.schoolUnlocked(school)) && (
        <p className="hint">A completed exercise leaves practice you can remember. Each working can leave a pull in your body. Stop and ground it if it keeps drawing.</p>
      )}
      <MagicSensation practising={task?.kind === "study"} />
      {ALL_SCHOOLS.map((schoolId) => {
        const def = g.content.schools[schoolId];
        if (!def) return null;
        const apt = g.state.persistent.aptitude[schoolId];
        const maxTier = Math.max(...def.tiers.map((tier) => tier.tier));
        const maxed = apt.level >= maxTier;
        const next = maxed ? null : xpForNextLevel(apt.level, g.content);
        const pct = next ? Math.min(100, apt.xp.div(next).toNumber() * 100) : 100;
        const unlocked = g.schoolUnlocked(schoolId);
        const discovered = g.schoolDiscovered(schoolId);
        const studying = task?.kind === "study" && task.id === schoolId;
        const canStudy = g.canStudyNextTier(schoolId);
        const nextTier = apt.level + 1;
        const tierSource = schoolId === "glyphs" && nextTier === 3 && g.state.flags.camp_grimoires_found
          ? "Read Recursive Grammar in the stolen grimoires at Bandit Camp."
          : "Look for the next form in your journal and field notes.";

        return (
          <div key={schoolId} className="card school-card" style={{ borderLeftColor: unlocked ? def.color : "var(--border)" }}>
            <div style={{ display: "flex", justifyContent: "space-between", gap: 10, flexWrap: "wrap" }}>
              <div>
                <h3 style={{ color: unlocked ? def.color : "var(--text-dim)" }}>
                  {unlocked ? (
                    <>{def.displayName} <span className="dim">{apt.level ? `· Mastered through tier ${apt.level}` : "· First form learned"}</span></>
                  ) : (
                    <>{discovered ? def.displayName : "Undiscovered School"}</>
                  )}
                </h3>
                <div className="dim">
                  {unlocked
                    ? def.description
                    : discovered
                      ? "🔒 Practical study needs a first formula or lesson."
                      : "You know there are branches of magic you have never been taught. Knowing that is not the same as knowing their names."}
                </div>
              </div>
              <div>
                {unlocked ? (
                  maxed ? (
                    <span className="done-tag">Mastered</span>
                  ) : studying ? (
                    <button onClick={() => g.stopStudy()}>Stop studying</button>
                  ) : canStudy ? (
                    <button
                      disabled={g.state.loop.activeTask !== null || forcedAction !== null}
                      onClick={() => g.startStudy(schoolId)}
                      title={forcedStudyMessage ?? ""}
                    >
                      {def.studyActionLabel}
                    </button>
                  ) : (
                    <div className="hint">
                      <strong>Tier {nextTier} locked.</strong> Learn the next form before studying tier {nextTier}.
                      <div>{tierSource}</div>
                    </div>
                  )
                ) : discovered && def.unlockHint ? (
                  <span className="hint">{def.unlockHint}</span>
                ) : null}
              </div>
            </div>

            {canStudy && next && (
              <div style={{ marginTop: 8 }}>
                <div className="dim" style={{ fontSize: "0.82em", marginBottom: 3 }}>
                  {fmt(apt.xp)} / {fmt(next)} XP toward tier {apt.level + 1}
                  {studying && <> · {fmtLoopTime(Math.ceil(magicPracticeTimeLeft(g.state, g.content, schoolId)))} to finish this exercise</>}
                </div>
                <div className="xp-bar">
                  <div className="fill" style={{ width: `${pct}%`, background: def.color }} />
                </div>
              </div>
            )}

            {unlocked && (
              <div className="school-tiers">
                {def.tiers.map((tier) => {
                  const reached = apt.level >= tier.tier;
                  const isNext = apt.level === tier.tier - 1;
                  const tierKnowledgeKnown = isNext && canStudy;
                  return (
                    <div key={tier.tier} className={`tier-row ${reached || tierKnowledgeKnown ? "reached" : "locked"}`}>
                      <span className="tier-num">{tier.tier}</span>
                      <span>
                        <strong>{reached || tierKnowledgeKnown ? tier.title : "Unlearned tier"}.</strong>{" "}
                        {reached && <span className="done-tag">Mastered</span>}{" "}
                        {tierKnowledgeKnown && <span className="hint">{studying ? "Practising." : "Form learned · Ready to practise."} </span>}
                        {reached || tierKnowledgeKnown ? tier.unlockText : "Further instruction is needed."}
                        {isNext && !tierKnowledgeKnown && (
                          <span className="hint"> — instruction not yet learned</span>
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
