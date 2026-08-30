import { useState } from "react";
import { game, useGameRev } from "../gameInstance";
import { fmtLoopTime } from "../../engine/num";
import { allConditionsMet } from "../../engine/conditions";
import { regionKnown, regionUnlocked } from "../../engine/LoopManager";
import { effectiveTravelTimeSec } from "../../engine/modifiers";
import type { ActionDef } from "../../model/content";

interface Point { x: number; y: number }

// Canonical screen-space geography. This is deliberately a 2D map rather than
// a progression line: roads bend north/south and later branches occupy their
// own part of the grid. Distances still roughly track the authored travel time.
const MAP_POSITIONS: Record<string, Point> = {
  orchard_row: { x: 335, y: 405 },
  orchard_gate: { x: 425, y: 350 },
  briar_lane: { x: 485, y: 255 },
  creek_ford: { x: 590, y: 320 },
  fallen_oak: { x: 665, y: 225 },
  amulet_hollow: { x: 735, y: 315 },
  village_bellhollow: { x: 500, y: 500 },
  forest_path: { x: 825, y: 195 },
  bandit_camp: { x: 925, y: 260 },
  wizard_tower_outer: { x: 930, y: 70 },
  wizard_tower_inner: { x: 990, y: 45 },
};

const ACTION_TYPE_ORDER = ["Search", "Gather", "Social", "Stealth", "Combat", "Study", "Magic", "Craft", "Travel", "Explore"];

