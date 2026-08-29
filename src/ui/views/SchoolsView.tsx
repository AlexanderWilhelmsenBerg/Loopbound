import { game, useGameRev } from "../gameInstance";
import { fmt, fmtLoopTime } from "../../engine/num";
import { xpForNextLevel } from "../../engine/LoopManager";
import { xpMultiplier } from "../../engine/modifiers";
import { ALL_SCHOOLS } from "../../model/types";

/** The seven-school Aptitude view (spec §11.2.3). Aptitude persists across
 *  loops; studying spends this loop's clock to buy every future loop speed. */
export function SchoolsView() {
  useGameRev();
  const g = game();
  const task = g.state.loop.activeTask;

  return (
    <div className="view">
      <h2 className="screen-title">Seven Schools</h2>
      <p className="dim">
        Aptitude carries across every loop — but learning still takes in-loop time. Lectures
        (Bellhollow, the tower) teach ~2.5× faster than solo study; using magic in the field is the
        slow-but-never-wasted lane.
      </p>
      {ALL_SCHOOLS.map((schoolId) => {
        const def = g.content.schools[schoolId];
        if (!def) return null;
        const apt = g.state.persistent.aptitude[schoolId];
        const next = xpForNextLevel(apt.level, g.content);
        const pct = Math.min(100, apt.xp.div(next).toNumber() * 100);
        const unlocked = g.schoolUnlocked(schoolId);
        const studying = task?.kind === "study" && task.id === schoolId;

        return (
          <div key={schoolId} className="card school-card" style={{ borderLeftColor: def.color }}>
            <div style={{ display: "flex", justifyContent: "space-between", gap: 10, flexWrap: "wrap" }}>
              <div>
                <h3 style={{ color: def.color }}>
                  {def.displayName} <span className="dim">— tier {apt.level}</span>
                </h3>
                <div className="dim">{def.description}</div>
              </div>
              <div>
                {unlocked ? (
                  studying ? (
                    <button onClick={() => g.stopStudy()}>Stop studying</button>
                  ) : (
                    <button disabled={g.state.loop.activeTask !== null} onClick={() => g.startStudy(schoolId)}>
                      {def.studyActionLabel}
                    </button>
                  )
                ) : (
                  <span className="hint">🔒 {def.unlockHint ?? "Undiscovered."}</span>
                )}
              </div>
            </div>
            {unlocked && (
              <div style={{ marginTop: 8 }}>
                <div className="dim" style={{ fontSize: "0.82em", marginBottom: 3 }}>
                  {fmt(apt.xp)} / {fmt(next)} XP to tier {apt.level + 1}
                  {studying && (() => {
                    // ETA to next tier at the current dedicated-study rate (§11.3).
                    const xpPerLoopSec =
                      def.studyXpPerLoopSec *
                      (g.content.balance.xpSourceMultipliers.dedicatedStudy ?? 1) *
                      xpMultiplier(g.state, g.content, schoolId);
                    // In-loop seconds: every other duration on screen (doom
                    // clock, action costs, travel) is in-loop, and fmtLoopTime
                    // formats in-loop time — dividing by timeScale here made the
                    // ETA read 60x cheaper than the clock beside it.
                    const etaLoopSec = next.sub(apt.xp).toNumber() / xpPerLoopSec;
                    const doom = g.state.loop.doomClock;
                    const loopLeft = doom.totalDurationSec - doom.elapsedSec;
                    return etaLoopSec > loopLeft ? (
                      <> — not reachable this loop</>
                    ) : (
                      <> — tier {apt.level + 1} in ≈{fmtLoopTime(etaLoopSec)} of study</>
                    );
                  })()}
                </div>
                <div className="xp-bar">
                  <div className="fill" style={{ width: `${pct}%`, background: def.color }} />
                </div>
              </div>
            )}
            <div className="school-tiers">
              {def.tiers.map((tier) => (
                <div key={tier.tier} className={`tier-row ${apt.level >= tier.tier ? "reached" : "locked"}`}>
                  <span className="tier-num">{tier.tier}</span>
                  <span>
                    <strong>{tier.title}.</strong>{" "}
                    {apt.level >= tier.tier || apt.level >= tier.tier - 1 ? tier.unlockText : "…"}
                  </span>
                </div>
              ))}
            </div>
          </div>
        );
      })}
    </div>
  );
}
