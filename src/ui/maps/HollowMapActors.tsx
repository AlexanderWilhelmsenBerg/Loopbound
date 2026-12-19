import kestrel from "../art/hollow-map-actors/kestrel.webp";
import wren from "../art/hollow-map-actors/wren.webp";
import sentry from "../art/hollow-map-actors/sentry.webp";
import { EquippedBlade } from "../EquippedBlade";
import { game } from "../gameInstance";
import { clips, type Gender } from "../playerAnimation";
import { useFrame, usePlayer, useReducedMotion } from "../Sprite";
import type { MapPoint, WalkDirection } from "./hollowMovement";

type Crop = readonly [left: number, top: number, right: number, bottom: number];

// The left-facing views use the same registered footage mirrored at the feet.
const views: Record<WalkDirection, { index: number; mirror: boolean }> = {
  south: { index: 0, mirror: false }, southeast: { index: 1, mirror: false },
  east: { index: 2, mirror: false }, northeast: { index: 3, mirror: false },
  north: { index: 4, mirror: false }, northwest: { index: 3, mirror: true },
  west: { index: 2, mirror: true }, southwest: { index: 1, mirror: true },
};

const heroes = {
  girl: {
    id: "wren", url: wren,
    stand: [[157, 24, 307, 370], [538, 24, 684, 370], [920, 24, 1058, 371],
      [1304, 25, 1436, 370], [1682, 24, 1823, 367]],
    step: [[156, 425, 308, 769], [534, 425, 697, 770], [903, 424, 1080, 757],
      [1287, 425, 1455, 770], [1682, 425, 1824, 769]],
  },
  boy: {
    id: "kestrel", url: kestrel,
    stand: [[155, 27, 312, 368], [536, 27, 685, 372], [919, 27, 1054, 372],
      [1286, 29, 1425, 368], [1647, 21, 1801, 368]],
    step: [[154, 426, 317, 767], [524, 427, 691, 766], [896, 428, 1067, 749],
      [1269, 431, 1438, 766], [1645, 424, 1803, 765]],
  },
} satisfies Record<Gender, { id: string; url: string; stand: Crop[]; step: Crop[] }>;

const sentryFrames: readonly Crop[] = [
  [146, 52, 414, 678], [566, 52, 811, 682], [977, 49, 1163, 682],
  [1354, 53, 1588, 678], [1759, 48, 2026, 677],
];
const loweredGrips = [[8, -17], [8, -17], [3, -17], [7, -17], [8, -17]] as const;

function AtlasFrame({ id, url, atlasWidth, atlasHeight, crop, height, mirror }: {
  id: string; url: string; atlasWidth: number; atlasHeight: number; crop: Crop;
  height: number; mirror: boolean;
}) {
  const [left, top, right, bottom] = crop;
  const width = height * (right - left) / (bottom - top);
  return (
    <g transform={mirror ? "scale(-1 1)" : undefined}>
      <svg x={-width / 2} y={-height} width={width} height={height}
        viewBox={`${left} ${top} ${right - left} ${bottom - top}`} overflow="hidden">
        <image href={url} width={atlasWidth} height={atlasHeight} className="pixel-art"
          data-overworld-sprite={id} />
      </svg>
    </g>
  );
}

export function HollowMapHero({ position, direction, moving }: {
  position: MapPoint; direction: WalkDirection; moving: boolean;
}) {
  const reduced = useReducedMotion();
  const { pose, frame, gender } = usePlayer();
  const { loop, settings } = game().state;
  const surveying = pose === "walk" || pose === "run";
  const walking = moving || surveying;
  const manualFrame = useFrame("walk", reduced || !moving);
  const strideFrame = moving ? manualFrame - clips.walk.start : frame - clips[pose].start;
  const stepping = walking && !reduced && strideFrame % 4 >= 2;
  const armed = !walking && !loop.activeTask && pose !== "eat" && loop.worldState.has_sword === true;
  const { index, mirror } = views[direction];
  const actor = heroes[gender];
  return (
    <g transform={`translate(${position.x} ${position.y})`} pointerEvents="none"
      data-map-character="protagonist" data-character-variant={gender}
      data-facing={direction} data-pose={walking ? "walk" : armed ? "armed" : "idle"}>
      <ellipse cy="-1" rx="10" ry="2.5" fill="#281a17" opacity=".45" />
      <AtlasFrame id={actor.id} url={actor.url} atlasWidth={1983} atlasHeight={793}
        crop={actor[stepping ? "step" : "stand"][index]} height={49} mirror={mirror} />
      {armed && (
        <g transform={mirror ? "scale(-1 1)" : undefined}>
          <EquippedBlade hand={loweredGrips[index]} style={settings.bladeStyle} angle={104} scale={0.65} />
        </g>
      )}
    </g>
  );
}

export function HollowMapSentry({ position, direction }: { position: MapPoint; direction: WalkDirection }) {
  const { index, mirror } = views[direction];
  return (
    <g transform={`translate(${position.x} ${position.y})`} pointerEvents="none"
      data-map-character="sentry" data-facing={direction}>
      <ellipse cy="-1" rx="11" ry="2.5" fill="#281a17" opacity=".45" />
      <AtlasFrame id="sentry" url={sentry} atlasWidth={2172} atlasHeight={724}
        crop={sentryFrames[index]} height={54} mirror={mirror} />
    </g>
  );
}