function fallbackPoint(index: number): Point {
  const col = index % 5;
  const row = Math.floor(index / 5);
  return { x: 180 + col * 170, y: 100 + row * 125 };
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

function actionTypes(action: ActionDef): string[] {
  if (action.actionKind === "search") return ["Search"];
  if (action.actionKind === "gather") return ["Gather"];

  const types = new Set<string>();
  for (const method of action.methods) {
    const category = method.animationCategory.toLowerCase();
    const stat = method.primaryStat.toLowerCase();
    if (stat.includes("haggling")) types.add("Social");
    else if (category.includes("combat")) types.add("Combat");
    else if (category.includes("stealth")) types.add("Stealth");
    else if (category.includes("spellcast")) types.add("Magic");
    else if (category.includes("craft")) types.add("Craft");
    else if (category.includes("study") || category.includes("puzzle")) types.add("Study");
    else if (category.includes("travel")) types.add("Travel");
    else if (stat.startsWith("aptitude:")) types.add("Study");
    else types.add("Explore");
  }
  return [...types];
}

/** Spatial route map. Unknown regions do not exist on the screen until story
 * knowledge reveals them; known-but-blocked places may be inspected without
 * becoming magically reachable. */
export function MapView() {
  useGameRev();
  const g = game();
  const loop = g.state.loop;
  const busy = loop.activeTask !== null;

  // Do not memoize this: flags are mutated in place by the event engine, and a
  // newly learned location should pop onto the map on the very next render.
  const regions = Object.values(g.content.regions).filter((region) =>
    regionKnown(g.state, g.content, region.id)
  );

  const positions: Record<string, Point> = {};
  regions.forEach((region, index) => {
    positions[region.id] = MAP_POSITIONS[region.id] ?? fallbackPoint(index);
  });

  const [selectedId, setSelectedId] = useState(loop.currentRegionId);
  const current = g.content.regions[loop.currentRegionId];
  const selected = regions.find((region) => region.id === selectedId) ?? current;
  const selectedUnlocked = selected ? regionUnlocked(g.state, g.content, selected.id) : false;
  const selectedEdge = selected && current?.travelEdges.find((edge) => edge.toRegionId === selected.id);
  const selectedEff = selectedEdge ? effectiveTravelTimeSec(g.state, g.content, selectedEdge.baseTimeCostSec) : 0;

  const edges: { from: string; to: string; baseTimeCostSec: number }[] = [];
  const seen = new Set<string>();
  for (const region of regions) {
    for (const edge of region.travelEdges) {
      if (!positions[edge.toRegionId]) continue;
      const key = [region.id, edge.toRegionId].sort().join("::");
      if (seen.has(key)) continue;
      seen.add(key);
      edges.push({ from: region.id, to: edge.toRegionId, baseTimeCostSec: edge.baseTimeCostSec });
    }
  }

  const knownActions = selected
    ? Object.values(g.content.actions).filter((action) => {
        if (action.regionId !== selected.id) return false;
        if (!allConditionsMet(g.state, action.visibleIf)) return false;
        if (action.hidden && !loop.unlockedActions.includes(action.id) && !g.tierUnlocksAction(action.id)) return false;
        return true;
      })
    : [];
  const availableTypes = [...new Set(knownActions.flatMap(actionTypes))].sort(
    (a, b) => ACTION_TYPE_ORDER.indexOf(a) - ACTION_TYPE_ORDER.indexOf(b)
  );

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
        Your map only contains places you actually know about. Talk to people, find maps, read, scout and follow clues to reveal more of the world.
      </p>

      <div style={{ position: "relative", overflow: "hidden", border: "1px solid var(--border)", borderRadius: 14, background: "linear-gradient(155deg, var(--bg-raise), var(--bg))" }}>
        <svg viewBox="150 20 880 540" width="100%" style={{ display: "block", minHeight: 380, touchAction: "manipulation" }} aria-label="World route map">
          <defs>
            <pattern id="map-grid" width="64" height="64" patternUnits="userSpaceOnUse">
              <path d="M 64 0 L 0 0 0 64" fill="none" stroke="currentColor" strokeWidth="1" opacity="0.055" />
              <circle cx="32" cy="32" r="1" fill="currentColor" opacity="0.09" />
            </pattern>
          </defs>
          <rect x="150" y="20" width="880" height="540" fill="url(#map-grid)" />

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
            const reachable = regionUnlocked(g.state, g.content, region.id);
            const isCurrent = region.id === loop.currentRegionId && loop.activeTask?.kind !== "travel";
            const isSelected = selected?.id === region.id;
            return (
              <g
                key={region.id}
                transform={`translate(${p.x} ${p.y})`}
                onClick={() => setSelectedId(region.id)}
                role="button"
                tabIndex={0}
                aria-label={region.displayName}
                style={{ cursor: "pointer", opacity: reachable || isCurrent ? 1 : 0.7 }}
              >
                <circle r={isSelected ? 18 : 14} fill="var(--bg-raise2)" stroke={isCurrent ? "var(--accent)" : "var(--accent-soft)"} strokeWidth={isCurrent ? 4 : 2} />
                {isCurrent && <text y="5" textAnchor="middle" fill="var(--accent)" fontSize="15">◆</text>}
                <text y="-25" textAnchor="middle" fill="var(--text)" fontSize="14" fontWeight="700">
                  {region.displayName}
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
          <h3>{selected.displayName}</h3>
          <div className="dim">{g.template(selected.description)}</div>

          <div style={{ marginTop: 10 }}>
            <strong style={{ fontSize: "0.82em" }}>Known activity types</strong>
            <div style={{ marginTop: 6, display: "flex", flexWrap: "wrap", gap: 6 }}>
              {availableTypes.length > 0
                ? availableTypes.map((type) => <span key={type} className="cat-tag">{type}</span>)
                : <span className="hint">No known actions here yet.</span>}
            </div>
          </div>

          {selected.id === loop.currentRegionId && <div className="you" style={{ marginTop: 10 }}>◆ YOU ARE HERE</div>}
          {selected.id !== loop.currentRegionId && !selectedUnlocked && (
            <div className="hint" style={{ marginTop: 10 }}>
              Known location, but the route is not currently passable. {selected.unlockHint ?? "You need another way in."}
            </div>
          )}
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
