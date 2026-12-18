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
type Footprint = "clearing" | "fields" | "ridge" | "water";
type Miniature = { href: string; crop: string; scale?: number; shape: Footprint; light?: number };

// Different silhouettes let meadow, rock and stream edges break differently
// into the master terrain. Keep a feather on the boundaries, not a badge rim.
const footprints: Record<Footprint, string> = {
  clearing: "M14 36 Q23 14 47 12 Q58 5 76 19 Q87 27 90 50 Q95 64 78 77 Q70 89 49 86 Q34 93 22 79 Q9 72 13 56 Q4 45 14 36Z",
  fields: "M7 39 Q21 32 23 23 Q35 13 56 16 Q71 7 84 24 Q91 33 92 58 Q88 72 76 74 Q66 90 44 84 Q25 92 15 73 Q6 57 7 39Z",
  ridge: "M13 48 Q25 35 36 22 Q46 16 52 9 Q62 8 72 24 Q83 20 87 41 Q98 51 82 61 Q81 78 63 86 Q45 86 30 79 Q16 80 11 65 Q5 59 13 48Z",
  water: "M10 46 Q16 29 31 36 Q40 30 49 17 Q57 12 69 19 Q88 19 86 36 Q100 48 83 59 Q73 72 62 72 Q50 90 33 84 Q14 87 13 67 Q5 60 10 46Z",
};

// All local art is 3:2. Crop in normalized 1536×1024 coordinates.
// Keep the broad landmark, not undiscovered stops or their loop-local state.
const miniatures: Record<string, Miniature> = {
  orchard_row: { href: orchardRow, crop: "96 155 1270 780", shape: "fields" },
  orchard_gate: { href: orchardGate, crop: "310 220 960 605", shape: "fields" },
  briar_lane: { href: briarLane, crop: "140 105 1240 820", shape: "clearing" },
  creek_ford: { href: creekFord, crop: "220 200 1060 660", shape: "water", light: .88 },
  fallen_oak: { href: fallenOak, crop: "205 166 1140 750", shape: "clearing" },
  amulet_hollow: { href: hollow, crop: "452 225 610 490", scale: 1.1, shape: "clearing" },
  village_bellhollow: { href: bellhollow, crop: "90 105 1356 850", scale: 1.3, shape: "fields", light: .88 },
  forest_path: { href: forestPath, crop: "323 0 990 675", shape: "clearing" },
  bandit_camp: { href: banditCamp, crop: "160 115 1220 760", scale: 1.06, shape: "clearing", light: .84 },
  wizard_tower_outer: { href: towerOuter, crop: "520 0 620 650", scale: 1.18, shape: "ridge" },
  witch_clearing: { href: witchClearing, crop: "673 65 730 600", shape: "clearing", light: .89 },
  ridge_beacon: { href: ridgeBeacon, crop: "650 22 686 570", shape: "ridge" },
  old_mill: { href: oldMill, crop: "390 125 900 710", shape: "water" },
  bell_relay: { href: bellRelay, crop: "165 130 930 740", shape: "water" },
  slate_quarry: { href: slateQuarry, crop: "108 85 1320 780", shape: "ridge", light: .86 },
  charcoal_ring: { href: charcoalRing, crop: "243 147 1080 718", shape: "clearing" },
};

export function ActOneOverviewArt({ knownRegionIds, positions }: {
  knownRegionIds: readonly string[];
  positions: Readonly<Record<string, Point>>;
}) {
  const feather = useId();
  const fade = useId();
  return (
    <g aria-hidden="true" pointerEvents="none">
      <defs>
        <filter id={feather} filterUnits="userSpaceOnUse" x="0" y="0" width="100" height="100">
          <feGaussianBlur stdDeviation="5.4" />
        </filter>
        <radialGradient id={fade} gradientUnits="userSpaceOnUse" cx="50" cy="49" r="50">
          <stop offset=".36" stopColor="white" />
          <stop offset=".73" stopColor="white" stopOpacity=".77" />
          <stop offset="1" stopColor="white" stopOpacity=".05" />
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
        const maskId = `${feather}-${id}`;
        return (
          <g key={id} mask={`url(#${maskId})`} data-overview-landmark={id}
            data-map-art={id === "wizard_tower_outer" ? "tower" : undefined}>
            <mask id={maskId} x={x} y={y} width={width} height={height} maskUnits="userSpaceOnUse" maskContentUnits="userSpaceOnUse" style={{ maskType: "alpha" }}>
              <path d={footprints[art.shape]} transform={`translate(${x} ${y}) scale(${width / 100} ${height / 100})`}
                filter={`url(#${feather})`} fill={`url(#${fade})`} />
            </mask>
            <svg x={x} y={y} width={width} height={height} viewBox={art.crop} preserveAspectRatio="xMidYMid slice">
              <image href={art.href} width="1536" height="1024"
                style={{ filter: `saturate(.9) brightness(${art.light ?? .94})` }} />
            </svg>
          </g>
        );
      })}
    </g>
  );
}
