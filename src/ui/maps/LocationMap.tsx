import { focusWorldTask } from "../focusWorldTask";
import { useId, useState, type ReactNode } from "react";
import { game } from "../gameInstance";
import { MapProtagonist } from "../Sprite";
import { MapLighting, mapLighting, type MapLight } from "./MapLighting";
import { MapViewport } from "./MapViewport";
import "./bellhollowMap.css";

export const LOCATION_MAP_WIDTH = 1152;
export const LOCATION_MAP_HEIGHT = 768;

export function MapLayer({ href, landmark, layer }: { href: string; landmark?: string; layer?: string }) {
  return <image href={href} width={LOCATION_MAP_WIDTH} height={LOCATION_MAP_HEIGHT} className="pixel-art" data-map-art={landmark} data-map-layer={layer} />;
}

export interface MapStop {
  id: string;
  name: string;
  x: number;
  y: number;
  poi?: string;
  actions?: readonly string[];
}

interface Props {
  title: string;
  hidden?: boolean;
  viewportLabel: string;
  description?: string;
  stopGroup: string;
  stops: readonly MapStop[];
  discoveries: ReadonlyMap<string, string>;
  stopNotes?: Readonly<Record<string, string>>;
  hero: { x: number; y: number };
  heroScale?: number;
  width?: number;
  height?: number;
  lights?: readonly (MapLight & { poi?: string })[];
  children: ReactNode;
}

export function LocationMap({ title, hidden, viewportLabel, description, stopGroup, stops, discoveries, stopNotes, hero, heroScale = .55, width = LOCATION_MAP_WIDTH, height = LOCATION_MAP_HEIGHT, lights = [], children }: Props) {
  const g = game();
  const heading = useId();
  const { loop } = g.state;
  const light = mapLighting(g.state.flags.wore_amulet_once ? loop.inLoopClockSec : 0);
  const [selectedId, setSelected] = useState(stops[0]?.id);
  const known = stops.filter((stop) => !stop.poi || discoveries.has(stop.poi));
  const selected = known.find((stop) => stop.id === selectedId) ?? known[0];
  if (!selected) return null;
  const hint = selected.poi && discoveries.get(selected.poi);
  const note = stopNotes?.[selected.id];
  const visibleActions = new Map(g.visibleActions().map((action) => [action.id, action]));
  const links = (selected.actions ?? []).flatMap((id) => {
    const action = visibleActions.get(id);
    return action ? [action] : [];
  });

  return (
    <section className="card bellhollow-map" aria-labelledby={heading} hidden={hidden}>
      <div className="location-map-heading">
        <h3 id={heading}>{title}</h3>
        <span className="res-chip" data-map-phase={light.phase.toLowerCase()}>{light.phase}</span>
      </div>
      <p className="dim">{description ?? "Choose a place to see what you know and jump to its actions. Browsing takes no time."}</p>
      <div className="bellhollow-map-layout">
        <div className="bellhollow-map-art">
          <MapViewport label={viewportLabel} width={width} height={height} center={{ x: selected.x / width, y: selected.y / height }}>
            <svg viewBox={`0 0 ${width} ${height}`} aria-hidden="true" shapeRendering="crispEdges">
              {children}
              {!hidden && <MapProtagonist x={hero.x + 16} y={hero.y + 31} scale={heroScale} />}
              <MapLighting light={light} lights={lights.filter(({ poi }) => !poi || discoveries.has(poi))} width={width} height={height} />
            </svg>
            {known.map((stop, index) => (
              <button
                key={stop.id}
                type="button"
                className="bellhollow-map-pin"
                aria-label={"Select " + stop.name + " on map"}
                aria-pressed={selected.id === stop.id}
                onClick={() => setSelected(stop.id)}
                style={{ left: (stop.x / width) * 100 + "%", top: (stop.y / height) * 100 + "%" }}
              >
                <span aria-hidden="true">{index + 1}</span>
              </button>
            ))}
          </MapViewport>
        </div>
        <div>
          <div className="bellhollow-map-stops" role="group" aria-label={stopGroup}>
            {known.map((stop, index) => (
              <button key={stop.id} type="button" aria-pressed={selected.id === stop.id} onClick={() => setSelected(stop.id)}>
                <span aria-hidden="true">{index + 1}. </span>{stop.name}
              </button>
            ))}
          </div>
          <div className="bellhollow-map-details" aria-live="polite">
            <strong>{selected.name}</strong>
            {hint && <p>{g.template(hint)}</p>}
            {note && <p>{g.template(note)}</p>}
            {links.length > 0 ? (
              <ul>
                {links.map((action) => (
                  <li key={action.id}>
                    <a href={"#world-action-" + action.id} onClick={(event) => {
                      const sequence = g.compoundActionPlans().find(({ preparationId, finishId }) =>
                        action.id === preparationId || action.id === finishId);
                      const row = document.getElementById("world-action-" + action.id)
                        ?? (sequence && document.getElementById("world-sequence-" + sequence.id));
                      if (!row) return;
                      event.preventDefault();
                      focusWorldTask(row);
                    }}>{g.template(action.displayName)}</a>
                  </li>
                ))}
              </ul>
            ) : !hint && !note && <p>No known actions for this stop right now.</p>}
          </div>
        </div>
      </div>
    </section>
  );
}
