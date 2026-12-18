import { useId } from "react";
import atlas from "./routeAtlas.json";
import backdrop from "../art/act-i-overview.webp";
import bellhollow from "../art/bellhollow-painted-village.webp";
import hollow from "../art/hollow-imagegen.webp";
import banditCamp from "../art/terrain/bandit_camp.webp";
import bellRelay from "../art/terrain/bell_relay.webp";
import briarLane from "../art/terrain/briar_lane.webp";
import charcoalRing from "../art/terrain/charcoal_ring.webp";
import creekFord from "../art/terrain/creek_ford.webp";
import fallenOak from "../art/terrain/fallen_oak.webp";
import forestPath from "../art/terrain/forest_path.webp";
import oldMill from "../art/terrain/old_mill.webp";
import orchardGate from "../art/terrain/orchard_gate.webp";
import orchardRow from "../art/terrain/orchard_row.webp";
import ridgeBeacon from "../art/terrain/ridge_beacon.webp";
import slateQuarry from "../art/terrain/slate_quarry.webp";
import witchClearing from "../art/terrain/witch_clearing.webp";
import towerOuter from "../art/terrain/wizard_tower_outer.webp";

type Point = { x: number; y: number };
type Miniature = { href: string; crop: string; scale?: number };

// All local art is 3:2. Crop in normalized 1536×1024 coordinates.
// Keep the broad landmark, not undiscovered stops or their loop-local state.
const miniatures: Record<string, Miniature> = {
  orchard_row: { href: orchardRow, crop: "96 155 1270 780" },
  orchard_gate: { href: orchardGate, crop: "310 220 960 605" },
  briar_lane: { href: briarLane, crop: "140 105 1240 820" },
  creek_ford: { href: creekFord, crop: "220 200 1060 660" },
  fallen_oak: { href: fallenOak, crop: "205 166 1140 750" },
  amulet_hollow: { href: hollow, crop: "452 225 610 490", scale: 1.1 },
  village_bellhollow: { href: bellhollow, crop: "90 105 1356 850", scale: 1.3 },
  forest_path: { href: forestPath, crop: "323 0 990 675" },
  bandit_camp: { href: banditCamp, crop: "160 115 1220 760", scale: 1.06 },
  wizard_tower_outer: { href: towerOuter, crop: "520 0 620 650", scale: 1.18 },
  witch_clearing: { href: witchClearing, crop: "673 65 730 600" },
  ridge_beacon: { href: ridgeBeacon, crop: "650 22 686 570" },
  old_mill: { href: oldMill, crop: "390 125 900 710" },
  bell_relay: { href: bellRelay, crop: "165 130 930 740" },
  slate_quarry: { href: slateQuarry, crop: "108 85 1320 780" },
  charcoal_ring: { href: charcoalRing, crop: "243 147 1080 718" },
};

export function ActOneOverviewArt({ knownRegionIds, positions }: {
  knownRegionIds: readonly string[];
  positions: Readonly<Record<string, Point>>;
}) {
  const gradient = useId();
  return (
    <g aria-hidden="true" pointerEvents="none">
      <defs>
        <radialGradient id={gradient}>
          <stop offset=".48" stopColor="white" />
          <stop offset=".76" stopColor="white" stopOpacity=".9" />
          <stop offset="1" stopColor="white" stopOpacity="0" />
        </radialGradient>
      </defs>
      <image href={backdrop} x={atlas.x} y={atlas.y} width={atlas.width} height={atlas.height}
        preserveAspectRatio="none" data-overview-terrain="act-i" />
      {knownRegionIds.map((id) => {
        const art = miniatures[id];
        const point = positions[id];
        if (!art || !point) return null;
        const width = 120 * (art.scale ?? 1);
        const height = 100 * (art.scale ?? 1);
        const x = point.x - width / 2;
        const y = point.y - height * .65;
        const maskId = `${gradient}-${id}`;
        return (
          <g key={id} mask={`url(#${maskId})`} data-overview-landmark={id}
            data-map-art={id === "wizard_tower_outer" ? "tower" : undefined}>
            <mask id={maskId} x={x} y={y} width={width} height={height} maskUnits="userSpaceOnUse" maskContentUnits="userSpaceOnUse">
              <ellipse cx={x + width / 2} cy={y + height / 2} rx={width / 2} ry={height / 2} fill={`url(#${gradient})`} />
            </mask>
            <svg x={x} y={y} width={width} height={height} viewBox={art.crop} preserveAspectRatio="xMidYMid slice">
              <image href={art.href} width="1536" height="1024" />
            </svg>
          </g>
        );
      })}
    </g>
  );
}
