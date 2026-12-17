import { focusWorldTask } from "../focusWorldTask";
import { useId, useState } from "react";
import { loopStateValue } from "../../engine/deadlines";
import towerExterior from "../art/tower/tower-exterior.png";
import study from "../art/tower/vane-study.png";
import chamber from "../art/tower/ritual-chamber.png";
import vane from "../art/tower/vane-standing.png";
import { MapProtagonist } from "../Sprite";
import wrenProne from "../art/tower/wren-prone.png";
import kestrelProne from "../art/tower/kestrel-prone.png";
import { game } from "../gameInstance";
import { MapLighting, mapLighting } from "./MapLighting";
import { AreaMap } from "./AreaMap";
import { MapViewport } from "./MapViewport";
import "./towerMap.css";

const approachId = "wizard_tower_outer";
const chamberId = "wizard_tower_inner";
const artWidth = 1536;
const artHeight = 1024;
const captiveArt = { boy: kestrelProne, girl: wrenProne };

const studyActions = new Set([
  "act_read_candidate_screening",
  "act_read_vane_authorization",
  "act_read_soulscape_authorization",
  "act_calibrate_soulscape_terminal",
  "act_run_scale_calculation",
  "act_vane_master_folios",
  "act_shape_soulscape_slate",
  "act_fit_soulscape_witness",
  "act_compare_soulscape_returns",
  "act_braid_soulscape_theory",
  "act_rebuild_soulscape",
]);

// The glyphs share the art's coordinate system so they stay pinned to the
// masonry or floor at every zoom level.
const glyphs = [
  "M-13 8H13M-8 8V-6l8-8 8 8V8M0-14V-3",
  "M-11-11H0l11 11L0 11H-11M0-11V11M-11 0H4",
  "M0-15V15M-11-6L0 1 11-6M-12 8L0 15l12-7",
];

function GateMark({ x, y, reverse = false }: { x: number; y: number; reverse?: boolean }) {
  return (
    <g transform={"translate(" + x + " " + y + ")"}>
      <path d="M-51 27h102m-88 8h74M-46-28h92" strokeWidth="2" />
      {glyphs.map((d, i) => (
        <path key={d} d={d} transform={"translate(" + (i - 1) * 36 * (reverse ? -1 : 1) + " 0)"} />
      ))}
    </g>
  );
}

function TowerApproach() {
  const [grounds, setGrounds] = useState(false);
  return <>
    <div className="tower-room-select" role="group" aria-label="Tower approach">
      <button type="button" aria-pressed={!grounds} onClick={() => setGrounds(false)}>Gate</button>
      <button type="button" aria-pressed={grounds} onClick={() => setGrounds(true)}>Grounds</button>
    </div>
    {grounds ? <AreaMap /> : <GateView />}
  </>;
}

function GateView() {
  const { loop } = game().state;
  const heading = useId();
  const sky = useId();
  const light = mapLighting(loop.inLoopClockSec);
  const gateOpen = loop.worldState.gate_open === true;
  return (
    <section className="card tower-view" aria-labelledby={heading}>
      <div className="tower-map-heading">
        <h3 id={heading}>Tower base</h3>
        <span className="res-chip">{light.phase}</span>
      </div>
      <p className="dim" aria-live="polite">{gateOpen
        ? "The glyphs have dimmed. The gate is unsealed."
        : "Blue strokes are cut into the stone beside the gate."}</p>
      <MapViewport label="Tower base map" width={1120} height={720} center={{ x: .5, y: .8 }}>
        <svg viewBox="208 408 1120 720" aria-hidden="true">
          <defs>
            <linearGradient id={sky} x2="0" y2="1">
              <stop stopColor="#273239" />
              <stop offset=".69" stopColor="#4b5144" />
              <stop offset="1" stopColor="#292c25" />
            </linearGradient>
          </defs>
          <rect x="208" y="408" width="1120" height="720" fill={"url(#" + sky + ")"} />
          <path d="M208 875l255-49 540 20 325-28v310H208z" fill="#343830" />
          <path d="m600 928 315 6 138 194H468z" fill="#504b40" />
          <path d="m584 1019 318-9 9 8-333 15zm-102 78 537-24 7 7-542 28z" fill="#595446" />
          <image href={towerExterior} width={artWidth} height={artHeight} className="pixel-art" data-map-art="tower-base" />
          <MapProtagonist x={767} y={1100} scale={1.7} />
          <MapLighting light={light} lights={[]} width={artWidth} height={1128} />
          <g className="tower-glyphs" data-map-layer="outer-glyphs" data-glow={gateOpen ? "dim" : "active"} strokeWidth="4">
            <GateMark x={533} y={776} />
            <GateMark x={1004} y={776} reverse />
          </g>
        </svg>
      </MapViewport>
    </section>
  );
}

