import { game } from "../gameInstance";
import { explorationProgress, revealedMilestones } from "../../engine/modifiers";
import { LocationMap, type MapStop } from "./LocationMap";
import { MapResident } from "../CastSprite";
import { HollowLandscape } from "./HollowLandscape";
import layout from "./hollowMapLayout.json";

const REGION_ID = "amulet_hollow";

const stops: readonly MapStop[] = [
  { id: "roots", name: "Root Hollow", ...layout.roots,
    actions: ["act_search_hollow", "act_wear_amulet", "act_hide_in_hollow", "act_explore_amulet_hollow"] },
  { id: "spring", name: "Cold Spring", ...layout.spring, poi: "poi_hollow_spring",
    actions: ["act_fill_water_at_hollow_spring"] },
  { id: "deadfall", name: "Storm Deadfall", ...layout.deadfall, poi: "poi_hollow_deadfall",
    actions: ["act_search_hollow_wood"] },
  { id: "banks", name: "Herb Banks", ...layout.banks, poi: "poi_hollow_herb_banks",
    actions: ["act_search_hollow_herbs"] },
  { id: "camp", name: "Old Hunter’s Campsite", ...layout.camp, poi: "poi_hollow_campsite",
    actions: ["act_scavenge_sword", "act_get_known_sword"] },
  { id: "trail", name: "Deer Trail", ...layout.trail, poi: "poi_hollow_game_trail",
    actions: ["act_follow_animal_trail", "act_practice_tracking"] },
  { id: "stones", name: "Shrine Stones", ...layout.stones, poi: "poi_hollow_shrine", actions: [
    "act_practice_first_shrine_glyph", "act_study_glyph_margin", "act_watch_hollow_shrine_glyphs",
    "act_clean_hollow_shrine_glyphs", "act_test_glyph_release", "act_read_hollow_shrine_glyphs",
  ] },
  { id: "watch", name: "Western Watch Route", ...layout.watch, poi: "poi_hollow_west_watch",
    actions: ["act_fight_bandit_sentry"] },
];

export function HollowMap({ hidden }: { hidden?: boolean }) {
  const g = game();
  const { loop, persistent, flags } = g.state;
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
      hidden={hidden}
      description="Walking the Hollow uncovers more of the map. Known ground stays visible across loops."
      stopGroup="Known Hollow places" stops={stops} discoveries={discoveries}
      hero={layout.hero}
    >
      <HollowLandscape discoveries={discoveries} fullySurveyed={explorationProgress(g.state, REGION_ID) === 100} />
      {discoveries.has("poi_hollow_west_watch") && !loop.worldState.sentry_down && !loop.worldState.sentry_slipped && (
        <MapResident actor="sentry" x={layout.watch.x + 27} y={layout.watch.y - 10} />
      )}
    </LocationMap>
  );
}
