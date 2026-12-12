import { revealedMilestones } from "../../engine/modifiers";
import { game } from "../gameInstance";
import { LocationMap, type MapStop } from "./LocationMap";
import village from "../art/bellhollow.png";
import details from "../art/bellhollow-details.png";

const REGION_ID = "village_bellhollow";

const stops: readonly MapStop[] = [
  { id: "market", name: "Market square", x: 46, y: 62, actions: ["act_listen_gossip", "act_buy_travel_provisions"] },
  { id: "study", name: "Sema’s study hall", x: 99, y: 45, actions: ["act_lecture_glyphs", "act_ask_sema_about_archive", "act_deliver_sema_materials", "act_read_magic_foundation_glyphs"] },
  { id: "herbs", name: "Maren’s bench", x: 105, y: 80, actions: ["act_lecture_life", "act_learn_mycology_from_maren", "act_maren_treat_wounds", "act_maren_request_wild_herbs", "act_maren_lay_out_wild_herbs", "act_brew_trail_dressing", "act_brew_known_trail_dressing"] },
  { id: "backLanes", name: "Back Lanes", x: 29, y: 26, poi: "poi_bellhollow_back_lanes" },
  { id: "bellLoft", name: "Bell Loft", x: 70, y: 28, poi: "poi_bellhollow_bell_loft" },
  { id: "cartersYard", name: "Carter’s Yard", x: 25, y: 84, poi: "poi_bellhollow_carters_yard" },
];

const artwork = [
  { id: "back-lanes", poi: "poi_bellhollow_back_lanes", x: 22, y: 16, w: 20, h: 29 },
  { id: "bell-loft", poi: "poi_bellhollow_bell_loft", x: 60, y: 7, w: 20, h: 31 },
  { id: "carters-yard", poi: "poi_bellhollow_carters_yard", x: 15, y: 72, w: 18, h: 24 },
] as const;

export function BellhollowMap() {
  const g = game();
  const { loop, meta } = g.state;
  if (loop.currentRegionId !== REGION_ID || loop.ended || g.forcedAction()) return null;

  const discoveries = new Map(revealedMilestones(g.state, g.content, REGION_ID).map((place) => [place.id, place.hint]));

  return (
    <LocationMap
      key={loop.loopNumber}
      title="Bellhollow village map"
      viewportLabel="Village map"
      stopGroup="Known village places"
      stops={stops}
      discoveries={discoveries}
      gender={meta.protagonistGender ?? "boy"}
      totalLoops={meta.totalLoops}
      hero={{ x: 59, y: 69 }}
    >
      <image href={village} width="144" height="96" className="pixel-art" />
      {artwork.filter(({ poi }) => discoveries.has(poi)).map(({ id, x, y, w, h }) => (
        <svg key={id} data-map-art={id} x={x} y={y} width={w} height={h} viewBox={[x, y, w, h].join(" ")} overflow="hidden">
          <image href={details} width="144" height="96" className="pixel-art" />
        </svg>
      ))}
    </LocationMap>
  );
}
