import { useState } from "react";
import { alignBellhollowPainting } from "./bellhollowPainting";
import villagePainting from "../art/bellhollow-painted-village.webp";
import { mapDiscoveries } from "./areaState";
import { RestingTraveler } from "./AreaMap";
import { bramRescueRoutines, pollMillScenes } from "../../content/locationRoutines";
import { game } from "../gameInstance";
import { LocationMap } from "./LocationMap";
import { MapResident } from "../CastSprite";
import { mapLighting } from "./MapLighting";
import { TiledMapArt } from "./TiledMapArt";
import { readTiledMap } from "./tiledMap";
import source from "./bellhollow.tmj?raw";

const assets = import.meta.glob<string>("../art/{bellhollow*,village/**/*}.png", {
  eager: true, query: "?url", import: "default",
});
const tiled = readTiledMap(source, assets);
const painted = alignBellhollowPainting(tiled);

export function BellhollowMap() {
  const [paintingFailed, setPaintingFailed] = useState(false);
  const map = paintingFailed ? tiled : painted;
  const g = game();
  const { loop, persistent } = g.state;
  if (loop.currentRegionId !== map.region || loop.ended || g.forcedAction()) return null;

  const pollAtMill = loop.worldState.poll_at_mill === true;
  const cartRepaired = loop.worldState.mill_cart_repaired === true;
  const knowsRound = persistent.journal.topics.includes("topic_poll_mill_round");
  const forgeActions = map.stops.find(({ id }) => id === "forge")?.actions ?? [];
  const stops = pollAtMill ? map.stops.map((stop) => {
    if (stop.id === "forge") return { ...stop, actions: [] };
    if (stop.id === "mill") return { ...stop, actions: [...(stop.actions ?? []), ...forgeActions] };
    return stop;
  }) : map.stops;
  const millScene = cartRepaired ? pollMillScenes.mended : pollAtMill ? pollMillScenes.working : pollMillScenes.broken;
  const resting = loop.worldState.wounded_traveler === "in_bed";
  const awake = loop.worldState.wounded_traveler === "awake";
  const bed = map.layers.flatMap(layer => layer.images).find(image => image.landmark === "maren-bed");
  const stopNotes = {
    cartersYard: loop.worldState.bram_bell_passage_this_loop ? bramRescueRoutines.bell
      : "The wheel ruts run west to the mill. Across the square, the same iron rims have scored the stones by the forge.",
    ...(awake ? { herbs: bramRescueRoutines.awake } : resting ? {
      herbs: bramRescueRoutines.bedside + (loop.worldState.orm_sack_delivered_this_loop ? " " + bramRescueRoutines.charcoal : ""),
    } : {}),
    mill: knowsRound ? millScene + " " + pollMillScenes.scheduled : millScene,
    ...(pollAtMill ? { forge: pollMillScenes.forgeAway } : {}),
  };
  const hiddenLandmarks = new Set([
    cartRepaired ? "mill-cart-broken" : "barn-cart-mended",
  ]);

  if (!resting && !awake) hiddenLandmarks.add("maren-bed");
  const discoveries = mapDiscoveries(g.state, g.content, map.region);

  const knowsLanes = discoveries.has("poi_bellhollow_back_lanes");
  const knowsLoft = discoveries.has("poi_bellhollow_bell_loft");
  const day = mapLighting(g.state.flags.wore_amulet_once ? loop.inLoopClockSec : 0).phase === "Day";
  const atLoft = g.state.flags.pike_rope_guide_known && knowsLoft;
  const residents = map.residents.filter(({ actor, name, poi, shift }) => {
    if (poi && !discoveries.has(poi)) return false;
    if (actor === "poll") return name === (pollAtMill ? "poll-at-mill" : "poll-at-forge");
    if (actor === "orren_pike") return name === (atLoft ? "orren-at-loft" : "orren-at-market");
    if (actor === "toren" && (loop.worldState.toren_transporting_bram_this_loop ||
        loop.worldState.wounded_traveler === "on_handcart")) return false;
    return shift === "always" || shift === (day ? "day" : "evening");
  });

  return (
    <LocationMap
      key={loop.loopNumber} title="Bellhollow village map" viewportLabel="Village map"
      stopGroup="Known village places" stops={stops} discoveries={discoveries} stopNotes={stopNotes}
      hero={map.hero} heroScale={paintingFailed ? .55 : .82}
      width={map.width} height={map.height} lights={map.lights}
    >
      {!paintingFailed && (
        <>
          <image href={villagePainting} width={map.width} height={map.height}
            data-map-layer="painted-village" onError={() => setPaintingFailed(true)} />
          {knowsLoft ? (
            <svg x="559" y="134" width="34" height="39" viewBox="559 134 34 39"
              data-map-art="bell-loft" overflow="hidden" pointerEvents="none">
              <image href={villagePainting} width={map.width} height={map.height} />
            </svg>
          ) : (
            <g data-map-bell-shutter="" pointerEvents="none">
              <path d="M559 134h34v39h-34z" fill="#3c2c22" />
              <path d="M561 136h30v34h-30z" fill="#664b36" />
              <path d="M562 137h28v2h-28zm0 29h28v2h-28z" fill="#997151" />
              <path d="M569 139h2v27h-2zm12 0h2v27h-2z" fill="#513825" />
              <path d="M564 151h24v2h-24zm0 9h24v2h-24z" fill="#49382c" />
            </g>
          )}
          {knowsLanes && (
            <path data-map-art="back-lanes" d="M225 188h27v4h27v-8h36v-9h13"
              fill="none" stroke="#e7d4a1" strokeWidth="3" strokeDasharray="5 4" pointerEvents="none" />
          )}
        </>
      )}
      <TiledMapArt map={map} discoveries={discoveries} hiddenLandmarks={hiddenLandmarks} />
      <g data-map-layer="residents">
        {resting && bed && <RestingTraveler x={bed.x + (paintingFailed ? 39 : 34)} y={bed.y - 10} />}
        {awake && bed && <MapResident actor="bram" x={bed.x + (paintingFailed ? 56 : 46)} y={bed.y + 14} />}
        {residents.map(person => <MapResident key={person.name} {...person} />)}
      </g>
    </LocationMap>
  );
}
