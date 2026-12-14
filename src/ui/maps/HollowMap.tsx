import { game } from "../gameInstance";
import { revealedMilestones } from "../../engine/modifiers";
import { LocationMap, MapLayer, type MapStop } from "./LocationMap";
import terrain from "../art/hollow.png";
import shrine from "../art/hollow-details.png";

const REGION_ID = "amulet_hollow";

const stops: readonly MapStop[] = [
  { id: "roots", name: "Root Hollow", x: 554, y: 451,
    actions: ["act_search_hollow", "act_wear_amulet", "act_hide_in_hollow", "act_explore_amulet_hollow"] },
  { id: "spring", name: "Cold Spring", x: 634, y: 186, poi: "poi_hollow_spring",
    actions: ["act_fill_water_at_hollow_spring"] },
  { id: "deadfall", name: "Storm Deadfall", x: 918, y: 319, poi: "poi_hollow_deadfall",
    actions: ["act_search_hollow_wood"] },
  { id: "banks", name: "Herb Banks", x: 760, y: 296, poi: "poi_hollow_herb_banks",
    actions: ["act_search_hollow_herbs"] },
  { id: "camp", name: "Old Hunter’s Campsite", x: 873, y: 562, poi: "poi_hollow_campsite",
    actions: ["act_scavenge_sword", "act_get_known_sword"] },
  { id: "trail", name: "Deer Trail", x: 288, y: 554, poi: "poi_hollow_game_trail",
    actions: ["act_follow_animal_trail", "act_practice_tracking"] },
  { id: "stones", name: "Shrine Stones", x: 323, y: 305, poi: "poi_hollow_shrine", actions: [
    "act_practice_first_shrine_glyph", "act_study_glyph_margin", "act_watch_hollow_shrine_glyphs",
    "act_clean_hollow_shrine_glyphs", "act_test_glyph_release", "act_read_hollow_shrine_glyphs",
  ] },
  { id: "watch", name: "Western Watch Route", x: 154, y: 388, poi: "poi_hollow_west_watch",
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

  return (
    <LocationMap
      key={loop.loopNumber} title="The Hollow map" viewportLabel="Hollow map"
      stopGroup="Known Hollow places" stops={stops} discoveries={discoveries}
      gender={meta.protagonistGender ?? "boy"} totalLoops={meta.totalLoops} hero={{ x: 568, y: 453 }}
    >
      <MapLayer href={terrain} />
      <path className="map-water-glint" d="M713 250h6v2h-6zm138 144h8v2h-8zm128 68h7v2h-7z" fill="#b3d2bd" />
      {discoveries.has("poi_hollow_spring") && (
        <g data-map-art="cold-spring">
          <path d="M613 173h23v4h9v7h5v10h-9v6h-27v-4h-8v-9h4v-8h3z" fill="#3b5047" />
          <path d="M614 179h21v4h9v9h-7v4h-21v-4h-5v-8h3z" fill="#719f98" />
          <path className="map-water-glint" d="M615 183h21v2h-21zm9 7h15v2h-15z" fill="#c1d0b9" />
        </g>
      )}
      {discoveries.has("poi_hollow_deadfall") && (
        <g data-map-art="deadfall">
          <path d="M885 309h17l12 4 14 2 15 7 16 3v10l-19-3-16-8-16-2-13-5h-10z" fill="#42372a" />
          <path d="m890 311 26 6 13 2 20 9h-11l-15-6-14-2-19-5z" fill="#987450" />
          <path d="m918 318 10-12 7-3-3 6-11 13z" fill="#795c40" />
        </g>
      )}
      {discoveries.has("poi_hollow_campsite") && (
        <g data-map-art="campsite">
          <path d="M846 551h19v-3h17v4h11v5h5v10h-5v7h-11v5h-22v-4h-12v-7h-4v-11h2z" fill="#7e7863" />
          <path d="M852 557h17v-4h13v4h9v11h-12v5h-21v-5h-7z" fill="#4a4337" />
          <path d="m860 564 21-2v3l-21 2zm4-5 17 8-2 2-17-8z" fill="#a3845d" />
          <path d="M908 550h10v3h5v12h-17v-11h2z" fill="#604731" />
        </g>
      )}
      {discoveries.has("poi_hollow_shrine") && <MapLayer href={shrine} landmark="shrine" />}
    </LocationMap>
  );
}