const runeStations = [
  [768, 285], [1037, 315], [1210, 404], [1289, 545], [1212, 696], [1036, 778],
  [768, 809], [497, 778], [325, 696], [247, 545], [326, 404], [497, 315],
];

function RitualGlyphs({ state, wardOpen }: { state: string | null; wardOpen: boolean }) {
  const floor = useId();
  return (
    <g fill="none" strokeLinejoin="round" strokeLinecap="square">
      <defs>
        <mask id={floor} x="0" y="0" width={artWidth} height={artHeight} maskUnits="userSpaceOnUse">
          <rect width={artWidth} height={artHeight} fill="white" />
          <rect x="547" y="444" width="441" height="176" rx="15" fill="black" />
        </mask>
      </defs>
      <g className="tower-glyphs" data-map-layer="ritual-glyphs" mask={"url(#" + floor + ")"}
        data-glow={state === "prevented" ? "off" : state === "coupled" ? "dim" : "active"}>
        {[0, 1, 2, 3, 4, 5, 6].map((ring) => (
          <ellipse key={ring} cx="768" cy="548" rx={246 + ring * 49} ry={115 + ring * 26}
            strokeWidth={ring % 2 ? 2 : 4} strokeDasharray={ring % 2 ? "4 10" : "77 13 12 13"}
            className={ring % 2 ? "tower-glyph-phase" : undefined} />
        ))}
        {runeStations.map(([x, y], i) => (
          <path key={x + "/" + y} d={glyphs[i % glyphs.length]}
            transform={"translate(" + x + " " + y + ") scale(1.7 1.1)"} strokeWidth="4" />
        ))}
      </g>
      <path className="tower-glyphs tower-glyph-phase" data-map-layer="vane-ward"
        data-glow={!wardOpen && state === "unresolved" ? "active" : "off"}
        d="m1034 665 27-10 23 4 16-22 25 1 20-13m-61 34-1-25 13-11m-13 11-14-11"
        strokeWidth="5" />
    </g>
  );
}

function TowerCaptive({ gender, alive }: { gender: "boy" | "girl"; alive: boolean }) {
  return (
    <g data-captive-state={alive ? "struggling" : "still"} data-captive-variant={gender}>
      <ellipse cx="768" cy="506" rx="118" ry="42" fill="#a86333" opacity=".38" />
      <image href={captiveArt[gender]} x="640" y="458" width="256" height="96"
        className={alive ? "pixel-art tower-captive-struggle" : "pixel-art"} />
      <path d="M743 474v64m69-63v62" stroke="#e5a56b" strokeWidth="4" fill="none" opacity={alive ? ".76" : ".42"} />
    </g>
  );
}

