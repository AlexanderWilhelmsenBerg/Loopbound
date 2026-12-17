import { memo, useId } from "react";
import { MapLayer, LOCATION_MAP_HEIGHT, LOCATION_MAP_WIDTH } from "./LocationMap";
import terrain from "../art/hollow-imagegen.webp";
import surveyAreas from "./hollowSurveyAreas.json";

const { clearing, ...landmarkAreas } = surveyAreas;
const areaEntries = Object.entries(landmarkAreas);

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
  const fog = id + "-fog";
  return (
    <>
      {!fullySurveyed && (
        <>
          <defs>
            <radialGradient id={fog}>
              <stop offset="0" stopColor="#293f32" />
              <stop offset="1" stopColor="#15221d" />
            </radialGradient>
            <filter id={feather} x="-20%" y="-20%" width="140%" height="140%">
              <feGaussianBlur stdDeviation="10" />
              <feComponentTransfer><feFuncA type="linear" slope="2" intercept="-1" /></feComponentTransfer>
            </filter>
            <mask id={routes} maskUnits="userSpaceOnUse" x="0" y="0" width={LOCATION_MAP_WIDTH} height={LOCATION_MAP_HEIGHT}>
              <g filter={"url(#" + feather + ")"} fill="white">
                <polygon points={polygon(clearing)} />
                {areaEntries.filter(([poi]) => discoveries.has(poi)).map(([poi, points]) => (
                  <polygon key={poi} points={polygon(points)} data-survey-area={poi} />
                ))}
              </g>
            </mask>
          </defs>
          <rect data-map-layer="survey-fog" width={LOCATION_MAP_WIDTH} height={LOCATION_MAP_HEIGHT} fill={"url(#" + fog + ")"} />
        </>
      )}
      <g mask={fullySurveyed ? undefined : "url(#" + routes + ")"}>
        <MapLayer href={terrain} layer="hollow-artwork" />
      </g>
    </>
  );
}, (previous, next) => previous.fullySurveyed === next.fullySurveyed &&
  previous.discoveries.size === next.discoveries.size &&
  Array.from(previous.discoveries.keys()).every((poi) => next.discoveries.has(poi)));
