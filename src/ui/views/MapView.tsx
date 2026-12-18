import { useEffect, useRef, useState } from "react";
import { game, useGameRev } from "../gameInstance";
import { campWatchForecast } from "../../engine/campWatch";
import { campRouteAdvisory, orchardAfterTheRaid } from "../worldIntel";
import { findKnownRoute } from "../knownRoute";
import { MapViewport } from "../maps/MapViewport";
import towerExterior from "../art/tower/tower-exterior.png";
import { ActOneOverviewArt } from "../maps/ActOneOverviewArt";
import { actOneOverviewHitRadius, actOneOverviewPins, actOneTrailBend, actOneTrailPoints, atlasTrailPath, atlasTrailProgress } from "../maps/actOneOverviewLayout";
import "./actOneOverview.css";
import { fmtLoopTime } from "../../engine/num";
import { allConditionsMet } from "../../engine/conditions";
import { regionKnown, regionUnlocked } from "../../engine/LoopManager";
import { resolveTravelEdgeTime, travelSpeedMultiplier } from "../../engine/modifiers";
import {
  resolveActionSemantics,
  type ActionDef,
  type ActionMethod,
  type TravelEdge,
} from "../../model/content";

interface Point { x: number; y: number }

import atlas from "../maps/routeAtlas.json";


const ACTION_TYPE_ORDER = [
  "Explore", "Search", "Gather", "Hunt", "Combat", "Craft", "Study", "Train",
  "Social", "Stealth", "Travel", "Rest", "Consume", "Treat", "Utility",
];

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

function actionTypes(action: ActionDef, visibleMethods: ActionMethod[]): string[] {
  if (visibleMethods.length === 0) return [resolveActionSemantics(action).category];
  return [...new Set(visibleMethods.map((method) => resolveActionSemantics(action, method).category))];
}

