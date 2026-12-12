import { game } from "../gameInstance";
import { revealedMilestones } from "../../engine/modifiers";
import { LocationMap, type MapStop } from "./LocationMap";
import terrain from "../art/hollow.png";

const REGION_ID = "amulet_hollow";

const stops: readonly MapStop[] = [
  { id: "roots", name: "Root Hollow", x: 64, y: 62, actions: ["act_search_hollow", "act_wear_amulet", "act_hide_in_hollow", "act_explore_amulet_hollow"] },
  { id: "spring", name: "Cold Spring", x: 68, y: 23, poi: "poi_hollow_spring", actions: ["act_fill_water_at_hollow_spring"] },
  { id: "deadfall", name: "Storm Deadfall", x: 112, y: 50, poi: "poi_hollow_deadfall", actions: ["act_search_hollow_wood"] },
  { id: "banks", name: "Herb Banks", x: 91, y: 36, poi: "poi_hollow_herb_banks", actions: ["act_search_hollow_herbs"] },
  { id: "camp", name: "Old Hunter’s Campsite", x: 100, y: 72, poi: "poi_hollow_campsite", actions: ["act_scavenge_sword", "act_get_known_sword"] },
  { id: "trail", name: "Deer Trail", x: 20, y: 62, poi: "poi_hollow_game_trail", actions: ["act_follow_animal_trail", "act_practice_tracking"] },
  { id: "stones", name: "Shrine Stones", x: 33, y: 38, poi: "poi_hollow_shrine" },
  { id: "watch", name: "Western Watch Route", x: 11, y: 41, poi: "poi_hollow_west_watch", actions: ["act_fight_bandit_sentry"] },
];

export function HollowMap() {
  const g = game();
  const { loop, meta, persistent, flags } = g.state;
  if (loop.currentRegionId !== REGION_ID || loop.ended || g.forcedAction()) return null;

  const discoveries = new Map(revealedMilestones(g.state, g.content, REGION_ID).map((place) => [place.id, place.hint]));
  for (const place of g.content.regions[REGION_ID]?.exploration?.milestones ?? []) {
    if (persistent.journal.topics.includes(place.id)) discoveries.set(place.id, place.hint);
  }
  // Hiding can reveal the campsite before a full survey reaches its milestone.
  if (flags.hollow_campsite_known && !discoveries.has("poi_hollow_campsite")) {
    discoveries.set("poi_hollow_campsite", "An old fire-ring and a weathered pack beyond the roots.");
  }

  return (
    <LocationMap
      key={loop.loopNumber}
      title="The Hollow map"
      viewportLabel="Hollow map"
      stopGroup="Known Hollow places"
      stops={stops}
      discoveries={discoveries}
      gender={meta.protagonistGender ?? "boy"}
      totalLoops={meta.totalLoops}
      hero={{ x: 71, y: 60 }}
    >
      <image href={terrain} width="144" height="96" className="pixel-art" />
      {discoveries.has("poi_hollow_spring") && (
        <g data-map-art="cold-spring">
          <path d="M60 20h13v2h4v3h-4v2H62v-2h-4v-3h2z" fill="#32423e" />
          <path d="M62 21h10v2h3v1h-3v2h-9v-2h-3v-2h2z" fill="#658e90" />
          <path d="M63 22h8v1h-8zm7 2h3v1h-3z" fill="#9fbbb1" />
        </g>
      )}
      {discoveries.has("poi_hollow_deadfall") && (
        <path data-map-art="deadfall" d="M105 47h4v1h6v2h4v3h-6v-2h-6v-1h-2z" fill="#987450" />
      )}
      {discoveries.has("poi_hollow_campsite") && (
        <g data-map-art="campsite">
          <path d="M93 67h9v2h3v5h-3v2h-9v-2h-2v-5h2z" fill="#9d9175" />
          <path d="M94 69h8v2h2v2h-3v2h-7v-2h-2v-2h2z" fill="#504439" />
          <path d="M96 73h4v1h-4z" fill="#aa794d" />
        </g>
      )}
      {discoveries.has("poi_hollow_shrine") && (
        <g data-map-art="shrine" fill="#777969">
          <path d="M25 38v-6h1v-2h3v8zm5-2V28h1v-2h3v10zm7 3v-6h1v-2h3v8z" />
          <path d="M27 33h1v3h-1zm5-4h1v3h-1zm7 5h1v3h-1z" fill="#a09f86" />
        </g>
      )}
    </LocationMap>
  );
}
