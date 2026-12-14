import { useId, useState, type ReactNode } from "react";
import { game } from "../gameInstance";
import { MapProtagonist } from "../Sprite";
import { MapViewport } from "./MapViewport";
import "./bellhollowMap.css";

const WIDTH = 1152;
const HEIGHT = 768;

export function MapLayer({ href, landmark }: { href: string; landmark?: string }) {
  return <image href={href} width={WIDTH} height={HEIGHT} className="pixel-art" data-map-art={landmark} />;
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
  viewportLabel: string;
  stopGroup: string;
  stops: readonly MapStop[];
  discoveries: ReadonlyMap<string, string>;
  gender: "boy" | "girl";
  totalLoops: number;
  hero: { x: number; y: number };
  children: ReactNode;
}

export function LocationMap({ title, viewportLabel, stopGroup, stops, discoveries, gender, totalLoops, hero, children }: Props) {
  const g = game();
  const heading = useId();
  const [selectedId, setSelected] = useState(stops[0]?.id);
  const known = stops.filter((stop) => !stop.poi || discoveries.has(stop.poi));
  const selected = known.find((stop) => stop.id === selectedId) ?? known[0];
  if (!selected) return null;
  const hint = selected.poi && discoveries.get(selected.poi);
  const visibleActions = new Map(g.visibleActions().map((action) => [action.id, action]));
  const links = (selected.actions ?? []).flatMap((id) => {
    const action = visibleActions.get(id);
    return action ? [action] : [];
  });

  return (
    <section className="card bellhollow-map" aria-labelledby={heading}>
      <h3 id={heading}>{title}</h3>
      <p className="dim">Choose a place to see what you know and jump to its actions. Browsing takes no time.</p>
      <div className="bellhollow-map-layout">
        <div className="bellhollow-map-art">
          <MapViewport label={viewportLabel} width={WIDTH} height={HEIGHT} center={{ x: selected.x / WIDTH, y: selected.y / HEIGHT }}>
            <svg viewBox={"0 0 " + WIDTH + " " + HEIGHT} aria-hidden="true" shapeRendering="crispEdges">
              {children}
              <ellipse cx={hero.x + 16} cy={hero.y + 31} rx="12" ry="4" fill="#24291f" opacity=".6" />
              <MapProtagonist {...hero} gender={gender} totalLoops={totalLoops} />
            </svg>
            {known.map((stop, index) => (
              <button
                key={stop.id}
                type="button"
                className="bellhollow-map-pin"
                aria-label={"Select " + stop.name + " on map"}
                aria-pressed={selected.id === stop.id}
                onClick={() => setSelected(stop.id)}
                style={{ left: (stop.x / WIDTH) * 100 + "%", top: (stop.y / HEIGHT) * 100 + "%" }}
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
                      row.focus({ preventScroll: true });
                      row.scrollIntoView({ block: "center" });
                    }}>{g.template(action.displayName)}</a>
                  </li>
                ))}
              </ul>
            ) : !hint && <p>No known actions for this stop right now.</p>}
          </div>
        </div>
      </div>
    </section>
  );
}
