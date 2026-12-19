import { game } from "../gameInstance";
import { explorationProgress, revealedMilestones } from "../../engine/modifiers";
import { LocationMap, type MapStop } from "./LocationMap";
import { HollowLandscape } from "./HollowLandscape";
import { HollowMapHero, HollowMapSentry } from "./HollowMapActors";
import { useHollowWalking } from "./HollowWalking";
import layout from "./hollowMapLayout.json";

const REGION_ID = "amulet_hollow";
const heroEntrance = { x: layout.hero.x + 16, y: layout.hero.y + 31 };
const sentryPosition = { x: layout.watch.x + 27, y: layout.watch.y - 10 };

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
  const { loop } = g.state;
  if (loop.currentRegionId !== REGION_ID || loop.ended || (!hidden && g.forcedAction())) return null;
  return <HollowWorldMap key={loop.loopNumber} hidden={hidden} />;
}

function HollowWorldMap({ hidden }: { hidden?: boolean }) {
  const g = game();
  const { loop, persistent, flags } = g.state;

  const discoveries = new Map(revealedMilestones(g.state, g.content, REGION_ID).map((place) => [place.id, place.hint]));
  for (const place of g.content.regions[REGION_ID]?.exploration?.milestones ?? []) {
    if (persistent.journal.topics.includes(place.id)) discoveries.set(place.id, place.hint);
  }
  if (flags.hollow_campsite_known && !discoveries.has("poi_hollow_campsite")) {
    discoveries.set("poi_hollow_campsite", "An old fire-ring and a weathered pack beyond the roots.");
  }
  const canWalk = !hidden && !loop.activeTask && !g.activeDialogue && !g.simPaused();
  const walk = useHollowWalking(heroEntrance, Array.from(discoveries.keys()).join(","), canWalk);
  let nearbyId: string | undefined;
  let closest = 57;
  if (canWalk) for (const stop of stops) {
    if (stop.poi && !discoveries.has(stop.poi)) continue;
    // The roots are behind the walkable clearing. Approach from the south.
    const approachY = stop.id === "roots" ? 441 : stop.y;
    const distance = Math.hypot(walk.position.x - stop.x, walk.position.y - approachY);
    if (distance >= closest) continue;
    nearbyId = stop.id;
    closest = distance;
  }

  return (
    <LocationMap
      title="The Hollow map" viewportLabel="Hollow map"
      hidden={hidden}
      description="Move around known ground. To reveal more of the Hollow, use the survey action."
      stopGroup="Known Hollow places" stops={stops} discoveries={discoveries}
      hero={layout.hero}
      walking={{
        actor: <HollowMapHero position={walk.position} direction={walk.facing} moving={walk.moving} />,
        follow: walk.following ? walk.position : undefined,
        nearbyId,
        controls: walk.controls,
        keys: walk.keys,
      }}
    >
      <HollowLandscape discoveries={discoveries} fullySurveyed={explorationProgress(g.state, REGION_ID) === 100} />
      {!hidden && discoveries.has("poi_hollow_west_watch") && !loop.worldState.sentry_down && !loop.worldState.sentry_slipped && (
        <HollowMapSentry position={sentryPosition} direction="east" />
      )}
    </LocationMap>
  );
}
