import { memo, useId } from "react";
import { MapLayer } from "./LocationMap";
import terrain from "../art/hollow-clearing.webp";
import paths from "../art/hollow-survey.webp";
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
  const routes = id + "-routes";
  const feather = id + "-feather";
  const rootsOnly = id + "-roots";
  const watchKnown = fullySurveyed || discoveries.has("poi_hollow_west_watch");
  const visibleAreas = areaEntries.filter(([poi]) => discoveries.has(poi));
  const trees = woodland.trees.filter(({ clearsAt }) =>
    clearsAt === undefined || (!fullySurveyed && !clearsAt.some((poi) => discoveries.has(poi))),
  );

  return (
    <>
      <defs>
        {/* The landmark sheet shares the root tree and the west fence. */}
        {!watchKnown && <clipPath id={rootsOnly}><rect x="300" y="0" width="852" height="768" /></clipPath>}
        {!fullySurveyed && (
          <>
            {/* Fade the survey edge inward so paths end in grass under the trees. */}
            <filter id={feather}>
              <feGaussianBlur stdDeviation="12" />
              <feComponentTransfer>
                <feFuncA type="linear" slope="2" intercept="-1" />
              </feComponentTransfer>
            </filter>
            <mask id={routes} maskUnits="userSpaceOnUse" x="0" y="0" width="1152" height="768">
              <g filter={"url(#" + feather + ")"} fill="white">
                <polygon points={knownClearing} />
                {visibleAreas.map(([poi, points]) => (
                  <polygon key={poi} points={polygon(points)} data-survey-area={poi} />
                ))}
              </g>
            </mask>
          </>
        )}
        {Array.from({ length: woodland.variants }, (_, variant) => (
          <symbol key={variant} id={id + "-tree-" + variant}
            viewBox={(variant * woodland.width) + " 0 " + woodland.width + " " + woodland.height}>
            <image href={treeAtlas} width={woodland.width * woodland.variants} height={woodland.height} className="pixel-art" />
          </symbol>
        ))}
      </defs>
      <MapLayer href={terrain} layer="ground" />
      <g mask={fullySurveyed ? undefined : "url(#" + routes + ")"}>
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
      <g clipPath={watchKnown ? undefined : "url(#" + rootsOnly + ")"}>
        <MapLayer href={landmarks} layer="landmarks" />
      </g>
    </>
  );
  // Only discovery membership changes this artwork. Ignore hint text changes.
}, (previous, next) => previous.fullySurveyed === next.fullySurveyed &&
  previous.discoveries.size === next.discoveries.size &&
  Array.from(previous.discoveries.keys()).every((poi) => next.discoveries.has(poi)));
