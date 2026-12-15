import { memo, useMemo } from "react";
import { castLayers, type CastLook } from "./cast";
import manifest from "./art/player/clips.json";

const { size } = manifest;

/** Local origin is the contact point between both feet. Shared by the map, portraits and workshop. */
export const CastFrame = memo(function CastFrame({ look, frame }: { look: CastLook; frame: number }) {
  const art = useMemo(() => castLayers(look).map(({ slot, url, row, width, height }) => (
    <image key={slot} data-cast-layer={slot} href={url} y={-row * size}
      width={width * size} height={height * size} className="pixel-art" />
  )), [look]);
  return (
    <svg x={-24} y={-57} width={size} height={size} overflow="hidden" data-frame={frame}>
      <g transform={`translate(${-frame * size} 0)`}>{art}</g>
    </svg>
  );
});
