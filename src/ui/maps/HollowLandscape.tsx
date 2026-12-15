import { memo, useId } from "react";
import { MapLayer } from "./LocationMap";
import terrain from "../art/hollow.png";
import paths from "../art/hollow-paths.png";
import forest from "../art/hollow-forest.png";
import landmarks from "../art/hollow-landmarks.png";
import treeAtlas from "../art/hollow-trees.png";
import woodland from "../art/hollow-trees.json";
import surveyAreas from "./hollowSurveyAreas.json";

const { clearing, ...landmarkAreas } = surveyAreas;
const areaEntries = Object.entries(landmarkAreas);
const knownClearing = polygon(clearing);

function polygon(points: readonly number[][]): string {
  return points.map(([x, y]) => x + "," + y).join(" ");
}

interface Props {
  discoveries: ReadonlyMap<string, string>;
  fullySurveyed: boolean;
}

export const HollowLandscape = memo(function HollowLandscape({ discoveries, fullySurveyed }: Props) {
  const id = useId();
  const routeClip = id + "-routes";
  const visibleAreas = areaEntries.filter(([poi]) => discoveries.has(poi));
  const trees = woodland.trees.filter(({ clearsAt }) =>
    clearsAt === undefined || (!fullySurveyed && !clearsAt.some((poi) => discoveries.has(poi))),
  );

  return (
    <>
      <defs>
        {!fullySurveyed && (
          <clipPath id={routeClip} clipPathUnits="userSpaceOnUse">
            <polygon points={knownClearing} />
            {visibleAreas.map(([poi, points]) => (
              <polygon key={poi} points={polygon(points)} data-survey-area={poi} />
            ))}
          </clipPath>
        )}
        {Array.from({ length: woodland.variants }, (_, variant) => (
          <symbol key={variant} id={id + "-tree-" + variant}
            viewBox={(variant * woodland.width) + " 0 " + woodland.width + " " + woodland.height}>
            <image href={treeAtlas} width={woodland.width * woodland.variants} height={woodland.height} className="pixel-art" />
          </symbol>
        ))}
      </defs>
      <MapLayer href={terrain} layer="ground" />
      <g clipPath={fullySurveyed ? undefined : "url(#" + routeClip + ")"}>
        <MapLayer href={paths} layer="paths" />
        <path className="map-water-glint" d="M762 179h7v2h-7zm40 132h9v2h-9zm120 184h9v2h-9zm102 145h7v2h-7z" fill="#b3d2bd" />
      </g>
      <MapLayer href={forest} layer="forest" />
      <g data-map-layer="forest-trees">
        {trees.map(({ x, y, sprite, clearsAt }) => (
          <use key={x + "," + y} href={"#" + id + "-tree-" + sprite} x={x} y={y}
            width={woodland.width} height={woodland.height}
            data-survey-tree={clearsAt === undefined ? undefined : x + "," + y} />
        ))}
      </g>
      <MapLayer href={landmarks} layer="landmarks" />
    </>
  );
  // Only discovery membership changes this artwork. Ignore hint text changes.
}, (previous, next) => previous.fullySurveyed === next.fullySurveyed &&
  previous.discoveries.size === next.discoveries.size &&
  Array.from(previous.discoveries.keys()).every((poi) => next.discoveries.has(poi)));
