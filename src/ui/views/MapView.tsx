import { game, useGameRev } from "../gameInstance";
import { fmtLoopTime } from "../../engine/num";
import { regionUnlocked } from "../../engine/LoopManager";
import { effectiveTravelTimeSec } from "../../engine/modifiers";

/** Route/Map view (spec §11.2.2): the region graph with travel-time costs,
 *  base vs skill-compressed, and locked nodes shown with unlock hints. */
export function MapView() {
  useGameRev();
  const g = game();
  const loop = g.state.loop;
  const current = g.content.regions[loop.currentRegionId];
  const busy = loop.activeTask !== null;

  return (
    <div className="view">
      <h2 className="screen-title">Routes</h2>
      <p className="dim">
        Travel spends the same doom-clock budget as everything else. No loop can visit everywhere —
        pick a route, and let the next loop take a different one. What you learn stays learned.
      </p>
      <div className="map-grid">
        {Object.values(g.content.regions).map((region) => {
          const unlocked = regionUnlocked(g.state, g.content, region.id);
          const isCurrent = region.id === loop.currentRegionId;
          const edge = current?.travelEdges.find((e) => e.toRegionId === region.id);
          const effSec = edge ? effectiveTravelTimeSec(g.state, g.content, edge.baseTimeCostSec) : 0;
          const compressed = edge ? effSec < edge.baseTimeCostSec * 0.99 : false;

          return (
            <div key={region.id} className={`card map-node ${isCurrent ? "current" : ""} ${unlocked ? "" : "locked"}`}>
              {isCurrent && <div className="you">◆ YOU ARE HERE</div>}
              <h3>{unlocked ? region.displayName : `??? — ${region.displayName}`}</h3>
              <div className="dim">
                {unlocked ? g.template(region.description) : (region.unlockHint ?? "Locked.")}
              </div>
              {!isCurrent && unlocked && edge && (
                <div style={{ marginTop: 10 }}>
                  <button disabled={busy} onClick={() => g.travelTo(region.id)}>
                    Travel{" "}
                    <span className="time-cost">
                      {compressed && <span className="base">{fmtLoopTime(edge.baseTimeCostSec)}</span>}
                      <span className={compressed ? "eff" : ""}>{fmtLoopTime(effSec)}</span>
                    </span>
                  </button>
                </div>
              )}
              {!isCurrent && unlocked && !edge && (
                <div className="hint" style={{ marginTop: 8 }}>
                  No direct route from {current?.displayName}.
                </div>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}
