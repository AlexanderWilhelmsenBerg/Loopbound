import { CastFrame } from "./CastFrame";
import { isCastId, recipes, type CastId } from "./cast";
import { clips } from "./playerAnimation";
import { useFrame, useReducedMotion } from "./Sprite";

function Idle({ actor }: { actor: CastId }) {
  // Stable offsets keep the square from blinking in unison on every render.
  const phase = Object.keys(recipes).indexOf(actor) % clips.idle.times.length;
  const frame = useFrame("idle", useReducedMotion(), phase);
  return <CastFrame look={recipes[actor]} frame={frame} />;
}

export function CastFigure({ actor }: { actor: CastId }) {
  return <>
    <ellipse cy="-1" rx="13" ry="3" fill="#251b19" opacity=".44" />
    <Idle actor={actor} />
  </>;
}

export function MapResident({ actor, x, y, left, name }: {
  actor: CastId; x: number; y: number; left?: boolean; name?: string;
}) {
  return (
    <g data-map-character={actor} data-map-art={name} pointerEvents="none"
      transform={`translate(${x} ${y}) scale(${left ? -0.58 : 0.58} 0.58)`}>
      <CastFigure actor={actor} />
    </g>
  );
}

export function CastPortrait({ actor }: { actor?: string }) {
  if (!actor || !isCastId(actor)) return null;
  return (
    <svg className="cast-portrait" data-portrait={actor} aria-hidden="true" viewBox="-19 -57 42 40"
      width="58" height="55" overflow="hidden">
      <Idle actor={actor} />
    </svg>
  );
}
