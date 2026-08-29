import { useMemo, useState } from "react";
import { game, useGameRev } from "../gameInstance";
import { fmtLoopTime } from "../../engine/num";
import { regionUnlocked } from "../../engine/LoopManager";
import { effectiveTravelTimeSec } from "../../engine/modifiers";

interface Point { x: number; y: number }

// Canonical screen-space geography. Travel times still come from the content
// graph; these positions make the relative distances legible instead of
// presenting every region as an equal-sized card in an arbitrary grid.
const MAP_POSITIONS: Record<string, Point> = {
  village_bellhollow: { x: 230, y: 520 },
  orchard_row: { x: 330, y: 455 },
  orchard_gate: { x: 410, y: 405 },
  briar_lane: { x: 500, y: 350 },
  creek_ford: { x: 590, y: 300 },
  fallen_oak: { x: 670, y: 255 },
  amulet_hollow: { x: 745, y: 220 },
  forest_path: { x: 805, y: 165 },
  bandit_camp: { x: 895, y: 205 },
  wizard_tower_outer: { x: 925, y: 70 },
  wizard_tower_inner: { x: 975, y: 42 },
};

const PROLOGUE_ONLY = new Set(["orchard_row", "orchard_gate", "briar_lane", "creek_ford", "fallen_oak"]);

function fallbackPoint(index: number): Point {
  return { x: 120 + (index % 5) * 170, y: 90 + Math.floor(index / 5) * 125 };
}

function curveControl(a: Point, b: Point): Point {
  const mx = (a.x + b.x) / 2;
  const my = (a.y + b.y) / 2;
  const dx = b.x - a.x;
  const dy = b.y - a.y;
  const length = Math.max(1, Math.hypot(dx, dy));
  const bend = Math.min(28, length * 0.12);
  return { x: mx - (dy / length) * bend, y: my + (dx / length) * bend };
}

function pointOnQuadratic(a: Point, c: Point, b: Point, t: number): Point {
  const u = 1 - t;
  return {
    x: u * u * a.x + 2 * u * t * c.x + t * t * b.x,
    y: u * u * a.y + 2 * u * t * c.y + t * t * b.y,
  };
}

/** Spatial route map with curved paths, travel-time labels and a live progress
 * marker while the existing travel task counts down. */
