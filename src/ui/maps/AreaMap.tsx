import { game } from "../gameInstance";
import { CastFrame } from "../CastFrame";
import { recipes } from "../cast";
import { MapResident } from "../CastSprite";
import { areaScene } from "./areaState";
import { OpenTowerGate } from "./OpenTowerGate";
import { TowerDoorGlyphs } from "./TowerDoorGlyphs";
import { Landscape } from "./Landscape";
import { LocationMap } from "./LocationMap";

export function RestingTraveler({ x, y }: { x: number; y: number }) {
  return <g transform={`translate(${x} ${y}) rotate(-90) scale(.58)`} data-map-art="resting-traveler">
    <CastFrame look={recipes.bram} frame={0} />
  </g>;
}

export function AreaMap() {
  const g = game();
  const { loop } = g.state;
  if (g.forcedAction()) return null;
  const scene = areaScene(g.state, g.content);
  if (!scene) return null;
  const { layout, discoveries, stops, actor, notes, seen, visible } = scene;
  const unit = layout.columns * 32 / 36;
  const markers = stops.map(stop => ({ ...stop, x: stop.x * unit, y: stop.y * unit }));
  const lights = layout.props.filter(prop => visible(prop) && ["fire", "lamp", "beacon"].includes(prop.art))
    .map(prop => ({ x: prop.x * unit, y: (prop.y - .6) * unit, radius: 4 * unit }));
  return (
    <LocationMap key={loop.currentRegionId + loop.loopNumber}
      title={layout.title + " map"} viewportLabel={layout.title + " terrain"} stopGroup={"Places in " + layout.title}
      width={36 * unit} height={24 * unit} stops={markers} discoveries={discoveries} stopNotes={notes}
      heroScale={unit * .029}
      hero={{ x: layout.hero[0] * unit - 16, y: layout.hero[1] * unit - 31 }} lights={lights}>
      <g transform={`scale(${unit})`}>
        <Landscape layout={layout} conditions={[...seen].join(" ")} />
        {loop.currentRegionId === "wizard_tower_outer" &&
          <g transform={`scale(${36 / 1536})`}>
            {loop.worldState.gate_open === true && <OpenTowerGate />}
            <TowerDoorGlyphs gateOpen={loop.worldState.gate_open === true} />
          </g>}
      </g>
      {actor && layout.resident && <g transform={`translate(${layout.resident[0]*unit} ${layout.resident[1]*unit}) scale(${unit*.05})`}>
        <MapResident actor={actor} x={0} y={0} />
      </g>}
      {seen.has("prone") && <RestingTraveler x={26.3 * unit} y={16.85 * unit} />}
    </LocationMap>
  );
}
