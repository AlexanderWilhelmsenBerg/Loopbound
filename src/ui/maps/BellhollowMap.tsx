import { useId, useState } from "react";
import { revealedMilestones } from "../../engine/modifiers";
import { game } from "../gameInstance";
import { MapProtagonist } from "../Sprite";
import { BellhollowTerrain } from "./bellhollowArt";
import { MapViewport } from "./MapViewport";
import "./bellhollowMap.css";

const REGION_ID = "village_bellhollow";

const stops = [
  { id: "market", name: "Market square", x: 46, y: 62, actions: [
    "act_listen_gossip", "act_buy_travel_provisions", "act_ask_poll_about_charcoal", "act_deliver_orm_charcoal",
    "act_inspect_pike_storm_bell", "act_practice_watch_swordplay", "act_demonstrate_swordsmanship_to_serah",
    "act_learn_measure_and_recovery_from_serah", "act_learn_quiet_footwork_from_serah", "act_practice_quiet_footwork",
    "act_learn_listening_step_from_serah", "act_learn_tracking_from_toren", "act_learn_hunting_from_toren",
    "act_learn_field_dressing_from_toren", "act_trade_toren_boar_tusks",
    "act_learn_technique_swordsmanship", "act_learn_technique_tracking", "act_learn_technique_hunting", "act_practice_tracks_with_toren",
    "act_show_serah_current_form", "act_continue_sword_training_with_serah",
  ] },
  { id: "study", name: "Sema’s study hall", x: 99, y: 45, actions: [
    "act_ask_sema_about_archive", "act_show_sema_lanterncap", "act_deliver_sema_materials",
    "act_rare_magic_shelf", "act_read_magic_foundation_glyphs", "act_find_sema_reference_scrolls", "act_sema_reference_scrolls",
    "act_ask_sema_about_first_working", "act_show_sema_shrine_words", "act_decipher_tower_lock_with_sema",
  ] },
  { id: "herbs", name: "Maren’s bench", x: 105, y: 80, actions: [
    "act_learn_mycology_from_maren", "act_maren_treat_wounds", "act_maren_request_wild_herbs",
    "act_maren_lay_out_wild_herbs", "act_brew_trail_dressing", "act_brew_known_trail_dressing",
    "act_compare_leaf_cuts_with_maren", "act_scroll_life_intro", "act_visit_bram_at_maren", "act_speak_with_bram_after_rest",
    "act_ask_bram_about_nella",
    "act_learn_technique_mycology", "act_learn_technique_herbology", "act_learn_technique_alchemy",
    "act_practice_dressing_fold", "act_practice_sorting_leaf_cuts",
  ] },
  { id: "backLanes", name: "Back Lanes", x: 29, y: 26, poi: "poi_bellhollow_back_lanes", actions: [
    "act_notice_brandon", "act_follow_brandon", "act_ask_brandon_about_timing", "act_learn_technique_sneaking",
  ] },
  { id: "bellLoft", name: "Bell Loft", x: 70, y: 28, poi: "poi_bellhollow_bell_loft", actions: ["act_fix_pike_rope_guide"] },
] as const;

type StopId = typeof stops[number]["id"];

export function BellhollowMap() {
  const g = game();
  const { loop, meta } = g.state;
  if (loop.currentRegionId !== REGION_ID || loop.ended || g.forcedAction()) return null;

  // Remount the selection on a new loop while keeping discoveries in the save.
  return <VillageMap key={loop.loopNumber} gender={meta.protagonistGender ?? "boy"} totalLoops={meta.totalLoops} />;
}

function VillageMap({ gender, totalLoops }: { gender: "boy" | "girl"; totalLoops: number }) {
  const g = game();
  const heading = useId();
  const [selectedId, setSelectedId] = useState<StopId>("market");
  const discoveries = new Map(revealedMilestones(g.state, g.content, REGION_ID).map((m) => [m.id, m]));
  for (const milestone of g.content.regions[REGION_ID]?.exploration?.milestones ?? []) {
    if (g.state.persistent.journal.topics.includes(milestone.id)) discoveries.set(milestone.id, milestone);
  }
  const known = stops.filter((stop) => !("poi" in stop) || discoveries.has(stop.poi));
  const selected = known.find(({ id }) => id === selectedId) ?? stops[0];
  const entry = "poi" in selected ? discoveries.get(selected.poi) : undefined;
  const actions = new Map(g.visibleActions().map((a) => [a.id, a]));
  const links = ("actions" in selected ? [...selected.actions] : []).flatMap((id) => {
    const action = actions.get(id);
    return action ? [action] : [];
  });

  return (
    <section className="card bellhollow-map" aria-labelledby={heading}>
      <h3 id={heading}>Bellhollow village map</h3>
      <p className="dim">Choose a place to see what you know and jump to its actions. Browsing takes no time.</p>
      <div className="bellhollow-map-layout">
        <div className="bellhollow-map-art">
          <MapViewport label="Village map" width={144} height={96} center={{ x: selected.x / 144, y: selected.y / 96 }}>
            <svg viewBox="0 0 144 96" aria-hidden="true" shapeRendering="crispEdges">
              <BellhollowTerrain
                backLanes={discoveries.has("poi_bellhollow_back_lanes")}
                bellLoft={discoveries.has("poi_bellhollow_bell_loft")}
              />
              <ellipse cx="70" cy="85" rx="8" ry="3" fill="#2f2b21" opacity=".55" />
              <MapProtagonist x={64} y={71} gender={gender} totalLoops={totalLoops} />
            </svg>
            {known.map((stop, i) => (
              <button
                key={stop.id}
                type="button"
                className="bellhollow-map-pin"
                aria-label={`Select ${stop.name} on map`}
                aria-pressed={selected.id === stop.id}
                onClick={() => setSelectedId(stop.id)}
                style={{ left: `${(stop.x / 144) * 100}%`, top: `${(stop.y / 96) * 100}%` }}
              >
                <span aria-hidden="true">{i + 1}</span>
              </button>
            ))}
          </MapViewport>
        </div>
        <div>
          <div className="bellhollow-map-stops" role="group" aria-label="Known village places">
            {known.map((stop, i) => (
              <button key={stop.id} type="button" aria-pressed={selected.id === stop.id} onClick={() => setSelectedId(stop.id)}>
                <span aria-hidden="true">{i + 1}.</span> {stop.name}
              </button>
            ))}
          </div>
          <div className="bellhollow-map-details" aria-live="polite">
            <strong>{selected.name}</strong>
            {entry && <p>{g.template(entry.hint)}</p>}
            {links.length > 0 ? (
              <ul>
                {links.map((action) => (
                  <li key={action.id}>
                    <a href={`#world-action-${action.id}`} onClick={(event) => {
                      const row = document.getElementById(`world-action-${action.id}`);
                      if (!row) return;
                      event.preventDefault();
                      row.focus({ preventScroll: true });
                      row.scrollIntoView({ block: "center" });
                    }}>{g.template(action.displayName)}</a>
                  </li>
                ))}
              </ul>
            ) : !entry && <p>No known actions for this stop right now.</p>}
          </div>
        </div>
      </div>
    </section>
  );
}
