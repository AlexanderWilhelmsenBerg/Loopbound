import { revealedMilestones } from "../../engine/modifiers";
import { game } from "../gameInstance";
import { LocationMap, MapLayer, type MapStop } from "./LocationMap";
import layout from "./locationMapLayout.json";
import terrain from "../art/bellhollow.png";
import paths from "../art/bellhollow-paths.png";
import forest from "../art/bellhollow-forest.png";
import buildings from "../art/bellhollow-buildings.png";
import loft from "../art/bellhollow-details.png";

const REGION_ID = "village_bellhollow";

const stops: readonly MapStop[] = [
  { id: "market", name: "Market square", ...layout.village.market, actions: [
    "act_listen_gossip", "act_buy_travel_provisions", "act_ask_poll_about_charcoal", "act_deliver_orm_charcoal",
    "act_inspect_pike_storm_bell", "act_practice_watch_swordplay", "act_demonstrate_swordsmanship_to_serah",
    "act_learn_measure_and_recovery_from_serah", "act_learn_quiet_footwork_from_serah", "act_practice_quiet_footwork",
    "act_learn_listening_step_from_serah", "act_learn_tracking_from_toren", "act_learn_hunting_from_toren",
    "act_learn_field_dressing_from_toren", "act_trade_toren_boar_tusks",
    "act_learn_technique_swordsmanship", "act_learn_technique_tracking", "act_learn_technique_hunting", "act_practice_tracks_with_toren",
    "act_show_serah_current_form", "act_continue_sword_training_with_serah",
  ] },
  { id: "study", name: "Sema’s study hall", ...layout.village.study, actions: [
    "act_ask_sema_about_archive", "act_show_sema_lanterncap", "act_deliver_sema_materials",
    "act_rare_magic_shelf", "act_read_magic_foundation_glyphs", "act_find_sema_reference_scrolls", "act_sema_reference_scrolls",
    "act_ask_sema_about_first_working", "act_show_sema_shrine_words", "act_decipher_tower_lock_with_sema",
  ] },
  { id: "herbs", name: "Maren’s bench", ...layout.village.herbs, actions: [
    "act_learn_mycology_from_maren", "act_maren_treat_wounds", "act_maren_request_wild_herbs",
    "act_maren_lay_out_wild_herbs", "act_brew_trail_dressing", "act_brew_known_trail_dressing",
    "act_compare_leaf_cuts_with_maren", "act_scroll_life_intro", "act_visit_bram_at_maren", "act_speak_with_bram_after_rest",
    "act_ask_bram_about_nella",
    "act_learn_technique_mycology", "act_learn_technique_herbology", "act_learn_technique_alchemy",
    "act_practice_dressing_fold", "act_practice_sorting_leaf_cuts",
  ] },
  { id: "backLanes", name: "Back Lanes", ...layout.village.backLanes, poi: "poi_bellhollow_back_lanes", actions: [
    "act_notice_brandon", "act_follow_brandon", "act_ask_brandon_about_timing", "act_learn_technique_sneaking",
  ] },
  { id: "bellLoft", name: "Bell Loft", ...layout.village.bellLoft, poi: "poi_bellhollow_bell_loft", actions: ["act_fix_pike_rope_guide"] },
];

export function BellhollowMap() {
  const g = game();
  const { loop, meta, persistent } = g.state;
  if (loop.currentRegionId !== REGION_ID || loop.ended || g.forcedAction()) return null;

  const discoveries = new Map(revealedMilestones(g.state, g.content, REGION_ID).map((place) => [place.id, place.hint]));
  for (const place of g.content.regions[REGION_ID]?.exploration?.milestones ?? []) {
    if (persistent.journal.topics.includes(place.id)) discoveries.set(place.id, place.hint);
  }

  return (
    <LocationMap
      key={loop.loopNumber} title="Bellhollow village map" viewportLabel="Village map"
      stopGroup="Known village places" stops={stops} discoveries={discoveries}
      gender={meta.protagonistGender ?? "boy"} totalLoops={meta.totalLoops} hero={layout.village.hero}
    >
      <MapLayer href={terrain} layer="ground" />
      <MapLayer href={paths} layer="paths" />
      <MapLayer href={forest} layer="forest" />
      <MapLayer href={buildings} layer="buildings" />
      <g className="map-smoke" fill="#d6c7ae">
        <path d="M476 228h9v-4h8v-5h-3v-5h8v-6h-10v5h-6v7h-6z" />
        <path d="M509 201h8v-4h-8z" />
      </g>
      <path className="map-smoke map-smoke-late" d="M1007 433h9v-5h8v-6h-3v-5h7v-6h-10v7h-4v5h-7z" fill="#d6c7ae" />
      <path className="map-water-glint" d="M558 388h10v2h-10zm17-4h9v2h-9z" fill="#c2e1c3" />
      {discoveries.has("poi_bellhollow_back_lanes") && (
        <g data-map-art="back-lanes" fill="#76654a">
          <path d="M241 332h6v3h-6zm5-9h6v3h-6zm6-9h6v3h-6zm8-8h6v3h-6z" />
        </g>
      )}
      {discoveries.has("poi_bellhollow_bell_loft") && <MapLayer href={loft} landmark="bell-loft" layer="landmark" />}
    </LocationMap>
  );
}