function TowerInterior() {
  const g = game();
  const heading = useId();
  const [showStudy, setShowStudy] = useState(false);
  const state = loopStateValue(g.state, g.content, "terminal_coupling");
  const rescued = state === "prevented";
  const alive = state !== "coupled";
  const gender = g.state.meta.protagonistGender === "girl" ? "boy" : "girl";
  const friend = g.friendName();
  const description = showStudy
    ? "A candle burns beside Vane’s notes and measuring instruments."
    : rescued ? "The pedestal is empty. The rings have gone dark."
    : alive ? friend + " strains against the amber bindings. Pale blue rings brighten around the pedestal."
    : friend + " lies still on the pedestal. The last blue strokes smolder.";
  const actions = g.visibleActions().filter(action => action.regionId === chamberId && studyActions.has(action.id) === showStudy);
  const stations = showStudy ? [
    { name: "Intake desk", x: 22, y: 52, ids: ["act_read_candidate_screening"] },
    { name: "Signed papers", x: 78, y: 54, ids: ["act_read_vane_authorization", "act_read_soulscape_authorization", "act_calibrate_soulscape_terminal"] },
    { name: "Worktable", x: 50, y: 47, ids: ["act_run_scale_calculation", "act_shape_soulscape_slate", "act_fit_soulscape_witness", "act_compare_soulscape_returns", "act_braid_soulscape_theory", "act_rebuild_soulscape"] },
    { name: "High shelf", x: 73, y: 19, ids: ["act_vane_master_folios"] },
  ] : [
    { name: "Outer rings", x: 25, y: 64, ids: ["act_study_ritual_rings", "act_trace_mana_flows", "act_calibrate_terminal_mark"] },
    { name: "Pedestal", x: 50, y: 40, ids: ["act_read_anchor_bindings", "act_fuse_the_proof"] },
    { name: "Vane", x: 76, y: 62, ids: ["act_observe_vane_ward", "act_release_vane_ward", "act_confront_wizard", "act_attack_vane"] },
  ];
  const [station, select] = useState("");
  const available = stations.filter(place => actions.some(action => place.ids.includes(action.id)));
  const selected = available.find(place => place.name === station);
  const links = selected ? actions.filter(action => selected.ids.includes(action.id)) : actions;

  return (
    <section className="card tower-view" aria-labelledby={heading}>
      <h3 id={heading}>Inside the tower</h3>
      <div className="tower-room-select" role="group" aria-label="Tower rooms">
        <button type="button" aria-pressed={!showStudy} onClick={() => setShowStudy(false)}>Ritual chamber</button>
        <button type="button" aria-pressed={showStudy} onClick={() => setShowStudy(true)}>Vane’s study</button>
      </div>
      <p className="dim" aria-live="polite">{description}</p>
      <MapViewport key={showStudy ? "study" : "ritual"} label={showStudy ? "Vane’s study map" : "Ritual chamber map"}
        width={artWidth} height={artHeight} center={{ x: (selected?.x ?? 50)/100, y: (selected?.y ?? 50)/100 }}>
        <svg viewBox="0 0 1536 1024" aria-hidden="true">
          {showStudy ? (
            <image href={study} width={artWidth} height={artHeight} className="pixel-art" data-map-art="vane-study" />
          ) : (
            <>
              <image href={chamber} width={artWidth} height={artHeight} className="pixel-art" data-map-art="ritual-chamber" />
              <RitualGlyphs state={state} wardOpen={g.state.loop.worldState.ward_released === true} />
              {!rescued && <TowerCaptive gender={gender} alive={alive} />}
              <ellipse cx="1090" cy="619" rx="38" ry="13" fill="#141717" opacity=".6" />
              <image href={vane} x="1034" y="424" width="112" height="196"
                className="pixel-art" data-map-character="vane" />
            </>
          )}
          <MapProtagonist x={showStudy ? 789 : 808} y={showStudy ? 828 : 903} scale={3.3} />
        </svg>
        {available.map((place, index) => <button key={place.name} type="button" className="bellhollow-map-pin"
          aria-label={"Select " + place.name + " on map"} aria-pressed={selected === place}
          style={{left: place.x + "%", top: place.y + "%"}} onClick={() => select(place.name)}>
          <span aria-hidden="true">{index+1}</span></button>)}
      </MapViewport>
      {available.length > 0 && <div className="bellhollow-map-stops" role="group" aria-label="Room landmarks">
        <button type="button" aria-pressed={!selected} onClick={() => select("")}>All tasks</button>
        {available.map((place,index) => <button key={place.name} type="button" aria-pressed={selected === place}
          onClick={() => select(place.name)}>{index+1}. {place.name}</button>)}
      </div>}
      {links.length > 0 && (
        <ul className="tower-study-actions">
          {links.map((action) => (
            <li key={action.id}>
              <a href={"#world-action-" + action.id} onClick={(event) => {
                const row = document.getElementById("world-action-" + action.id);
                if (!row) return;
                event.preventDefault();
                focusWorldTask(row);
              }}>{g.template(action.displayName)}</a>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}

export function TowerMap() {
  const g = game();
  const { loop } = g.state;
  if (loop.ended || g.forcedAction()) return null;
  if (loop.currentRegionId === approachId) return <TowerApproach key={loop.loopNumber} />;
  if (loop.currentRegionId === chamberId) return <TowerInterior key={loop.loopNumber} />;
  return null;
}
