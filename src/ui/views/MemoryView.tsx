import { game, useGameRev } from "../gameInstance";
import {
  masterySpeedMultiplier,
  practiceReps,
} from "../../engine/modifiers";

function labelFor(repId: string): string {
  const g = game();
  if (repId.startsWith("rep_travel_")) {
    const regionId = repId.slice("rep_travel_".length);
    const region = g.content.regions[regionId];
    return `Travel — ${region?.displayName ?? regionId.replace(/_/g, " ")}`;
  }
  return repId
    .replace(/^rep_/, "")
    .replace(/_/g, " ")
    .replace(/\b\w/g, (c) => c.toUpperCase());
}

function formatPractice(value: number): string {
  if (value < 10) return value.toFixed(1).replace(/\.0$/, "");
  return Math.round(value).toString();
}

/** Automatic practice ledger. There are no points to spend: the repetition is
 * itself the permanent upgrade, with a smooth diminishing-return speed curve. */
export function MemoryView() {
  useGameRev();
  const g = game();
  const ids = new Set([
    ...Object.keys(g.state.persistent.muscleMemory.lifetimeReps),
    ...Object.keys(g.state.loop.repsThisLoop),
  ]);

  const rows = [...ids]
    .map((repId) => ({
      repId,
      total: practiceReps(g.state, repId),
      thisLoop: g.state.loop.repsThisLoop[repId] ?? 0,
      speed: masterySpeedMultiplier(g.state, repId),
    }))
    .filter((row) => row.total > 0)
    .sort((a, b) => b.speed - a.speed || b.total - a.total);

  return (
    <div className="view">
      <h2 className="screen-title">Skills</h2>
      <p className="dim">
        There are no points to spend. Do something and you get better at it. Early repetitions teach
        a lot; later gains taper off. The amulet carries that experience through death.
      </p>

      {rows.length === 0 ? (
        <div className="card">
          <span className="hint">No retained experience yet. Walk, search, gather, fight — then survive long enough for the amulet to remember it.</span>
        </div>
      ) : (
        <div className="card">
          {rows.map((row) => (
            <div key={row.repId} className="summary-row" style={{ alignItems: "center" }}>
              <span>
                <strong>{labelFor(row.repId)}</strong>
                <span className="dim"> · {formatPractice(row.total)} practice</span>
                {row.thisLoop > 0 && (
                  <span className="done-tag" style={{ marginLeft: 7 }}>
                    +{formatPractice(row.thisLoop)} this loop
                  </span>
                )}
              </span>
              <span className="val"><strong>{row.speed.toFixed(2)}×</strong> speed</span>
            </div>
          ))}
        </div>
      )}

      <div className="card">
        <h3>How mastery works</h3>
        <div className="dim">
          Repeating an action reduces its time automatically. Travel familiarity is tied to the area
          you actually learned — remembered paths, footing and shortcuts around the Hollow do not
          teach you an unseen road elsewhere. Combat practice can accumulate even during a fight you
          do not survive: death is still time spent learning the opponent.
        </div>
      </div>
    </div>
  );
}
