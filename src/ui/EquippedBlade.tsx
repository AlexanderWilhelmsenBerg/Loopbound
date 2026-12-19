import type { BladeStyle } from "../model/types";
import { bladeLayer, clips, columns, rows, size, sourceCell } from "./playerAnimation";

export function EquippedBlade({ hand, style, angle = 0, scale = 1 }: {
  hand: readonly [number, number]; style: BladeStyle; angle?: number; scale?: number;
}) {
  const blade = bladeLayer(style);
  const cell = sourceCell(clips.armed.start, blade.variant);
  // The armed sprite frame places the hilt at (30, 35) inside the cell.
  return (
    <g transform={`translate(${hand.join(" ")}) rotate(${angle}) scale(${scale})`}
      data-player-layer="weapon" data-variant={blade.variant}>
      <svg x={-30} y={-35} width={size} height={size}
        viewBox={`${cell.x} ${cell.y} ${size} ${size}`} overflow="hidden">
        <image href={blade.url} width={columns * size} height={rows * size * blade.count} className="pixel-art" />
      </svg>
    </g>
  );
}
