import { revealedMilestones } from "../../engine/modifiers";
import { game } from "../gameInstance";
import { LocationMap } from "./LocationMap";
import { TiledMapArt } from "./TiledMapArt";
import { readTiledMap } from "./tiledMap";
import source from "./bellhollow.tmj?raw";

const assets = import.meta.glob<string>("../art/{bellhollow*,village/*}.png", {
  eager: true, query: "?url", import: "default",
});
const map = readTiledMap(source, assets);

export function BellhollowMap() {
  const g = game();
  const { loop, meta, persistent } = g.state;
  if (loop.currentRegionId !== map.region || loop.ended || g.forcedAction()) return null;

  const discoveries = new Map(revealedMilestones(g.state, g.content, map.region).map((place) => [place.id, place.hint]));
  for (const place of g.content.regions[map.region]?.exploration?.milestones ?? []) {
    if (persistent.journal.topics.includes(place.id)) discoveries.set(place.id, place.hint);
  }

  return (
    <LocationMap
      key={loop.loopNumber} title="Bellhollow village map" viewportLabel="Village map"
      stopGroup="Known village places" stops={map.stops} discoveries={discoveries}
      gender={meta.protagonistGender ?? "boy"} totalLoops={meta.totalLoops} hero={map.hero}
      width={map.width} height={map.height} lights={map.lights}
    >
      <TiledMapArt map={map} discoveries={discoveries} />
    </LocationMap>
  );
}
