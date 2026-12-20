import type { BladeStyle } from "../model/types";
import manifest from "../ui/art/player/clips.json";
import sword from "../ui/art/player/sword.png";

const { columns, rows, size, clips, weapons } = manifest;

export function EquippedBlade({
  hand,
  style,
  angle = 0,
  scale = 1,
}: {
  hand: readonly [number, number];
  style: BladeStyle;
  angle?: number;
  scale?: number;
}) {
  const variant = weapons.indexOf(style);
  const cell = {
    x: (clips.armed.start % columns) * size,
    y: (Math.floor(clips.armed.start / columns) + variant * rows) * size,
  };
  // The armed sprite frame places the hilt at (30, 35) inside the cell.
  return (
    <g
      transform={`translate(${hand.join(" ")}) rotate(${angle}) scale(${scale})`}
      data-player-layer="weapon"
      data-variant={variant}
    >
      <svg
        x={-30}
        y={-35}
        width={size}
        height={size}
        viewBox={`${cell.x} ${cell.y} ${size} ${size}`}
        overflow="hidden"
      >
        <image
          href={sword}
          width={columns * size}
          height={rows * size * weapons.length}
          className="pixel-art"
        />
      </svg>
    </g>
  );
}
