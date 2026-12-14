import { game } from "../gameInstance";
import { explorationProgress, revealedMilestones } from "../../engine/modifiers";
import { LocationMap, MapLayer, type MapStop } from "./LocationMap";
import { HollowSurveyCover } from "./HollowSurveyCover";
import layout from "./locationMapLayout.json";
import terrain from "../art/hollow.png";
import paths from "../art/hollow-paths.png";
import forest from "../art/hollow-forest.png";
import landmarks from "../art/hollow-landmarks.png";
import shrine from "../art/hollow-details.png";

const REGION_ID = "amulet_hollow";

const stops: readonly MapStop[] = [
  { id: "roots", name: "Root Hollow", ...layout.hollow.roots,
    actions: ["act_search_hollow", "act_wear_amulet", "act_hide_in_hollow", "act_explore_amulet_hollow"] },
  { id: "spring", name: "Cold Spring", ...layout.hollow.spring, poi: "poi_hollow_spring",
    actions: ["act_fill_water_at_hollow_spring"] },
  { id: "deadfall", name: "Storm Deadfall", ...layout.hollow.deadfall, poi: "poi_hollow_deadfall",
    actions: ["act_search_hollow_wood"] },
  { id: "banks", name: "Herb Banks", ...layout.hollow.banks, poi: "poi_hollow_herb_banks",
    actions: ["act_search_hollow_herbs"] },
  { id: "camp", name: "Old Hunter’s Campsite", ...layout.hollow.camp, poi: "poi_hollow_campsite",
    actions: ["act_scavenge_sword", "act_get_known_sword"] },
  { id: "trail", name: "Deer Trail", ...layout.hollow.trail, poi: "poi_hollow_game_trail",
    actions: ["act_follow_animal_trail", "act_practice_tracking"] },
  { id: "stones", name: "Shrine Stones", ...layout.hollow.stones, poi: "poi_hollow_shrine", actions: [
    "act_practice_first_shrine_glyph", "act_study_glyph_margin", "act_watch_hollow_shrine_glyphs",
    "act_clean_hollow_shrine_glyphs", "act_test_glyph_release", "act_read_hollow_shrine_glyphs",
  ] },
  { id: "watch", name: "Western Watch Route", ...layout.hollow.watch, poi: "poi_hollow_west_watch",
    actions: ["act_fight_bandit_sentry"] },
];

export function HollowMap() {
  const g = game();
  const { loop, meta, persistent, flags } = g.state;
  if (loop.currentRegionId !== REGION_ID || loop.ended || g.forcedAction()) return null;

  const discoveries = new Map(revealedMilestones(g.state, g.content, REGION_ID).map((place) => [place.id, place.hint]));
  for (const place of g.content.regions[REGION_ID]?.exploration?.milestones ?? []) {
    if (persistent.journal.topics.includes(place.id)) discoveries.set(place.id, place.hint);
  }
  if (flags.hollow_campsite_known && !discoveries.has("poi_hollow_campsite")) {
    discoveries.set("poi_hollow_campsite", "An old fire-ring and a weathered pack beyond the roots.");
  }

  const origin = (stop: keyof typeof layout.hollow) => {
    const { x, y } = layout.hollow[stop];
    return "translate(" + x + " " + y + ")";
  };

  return (
    <LocationMap
      key={loop.loopNumber} title="The Hollow map" viewportLabel="Hollow map"
      description="Walking the Hollow uncovers more of the map. Known ground stays visible across loops."
      stopGroup="Known Hollow places" stops={stops} discoveries={discoveries}
      gender={meta.protagonistGender ?? "boy"} totalLoops={meta.totalLoops} hero={layout.hollow.hero}
    >
      <MapLayer href={terrain} layer="ground" />
      <MapLayer href={paths} layer="paths" />
      <MapLayer href={forest} layer="forest" />
      <MapLayer href={landmarks} layer="landmarks" />
      <path className="map-water-glint" d="M762 179h7v2h-7zm40 132h9v2h-9zm120 184h9v2h-9zm102 145h7v2h-7z" fill="#b3d2bd" />
      {discoveries.has("poi_hollow_spring") && (
        <g data-map-art="cold-spring" transform={origin("spring")}>
          <path d="M-27-18h8v-7h11v-5h23v5h9v5h7v9h-6v7h-11v4h-25v-3h-10v-7h-6z" fill="#596650" />
          <path d="M-19-17h10v-6h22v4h10v8h-8v5h-24v-3h-10z" fill="#77a59d" />
          <path className="map-water-glint" d="M-11-17h23v2h-23zm8 5h20v2H-3z" fill="#d0dfc4" />
        </g>
      )}
      {discoveries.has("poi_hollow_deadfall") && (
        <g data-map-art="deadfall" transform={origin("deadfall")}>
          <path d="M-38-34h17l16 3 20-2 17 4 15 3v14l-17-2-17-4-18 2-20-4h-13z" fill="#4d3d2e" />
          <path d="m-36-32 29 5 21-2 32 6v5l-32-7-23 2-27-5z" fill="#8d6b49" />
          <path d="m8-28 9-16 10-3-6 6-8 16zm-24 5-13 16-8 3 5-6 11-16z" fill="#75563c" />
          <path d="M38-26h9v11h-9v-2h-3v-6h3z" fill="#b69461" />
        </g>
      )}
      {discoveries.has("poi_hollow_herb_banks") && (
        <g data-map-art="herb-banks" transform={origin("banks")} fill="#5b8052">
          <path d="M17-22h3v5h7v3h-9v7h-3v-7h-7v-3h7zm13 10h3v5h7v3h-7v7h-3v-7h-9v-3h9zm-5 19h4v5h7v3h-7v7h-4v-7h-7v-3h7z" />
          <path d="M14-17h3v3h-3zm15 10h4v3h-4zm-5 19h5v3h-5z" fill="#b0c373" />
        </g>
      )}
      {discoveries.has("poi_hollow_campsite") && (
        <g data-map-art="campsite" transform={origin("camp")}>
          <path d="M-24-25h13v-6h20v3h11v5h6v12h-6v6H9v4h-20v-4h-11v-7h-4v-9h2z" fill="#787865" />
          <path d="M-19-22h14v-4h14v3h10v12H9v5h-18v-5h-10z" fill="#4b4437" />
          <path d="m-12-15 24-2v3l-24 3zm3-5 20 9-2 2-20-9z" fill="#9f825b" />
          <path d="M39-25h9v3h5v12H35v-11h4z" fill="#725337" />
          <path d="M39-19h9v2h-9z" fill="#b0925c" />
        </g>
      )}
      {discoveries.has("poi_hollow_game_trail") && (
        <g data-map-art="deer-trail" transform={origin("trail")} fill="#6c553e">
          <path d="M-22 8h3v3h-3zm-5-2h3v3h-3zm40-14h3v3h-3zm-5-2h3v3H8zm20-13h3v3h-3zm-5-2h3v3h-3z" />
        </g>
      )}
      {discoveries.has("poi_hollow_shrine") && <MapLayer href={shrine} landmark="shrine" layer="landmark" />}
      <HollowSurveyCover discoveries={discoveries} fullySurveyed={explorationProgress(g.state, REGION_ID) === 100} />
    </LocationMap>
  );
}
