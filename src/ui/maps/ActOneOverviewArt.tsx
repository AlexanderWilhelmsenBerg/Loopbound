import { explorationProgress } from "../../engine/modifiers";
import type { ContentIndex } from "../../model/content";
import type { GameState } from "../../model/types";
import atlas from "./routeAtlas.json";
import { areaLayouts, mapDiscoveries } from "./areaState";
import { HollowLandscape } from "./HollowLandscape";
import { CisternCover } from "./Landscape";
import backdrop from "../art/act-i-overview.webp";
import bellhollow from "../art/bellhollow-painted-village.webp";

type Point = { x: number; y: number };
const terrain = import.meta.glob<string>("../art/terrain/*.webp", { eager: true, import: "default" });
const widths: Readonly<Record<string, number>> = {
  village_bellhollow: 108, wizard_tower_outer: 90, bandit_camp: 78,
  witch_clearing: 78, slate_quarry: 76,
};

// Atlas coordinates picked at the edges of the actual local illustrations.
// No landmarks or discoverable paths are baked into the neutral valley floor.
const waterways = [
  "M401 -12 C382 41 427 84 408 125 C394 156 373 168 383 199 C382 235 364 267 403 281 C431 291 449 275 484 287 L554 295 C584 293 575 322 607 327 S633 352 632 376 C631 394 651 393 661 408 L660 456 C657 470 663 496 690 492 L701 445 C701 429 725 434 744 430 S783 440 784 468 C786 501 748 522 757 567",
  "M607 327 C572 335 585 369 535 378 C492 383 455 382 452 415 L446 486 C441 507 464 521 428 566",
  "M814 -8 C820 14 820 26 818 40 L814 88 C826 107 828 132 810 143 S817 194 809 220 C801 251 826 284 792 312 S779 349 766 375 C751 396 772 417 771 447",
];

export function ActOneOverviewArt({ knownRegionIds, positions, paths, state, content }: {
  knownRegionIds: readonly string[];
  positions: Readonly<Record<string, Point>>;
  paths: readonly string[];
  state: GameState;
  content: ContentIndex;
}) {
  return (
    <g aria-hidden="true" pointerEvents="none">
      <image href={backdrop} x={atlas.x} y={atlas.y} width={atlas.width} height={atlas.height}
        preserveAspectRatio="none" data-overview-terrain="act-i" />
      <g fill="none" strokeLinejoin="round" strokeLinecap="round" data-overview-waterways="">
        {waterways.map((d) => <path key={d} d={d} stroke="#534e34" strokeWidth="12" opacity=".8" />)}
        {waterways.map((d) => <path key={d} d={d} stroke="#71794f" strokeWidth="9.5" />)}
        {waterways.map((d) => <path key={d} d={d} stroke="#245e53" strokeWidth="7" />)}
        {waterways.map((d) => <path key={d} d={d} stroke="#428474" strokeWidth="3.5" />)}
        {waterways.map((d) => <path key={d} d={d} stroke="#8bbaa6" strokeWidth=".65" strokeDasharray="2 15 7 19" opacity=".78" />)}
      </g>
      <g fill="none" strokeLinejoin="round" strokeLinecap="round" data-overview-ground-trails="">
        {paths.map((d, index) => <path key={index} d={d} stroke="#604c2f" strokeWidth="5.6" opacity=".72" />)}
        {paths.map((d, index) => <path key={index} d={d} stroke="#a5804d" strokeWidth="3.8" opacity=".83" />)}
        {paths.map((d, index) => <path key={index} d={d} stroke="#ceaa73" strokeWidth="1.1" strokeDasharray="3 2 7 2" opacity=".68" />)}
      </g>
      {knownRegionIds.map((id) => {
        const point = positions[id];
        const isHollow = id === "amulet_hollow";
        const href = id === "village_bellhollow" ? bellhollow : terrain["../art/terrain/" + areaLayouts[id]?.terrain];
        if (!point || !isHollow && !href) return null;
        const width = widths[id] ?? 72;
        const height = width * 2 / 3;
        const tower = id === "wizard_tower_outer";
        const discoveries = isHollow || tower ? mapDiscoveries(state, content, id) : undefined;
        if (isHollow && state.flags.hollow_campsite_known && !discoveries?.has("poi_hollow_campsite")) {
          discoveries?.set("poi_hollow_campsite", "");
        }
        return (
          <svg key={id} x={point.x - width / 2} y={point.y - height * 2 / 3}
            width={width} height={height} viewBox={isHollow ? "0 0 1152 768" : "0 0 1536 1024"}
            overflow="hidden" data-overview-landmark={id} data-map-art={tower ? "tower" : undefined}>
            {isHollow && discoveries
              ? <HollowLandscape discoveries={discoveries} fullySurveyed={explorationProgress(state, id) === 100} />
              : <image href={href} width="1536" height="1024" data-overview-direct-tile="" />}
            {tower && !discoveries?.has("poi_tower_dry_cistern") && <CisternCover href={href} />}
          </svg>
        );
      })}
    </g>
  );
}