export function MapView({ initialRegionId, onOpenJournal }: { initialRegionId?: string; onOpenJournal?: () => void } = {}) {
  useGameRev();
  const g = game();
  const loop = g.state.loop;
  const busy = loop.activeTask !== null;
  const forcedAction = g.forcedAction();
  const travelBlockedByForcedAction = forcedAction !== null;
  const localTravelSpeed = travelSpeedMultiplier(g.state, g.content, loop.currentRegionId);

  const regions = Object.values(g.content.regions).filter((region) =>
    regionKnown(g.state, g.content, region.id)
  );

  const illustrated = Object.prototype.hasOwnProperty.call(actOneOverviewPins, loop.currentRegionId);
  const positions: Record<string, Point> = {};
  regions.forEach((region, index) => {
    positions[region.id] = (illustrated ? actOneOverviewPins[region.id] : undefined) ?? region.mapPosition ?? fallbackPoint(index);
  });

  const overviewPoints = illustrated ? Object.values(positions) : [];
  const towerPoint = positions.wizard_tower_outer;
  const [selectedId, setSelectedId] = useState(initialRegionId ?? loop.currentRegionId);
  const focusRouteDetails = useRef(initialRegionId !== undefined);
  const routeDetailsHeading = useRef<HTMLHeadingElement>(null);

  useEffect(() => {
    if (!focusRouteDetails.current) return;
    focusRouteDetails.current = false;
    routeDetailsHeading.current?.focus();
  }, [selectedId]);
  const current = g.content.regions[loop.currentRegionId];
  const selected = regions.find((region) => region.id === selectedId) ?? current;
  const selectedPoint = selected ? positions[selected.id] : undefined;
  const selectedUnlocked = selected ? regionUnlocked(g.state, g.content, selected.id) : false;
  const selectedEdge = selected && current?.travelEdges.find((edge) => edge.toRegionId === selected.id);
  const selectedRoute = selectedEdge
    ? resolveTravelEdgeTime(g.state, g.content, selectedEdge, loop.currentRegionId)
    : null;
  const selectedEff = selectedRoute?.effectiveTimeSec ?? 0;
  const arrivalWarning = selected ? g.arrivalWarning(selected.id) : null;
  const patrolAdvisory = selected ? campRouteAdvisory(g, selected.id) : null;
  const watch = selected?.id === "bandit_camp" ? campWatchForecast(g.state) : null;
  const inkcap = selected?.id === "amulet_hollow" && g.state.persistent.journal.topics.includes("topic_silver_gill_inkcap");
  const mappedRoute = selected && selectedUnlocked && !selectedEdge && selected.id !== loop.currentRegionId
    ? findKnownRoute(g.state, g.content, selected.id)
    : [];
  const nextLeg = mappedRoute[0] ? g.content.regions[mappedRoute[0]] : undefined;
  const familiarRoute = illustrated && selected && !selectedEdge ? g.familiarTravelTo(selected.id) : null;
  const itinerary = familiarRoute && selected ? [loop.currentRegionId, ...familiarRoute.viaRegionIds, selected.id] : [];
  const itineraryEdges = new Set(itinerary.slice(1).map((id, i) => [itinerary[i], id].sort().join("::")));
  const itineraryWarnings = itinerary.slice(1).flatMap((id) => {
    const warning = g.arrivalWarning(id) ?? campRouteAdvisory(g, id);
    return warning ? [`${g.content.regions[id].displayName}: ${warning}`] : [];
  });
  const selectedExertion = selectedEdge ? resolveActionSemantics(selectedEdge).exertion : null;
  const selectedAdvisory =
    selectedEdge && selectedExertion
      ? g.survivalAdvisory(selectedExertion, selectedEff)
      : null;

  useEffect(() => {
    if (
      busy ||
      !selected ||
      selected.id === loop.currentRegionId ||
      !selectedUnlocked ||
      !selectedEdge
    ) {
      return;
    }
    g.discloseSurvivalForRenderedTravel(selected.id);
  }, [
    g,
    busy,
    selected,
    selectedEdge,
    selectedUnlocked,
    loop.currentRegionId,
  ]);

  const edges: { from: string; to: string; edge: TravelEdge }[] = [];
  const seen = new Set<string>();
  for (const region of regions) {
    for (const edge of region.travelEdges) {
      if (!positions[edge.toRegionId]) continue;
      const key = [region.id, edge.toRegionId].sort().join("::");
      if (seen.has(key)) continue;
      seen.add(key);
      edges.push({ from: region.id, to: edge.toRegionId, edge });
    }
  }

  const knownActions = selected
    ? Object.values(g.content.actions).filter((action) => {
        if (action.regionId !== selected.id) return false;
        if (!allConditionsMet(g.state, g.content, action.visibleIf)) return false;
        if (action.hidden && !loop.unlockedActions.includes(action.id) && !g.tierUnlocksAction(action.id)) return false;
        return true;
      })
    : [];
  const knownSurvivalSources = [
    ...new Set(
      knownActions.flatMap((action) =>
        action.methods
          .filter(
            (method) =>
              method.discoveredIf === undefined ||
              allConditionsMet(g.state, g.content, method.discoveredIf)
          )
          .flatMap((method) =>
          (method.grants ?? []).flatMap((grant) => {
            if (grant.type !== "resource") return [];
            const resource = g.content.resources[grant.resourceId];
            const survival = resource?.survival;
            if (!survival) return [];
            const kind = survival.need === "hydration" ? "water" : "food";
            return [`Known ${kind} source — ${action.displayName}`];
          })
        )
      )
    ),
  ];

  const availableTypes = [
    ...new Set(
      knownActions.flatMap((action) => {
        const visibleMethods = action.methods.filter((method) => g.methodAvailable(method));
        for (const method of g.shownLockedMethods(action)) {
          if (!visibleMethods.includes(method)) visibleMethods.push(method);
        }
        return actionTypes(action, visibleMethods);
      })
    ),
  ].sort((a, b) => ACTION_TYPE_ORDER.indexOf(a) - ACTION_TYPE_ORDER.indexOf(b));

  let travelDot: Point | null = null;
  let travelPercent = 0;
  let travelRemaining = 0;
  if (loop.activeTask?.kind === "travel") {
    const from = positions[loop.currentRegionId];
    const to = positions[loop.activeTask.id];
    if (from && to && loop.activeTask.totalLoopSec > 0) {
      travelPercent = Math.max(0, Math.min(1, 1 - loop.activeTask.remainingLoopSec / loop.activeTask.totalLoopSec));
      travelRemaining = Math.max(0, loop.activeTask.remainingLoopSec);
      const bend = illustrated ? actOneTrailBend(loop.currentRegionId, loop.activeTask.id) : undefined;
      const points = illustrated ? actOneTrailPoints(loop.currentRegionId, loop.activeTask.id, from, to) : undefined;
      travelDot = points ? atlasTrailProgress(points, travelPercent)
        : pointOnQuadratic(from, bend ?? curveControl(from, to), to, travelPercent);
    }
  }

  const overviewPaths = illustrated ? edges.flatMap(({ from, to }) => {
    const points = actOneTrailPoints(from, to, positions[from], positions[to]);
    return points ? [atlasTrailPath(points)] : [];
  }) : [];

  return (
    <div className="view">
      <h2 className="screen-title">Routes</h2>
      <p className="dim">
        Your map only contains places you actually know about. Journeys teach you the terrain you travel. Leaving {current?.displayName ?? "this area"} is currently{" "}
        <strong>{localTravelSpeed.toFixed(2)}×</strong> faster from route familiarity.
      </p>

      <MapViewport
        label="World route map"
        pinchZoom={illustrated}
        width={atlas.width}
        height={atlas.height}
        center={selectedPoint && { x: (selectedPoint.x - atlas.x) / atlas.width, y: (selectedPoint.y - atlas.y) / atlas.height }}
      >
        <svg className={illustrated ? "act-one-overview" : undefined} viewBox={`${atlas.x} ${atlas.y} ${atlas.width} ${atlas.height}`} aria-label="Known places and paths">
          <defs>
            <pattern id="map-grid" width="64" height="64" patternUnits="userSpaceOnUse">
              <path d="M 64 0 L 0 0 0 64" fill="none" stroke="currentColor" strokeWidth="1" opacity="0.055" />
              <circle cx="32" cy="32" r="1" fill="currentColor" opacity="0.09" />
            </pattern>
          </defs>
          <rect x={atlas.x} y={atlas.y} width={atlas.width} height={atlas.height} fill="url(#map-grid)" />

          {illustrated && <ActOneOverviewArt knownRegionIds={regions.map(region => region.id)} positions={positions} paths={overviewPaths} state={g.state} content={g.content} />}
          {towerPoint && !illustrated && (
            <image href={towerExterior} x={towerPoint.x + 54} y={towerPoint.y + 6}
              width="90" height="60" className="pixel-art" data-map-art="tower" aria-hidden="true" pointerEvents="none" />
          )}

          <g className={illustrated ? "overview-routes" : undefined}>
          {edges.map((edge) => {
            const a = positions[edge.from];
            const b = positions[edge.to];
            const bend = illustrated ? actOneTrailBend(edge.from, edge.to) : undefined;
            const c = bend ?? curveControl(a, b);
            const points = illustrated ? actOneTrailPoints(edge.from, edge.to, a, b) : undefined;
            const routePath = points ? atlasTrailPath(points) : `M ${a.x} ${a.y} Q ${c.x} ${c.y} ${b.x} ${b.y}`;
            const mid = points ? atlasTrailProgress(points, .5) : pointOnQuadratic(a, c, b, .5);
            const edgeSpeed = travelSpeedMultiplier(g.state, g.content, edge.from);
            const routeTime = resolveTravelEdgeTime(g.state, g.content, edge.edge, edge.from);
            const effective = routeTime.effectiveTimeSec;
            const onSelectedLeg = selectedEdge && (edge.from === selected?.id || edge.to === selected?.id) &&
              (edge.from === loop.currentRegionId || edge.to === loop.currentRegionId);
            const onItinerary = onSelectedLeg || itineraryEdges.has([edge.from, edge.to].sort().join("::"));
            return (
              <g key={`${edge.from}-${edge.to}`} data-on-itinerary={Boolean(onItinerary)} data-overview-drawn={Boolean(points)}>
                <path className="overview-trail-base" d={routePath} fill="none" stroke="var(--border)" strokeWidth="5" strokeLinecap="round" />
                <path className="overview-trail-line" d={routePath} fill="none" stroke="var(--accent-soft)" strokeWidth="1.5" strokeDasharray="7 8" opacity="0.75" />
                {(!illustrated || onSelectedLeg) && <text className="overview-trail-label" x={mid.x} y={mid.y - 8} textAnchor="middle" fill="var(--text-dim)" fontSize="13">
                  {fmtLoopTime(effective)} · {edgeSpeed.toFixed(2)}×
                </text>}
                {routeTime.activeLabel && (!illustrated || onSelectedLeg) && (
                  <text x={mid.x} y={mid.y + 10} textAnchor="middle" fill="var(--accent)" fontSize="12">
                    {routeTime.activeLabel}
                  </text>
                )}
              </g>
            );
          })}
          </g>

          {regions.map((region) => {
            const p = positions[region.id];
            const reachable = regionUnlocked(g.state, g.content, region.id);
            const isCurrent = region.id === loop.currentRegionId && loop.activeTask?.kind !== "travel";
            const isSelected = selected?.id === region.id;
            const isMarked = g.isRouteMarked(region.id);
            return (
              <g
                key={region.id}
                className="map-region-node"
                transform={`translate(${p.x} ${p.y})`}
                onClick={() => setSelectedId(region.id)}
                onPointerUp={(event) => {
                  // In-map gestures capture their pointers on the viewport. A plain tap
                  // stays on this SVG node, including WebViews which omit a synthesized click.
                  if (illustrated && event.pointerType === "touch" && event.isPrimary) setSelectedId(region.id);
                }}
                onKeyDown={(event) => {
                  if (event.key !== "Enter" && event.key !== " ") return;
                  event.preventDefault();
                  setSelectedId(region.id);
                }}
                role="button"
                tabIndex={0}
                aria-pressed={isSelected}
                aria-label={`${region.displayName}${isCurrent ? ", current location" : ""}${!reachable && !isCurrent ? ", route unavailable" : ""}${isMarked ? ", marked on your map" : ""}`}
                style={{ cursor: "pointer", opacity: reachable || isCurrent ? 1 : 0.7 }}
              >
                {illustrated ? <circle className="map-hit-target" r={actOneOverviewHitRadius(p, overviewPoints)} /> : <circle className="map-hit-target" r="56" />}
                <circle
                  className="map-region-marker"
                  r={isSelected ? 21 : 16}
                  fill="var(--bg-raise2)"
                  stroke={isCurrent ? "var(--accent)" : "var(--accent-soft)"}
                  strokeWidth={isCurrent ? 4 : 2}
                />
                {isCurrent && <text className={illustrated ? "overview-current-mark" : undefined} y="5" textAnchor="middle" fill="var(--accent)" fontSize="15">◆</text>}
                {isMarked && <text x="21" y="-8" fill="var(--accent)" fontSize="21" fontWeight="700" aria-hidden="true">★</text>}
                {!reachable && !isCurrent && <text y="5" textAnchor="middle" fill="var(--text-dim)" fontSize="14">×</text>}
                <text
                  className="map-region-label"
                  x={illustrated && p.x > 965 ? -21 : undefined}
                  y={illustrated ? (["wizard_tower_outer", "wizard_tower_inner", "ridge_beacon", "old_mill"].includes(region.id) ? 40 : -36)
                    : region.id === "wizard_tower_outer" ? 34 : -25}
                  textAnchor={illustrated && p.x > 965 ? "end" : "middle"}
                  fill="var(--text)"
                  fontSize="14"
                  fontWeight="700"
                >{region.displayName}</text>
              </g>
            );
          })}

          {travelDot && (
            <g transform={`translate(${travelDot.x} ${travelDot.y})`} pointerEvents="none">
              <circle r="18" fill="var(--bg)" stroke="var(--accent)" strokeWidth="3" />
              <text y="5" textAnchor="middle" fill="var(--accent)" fontSize="16">◆</text>
              <text y="34" textAnchor="middle" fill="var(--text)" fontSize="13" fontWeight="700">{Math.round(travelPercent * 100)}%</text>
            </g>
          )}
        </svg>
      </MapViewport>

      {regions.length > 1 && (
        <label className={`known-destinations${illustrated ? " act-one-destination" : ""}`}>
          <span>Known destinations</span>
          <select value={selected?.id ?? ""} onChange={(event) => setSelectedId(event.target.value)}>
            {regions.map((region) => <option key={region.id} value={region.id}>{region.displayName}</option>)}
          </select>
        </label>
      )}

      {loop.activeTask?.kind === "travel" && (
        <div className="card" style={{ marginTop: 12 }}>
          <strong>{loop.activeTask.label}</strong>
          <div className="dim" style={{ marginTop: 4 }}>{Math.round(travelPercent * 100)}% complete · {fmtLoopTime(travelRemaining)} remaining</div>
        </div>
      )}

      {selected && (
        <div className="card" style={{ marginTop: 12 }}>
          <h3 tabIndex={-1} ref={routeDetailsHeading}>{selected.displayName}</h3>
          <div className="dim">{g.template(orchardAfterTheRaid(g, selected.id) ?? selected.description)}</div>

          {g.canMarkRoute(selected.id) && <button type="button" className="small" onClick={() => g.toggleRouteMark(selected.id)}>
            {g.isRouteMarked(selected.id) ? "Remove map mark" : "Mark this place on your map"}
          </button>}

          {watch && <p className="hint">{watch} The gap applies to the supply tent only.</p>}
          {inkcap && (
            <div className="known-here">
              <strong>Silver-gill inkcap patch</strong>
              <div className="dim">Sheltered side of the fallen birch.</div>
              {onOpenJournal && <button type="button" className="small" onClick={onOpenJournal}>Read the inkcap note in Journal</button>}
            </div>
          )}

          {knownSurvivalSources.length > 0 && (
            <div className="known-here" aria-label="Known local preparation">
              <strong>Known here</strong>
              {knownSurvivalSources.map((source) => (
                <div className="known-here-row" key={source}>{source}</div>
              ))}
            </div>
          )}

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
            <div className="route-execute" style={{ marginTop: 10 }}>
              <div className="method-outcome">
                {(loop.hydrationDisclosed || loop.satietyDisclosed) && selectedExertion && (
                  <span className="exertion-tag">
                    {selectedExertion === "None" ? "No exertion" : `${selectedExertion} exertion`}
                  </span>
                )}
                {selectedAdvisory && (
                  <span className="survival-advisory">⚠ {selectedAdvisory}</span>
                )}
              </div>
              {(arrivalWarning || patrolAdvisory) && (
                <div id="arrival-danger-warning" className="health-risk-tag">
                  {arrivalWarning && <div>⚠ Known danger — {arrivalWarning}</div>}
                  {patrolAdvisory && <div>{patrolAdvisory}</div>}
                </div>
              )}
              <button
                aria-describedby={arrivalWarning || patrolAdvisory ? "arrival-danger-warning" : undefined}
                disabled={busy || travelBlockedByForcedAction}
                title={
                  travelBlockedByForcedAction
                    ? `Resolve ${g.template(forcedAction!.displayName)} before leaving.`
                    : undefined
                }
                onClick={() => g.travelTo(selected.id)}
              >
                Travel · {fmtLoopTime(selectedEff)}
              </button>
              {travelBlockedByForcedAction && (
                <div className="hint">
                  Resolve {g.template(forcedAction!.displayName)} before leaving.
                </div>
              )}
              {(localTravelSpeed > 1.0005 || selectedRoute?.activeLabel) && (
                <div className="route-knowledge" aria-label="Why this route is faster">
                  {localTravelSpeed > 1.0005 && (
                    <span>Familiar route · {localTravelSpeed.toFixed(2)}×</span>
                  )}
                  {selectedRoute?.activeLabel && <span>{selectedRoute.activeLabel}</span>}
                </div>
              )}
            </div>
          )}
          {selected.id !== loop.currentRegionId && selectedUnlocked && !selectedEdge && (
            <div className="route-execute" style={{ marginTop: 8 }}>
              {familiarRoute ? (
                <>
                  <p className="act-one-itinerary" id="familiar-route-details">
                    <strong>Familiar journey:</strong> {itinerary.map(id => g.content.regions[id].displayName).join(" → ")}.
                    You walk each leg. A blocked path or encounter can stop you along the way.
                  </p>
                  {itineraryWarnings.length > 0 && <ul className="health-risk-tag" aria-label="Known journey warnings">
                    {itineraryWarnings.map(warning => <li key={warning}>{warning}</li>)}
                  </ul>}
                  <button type="button" aria-describedby="familiar-route-details" disabled={busy || travelBlockedByForcedAction}
                    onClick={() => g.travelTo(selected.id)}>
                    Travel to {selected.displayName} · {fmtLoopTime(familiarRoute.effectiveTimeSec)}
                  </button>
                  {travelBlockedByForcedAction && <div className="hint">Resolve {g.template(forcedAction!.displayName)} before leaving.</div>}
                </>
              ) : nextLeg ? (
                <>
                  <div className="hint">
                    Known route: {mappedRoute.map((id) => g.content.regions[id].displayName).join(" → ")}.
                    Take one leg at a time.
                  </div>
                  {illustrated && (g.regionVisitCount(loop.currentRegionId) < 3 || g.regionVisitCount(selected.id) < 3) && (
                    <p className="dim act-one-itinerary">After three arrivals at both ends, you can walk the whole route in one go.
                      {" "}{current?.displayName}: {Math.min(g.regionVisitCount(loop.currentRegionId), 3)}/3.
                      {" "}{selected.displayName}: {Math.min(g.regionVisitCount(selected.id), 3)}/3.
                    </p>
                  )}
                  <button className="small" type="button" onClick={() => {
                    focusRouteDetails.current = true;
                    setSelectedId(nextLeg.id);
                  }}>
                    Show first leg to {nextLeg.displayName}
                  </button>
                </>
              ) : <div className="hint">No known passable route from {current?.displayName}.</div>}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
