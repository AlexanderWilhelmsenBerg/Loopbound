import { game, useGameRev } from "../gameInstance";
import { fmt, fmtLoopTime } from "../../engine/num";
import { Sprite } from "../Sprite";

/** Loop Summary — the prestige screen (spec §11.4). Emotionally the most
 *  important screen in the game: "you died, but here's what you kept." */
export function SummaryModal() {
  useGameRev();
  const g = game();
  const s = g.summary;
  if (!s) return null;

  return (
    <div className="overlay">
      <div className="summary-box">
        <div style={{ display: "flex", gap: 14, alignItems: "center" }}>
          <Sprite caption={false} />
          <div>
            <h2>Loop {s.loopNumber} — {g.template(s.headline)}</h2>
            <div className="flavor">{g.template(s.flavor)}</div>
            <div className="dim">Lasted {fmtLoopTime(s.inLoopDurationSec)} of in-loop time.</div>
          </div>
        </div>

        {s.loopNumber === 1 && (
          <div className="summary-section">
            <h4>How this works</h4>
            <div className="dim">
              Your <strong>body</strong> resets every loop — resources, buildings, position, all of it.
              Two things never reset: <strong>Muscle Memory</strong> (reps of actions become permanent
              points — spend them in the Memory tree to act faster forever) and{" "}
              <strong>Aptitude</strong> (magic studied stays studied, and higher tiers make every
              future loop's casting faster). The <strong>Journal</strong> keeps everything you learn,
              whichever route taught it. Death is progress. Go again.
            </div>
          </div>
        )}

        <div className="summary-section">
          <h4>Muscle Memory — +{fmt(s.muscleMemory.total)} points</h4>
          {s.muscleMemory.perAction.length === 0 && (
            <div className="dim">No actions repeated this loop. Reps become points — do things with your hands.</div>
          )}
          {s.muscleMemory.perAction.map((row) => (
            <div key={row.repId} className="summary-row">
              <span>
                {row.label} <span className="dim">×{row.reps}</span>
              </span>
              <span className="val">+{fmt(row.points)}</span>
            </div>
          ))}
        </div>

        <div className="summary-section">
          <h4>Aptitude</h4>
          {s.aptitude.length === 0 && (
            <div className="dim">No school progressed this loop. Study, attend lectures, or use magic in the field.</div>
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