export function MapView() {
  useGameRev();
  const g = game();
  const loop = g.state.loop;
  const woreAmulet = g.state.flags["wore_amulet_once"] === true;
  const busy = loop.activeTask !== null;

  const regions = useMemo(
    () => Object.values(g.content.regions).filter((r) => !(woreAmulet && PROLOGUE_ONLY.has(r.id))),
    [g.content.regions, woreAmulet]
  );

  const positions = useMemo(() => {
    const out: Record<string, Point> = {};
    regions.forEach((region, index) => {
      out[region.id] = MAP_POSITIONS[region.id] ?? fallbackPoint(index);
    });
    return out;
  }, [regions]);

  const [selectedId, setSelectedId] = useState(loop.currentRegionId);
  const selected = g.content.regions[selectedId] ?? g.content.regions[loop.currentRegionId];
  const current = g.content.regions[loop.currentRegionId];
  const selectedUnlocked = selected ? regionUnlocked(g.state, g.content, selected.id) : false;
  const selectedEdge = selected && current?.travelEdges.find((e) => e.toRegionId === selected.id);
  const selectedEff = selectedEdge ? effectiveTravelTimeSec(g.state, g.content, selectedEdge.baseTimeCostSec) : 0;

  const edges = useMemo(() => {
    const seen = new Set<string>();
    const result: { from: string; to: string; baseTimeCostSec: number }[] = [];
    for (const region of regions) {
      for (const edge of region.travelEdges) {
        if (!positions[edge.toRegionId]) continue;
        const key = [region.id, edge.toRegionId].sort().join("::");
        if (seen.has(key)) continue;
        seen.add(key);
        result.push({ from: region.id, to: edge.toRegionId, baseTimeCostSec: edge.baseTimeCostSec });
      }
    }
    return result;
  }, [regions, positions]);

  let travelDot: Point | null = null;
  let travelPercent = 0;
  let travelRemaining = 0;
  if (loop.activeTask?.kind === "travel") {
    const from = positions[loop.currentRegionId];
    const to = positions[loop.activeTask.id];
    if (from && to && loop.activeTask.totalLoopSec > 0) {
      travelPercent = Math.max(0, Math.min(1, 1 - loop.activeTask.remainingLoopSec / loop.activeTask.totalLoopSec));
      travelRemaining = Math.max(0, loop.activeTask.remainingLoopSec);
      travelDot = pointOnQuadratic(from, curveControl(from, to), to, travelPercent);
    }
  }

  return (
    <div className="view">
      <h2 className="screen-title">Routes</h2>
      <p className="dim">
        Distance is geography now: longer roads occupy more of the map, and your marker moves along the route while time passes.
      </p>

      <div style={{ position: "relative", overflow: "hidden", border: "1px solid var(--border)", borderRadius: 14, background: "linear-gradient(155deg, var(--bg-raise), var(--bg))" }}>
        <svg viewBox="80 20 940 570" width="100%" style={{ display: "block", minHeight: 360, touchAction: "manipulation" }} aria-label="World route map">
          <defs>
            <pattern id="map-dots" width="24" height="24" patternUnits="userSpaceOnUse">
              <circle cx="2" cy="2" r="1" fill="currentColor" opacity="0.08" />
            </pattern>
          </defs>
          <rect x="80" y="20" width="940" height="570" fill="url(#map-dots)" />

          {edges.map((edge) => {
            const a = positions[edge.from];
            const b = positions[edge.to];
            const c = curveControl(a, b);
            const mid = pointOnQuadratic(a, c, b, 0.5);
            return (
              <g key={`${edge.from}-${edge.to}`}>
                <path
                  d={`M ${a.x} ${a.y} Q ${c.x} ${c.y} ${b.x} ${b.y}`}
                  fill="none"
                  stroke="var(--border)"
                  strokeWidth="5"
                  strokeLinecap="round"
                />
                <path
                  d={`M ${a.x} ${a.y} Q ${c.x} ${c.y} ${b.x} ${b.y}`}
                  fill="none"
                  stroke="var(--accent-soft)"
                  strokeWidth="1.5"
                  strokeDasharray="7 8"
                  opacity="0.75"
                />
                <text x={mid.x} y={mid.y - 8} textAnchor="middle" fill="var(--text-dim)" fontSize="13">
                  {fmtLoopTime(edge.baseTimeCostSec)}
                </text>
              </g>
            );
          })}

          {regions.map((region) => {
            const p = positions[region.id];
            const unlocked = regionUnlocked(g.state, g.content, region.id) || region.prologueStartingRegion === true;
            const isCurrent = region.id === loop.currentRegionId && loop.activeTask?.kind !== "travel";
            const isSelected = selected?.id === region.id;
            return (
              <g
                key={region.id}
                transform={`translate(${p.x} ${p.y})`}
                onClick={() => setSelectedId(region.id)}
                role="button"
                tabIndex={0}
                aria-label={unlocked ? region.displayName : `Locked: ${region.displayName}`}
                style={{ cursor: "pointer", opacity: unlocked ? 1 : 0.42 }}
              >
                <circle r={isSelected ? 18 : 14} fill="var(--bg-raise2)" stroke={isCurrent ? "var(--accent)" : "var(--accent-soft)"} strokeWidth={isCurrent ? 4 : 2} />
                {isCurrent && <text y="5" textAnchor="middle" fill="var(--accent)" fontSize="15">◆</text>}
                <text y="-25" textAnchor="middle" fill={unlocked ? "var(--text)" : "var(--text-dim)"} fontSize="14" fontWeight="700">
                  {unlocked ? region.displayName : "???"}
                </text>
              </g>
            );
          })}

          {travelDot && (
            <g transform={`translate(${travelDot.x} ${travelDot.y})`}>
              <circle r="18" fill="var(--bg)" stroke="var(--accent)" strokeWidth="3" />
              <text y="5" textAnchor="middle" fill="var(--accent)" fontSize="16">◆</text>
              <text y="34" textAnchor="middle" fill="var(--text)" fontSize="13" fontWeight="700">
                {Math.round(travelPercent * 100)}%
              </text>
            </g>
          )}
        </svg>
      </div>

      {loop.activeTask?.kind === "travel" && (
        <div className="card" style={{ marginTop: 12 }}>
          <strong>{loop.activeTask.label}</strong>
          <div className="dim" style={{ marginTop: 4 }}>{Math.round(travelPercent * 100)}% complete · {fmtLoopTime(travelRemaining)} remaining</div>
        </div>
      )}

      {selected && (
        <div className="card" style={{ marginTop: 12 }}>
          <h3>{selectedUnlocked || selected.prologueStartingRegion ? selected.displayName : `??? — ${selected.displayName}`}</h3>
          <div className="dim">
            {selectedUnlocked || selected.prologueStartingRegion ? g.template(selected.description) : (selected.unlockHint ?? "Locked.")}
          </div>
          {selected.id === loop.currentRegionId && <div className="you" style={{ marginTop: 10 }}>◆ YOU ARE HERE</div>}
          {selected.id !== loop.currentRegionId && selectedUnlocked && selectedEdge && (
            <button style={{ marginTop: 10 }} disabled={busy} onClick={() => g.travelTo(selected.id)}>
              Travel · {fmtLoopTime(selectedEff)}
            </button>
          )}
          {selected.id !== loop.currentRegionId && selectedUnlocked && !selectedEdge && (
            <div className="hint" style={{ marginTop: 8 }}>No direct route from {current?.displayName}.</div>
          )}
        </div>
      )}
    </div>
  );
}
