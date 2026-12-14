import { useId } from "react";
import { LOCATION_MAP_WIDTH, LOCATION_MAP_HEIGHT, MapLayer } from "./LocationMap";
import canopy from "../art/hollow-canopy.png";

// These cutouts are the ground seen from each known spot and its approach.
// Survey credit and landmark discovery stay in the existing engine systems.
const areas = [
  { poi: "poi_hollow_spring", path: "M490 446Q584 385 654 368L682 298 661 217Q667 162 707 146L759 149 804 198 784 276 768 357Q734 435 624 468L541 501Z" },
  { poi: "poi_hollow_deadfall", path: "M679 413Q767 356 830 335L931 274Q1017 230 1152 187V345Q1050 349 956 395L877 435 755 459Z" },
  { poi: "poi_hollow_herb_banks", path: "M620 445Q675 410 690 364L717 306 770 270 813 310 842 365 802 414 731 448 658 455Z" },
  { poi: "poi_hollow_campsite", path: "M510 440Q564 454 602 490L686 510Q729 546 719 608L665 662 605 641 554 579Q498 548 473 497Z" },
  { poi: "poi_hollow_game_trail", path: "M421 396Q416 453 379 508L314 566 259 609 153 678 83 658 76 592Q141 526 228 497L312 442 363 395Z" },
  { poi: "poi_hollow_shrine", path: "M303 451Q278 394 256 340L227 244 232 176 281 120 357 109 407 156 415 222 381 296 371 355Q385 404 419 431L381 470Z" },
  { poi: "poi_hollow_west_watch", path: "M0 274Q70 256 137 270L239 310Q315 350 372 375L428 416 388 481 316 468 227 421 139 414 54 394 0 395Z" },
] as const;

interface Props {
  discoveries: ReadonlyMap<string, string>;
  fullySurveyed: boolean;
}

export function HollowSurveyCover({ discoveries, fullySurveyed }: Props) {
  const maskId = useId();
  if (fullySurveyed) return null;

  return (
    <>
      <defs>
        <mask id={maskId} maskUnits="userSpaceOnUse" x={0} y={0}
          width={LOCATION_MAP_WIDTH} height={LOCATION_MAP_HEIGHT}>
          <rect width={LOCATION_MAP_WIDTH} height={LOCATION_MAP_HEIGHT} fill="white" />
          <g fill="black" stroke="#454545" strokeWidth="5" strokeLinejoin="round">
            <path d="M367 237Q417 202 476 213L535 240 571 292 585 355 612 418 596 483 550 524 483 513 422 490 365 457 329 403 337 335Z" />
            {areas.filter(({ poi }) => discoveries.has(poi)).map(({ poi, path }) => (
              <path key={poi} d={path} data-survey-area={poi} />
            ))}
          </g>
        </mask>
      </defs>
      <g mask={"url(#" + maskId + ")"}>
        <MapLayer href={canopy} layer="survey-cover" />
      </g>
    </>
  );
}
