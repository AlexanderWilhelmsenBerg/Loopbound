import { useId } from "react";
import { worldHour } from "../../engine/worldTime";

export interface MapLight {
  x: number;
  y: number;
  radius: number;
}

export function mapLighting(elapsedSec: number) {
  const hour = worldHour(elapsedSec);
  if (hour < 5 || hour >= 20) return { phase: "Night", night: 1, twilight: 0 };
  if (hour < 7) {
    const night = (7 - hour) / 2;
    return { phase: "Dawn", night, twilight: 1 - Math.abs(2 * night - 1) };
  }
  if (hour < 18) return { phase: "Day", night: 0, twilight: 0 };
  const night = (hour - 18) / 2;
  return { phase: "Dusk", night, twilight: 1 - Math.abs(2 * night - 1) };
}

export function MapLighting({ light, lights, width, height }: {
  light: ReturnType<typeof mapLighting>;
  lights: readonly MapLight[];
  width: number;
  height: number;
}) {
  const lampGradient = useId();
  if (!light.night && !light.twilight) return null;
  return (
    <g data-map-lighting={light.phase.toLowerCase()}>
      <rect width={width} height={height} fill="#d48a58" opacity={light.twilight * .19} />
      <rect width={width} height={height} fill="#182b53" opacity={light.night * .64} />
      {lights.length > 0 && (
        <>
          <defs>
            <radialGradient id={lampGradient}>
              <stop offset="0%" stopColor="#fff2c4" stopOpacity=".8" />
              <stop offset="38%" stopColor="#ffc16d" stopOpacity=".33" />
              <stop offset="100%" stopColor="#ffc16d" stopOpacity="0" />
            </radialGradient>
          </defs>
          <g opacity={light.night}>
            {lights.map(({ x, y, radius }, index) => (
              <circle key={index} data-map-light="" cx={x} cy={y} r={radius} fill={`url(#${lampGradient})`} />
            ))}
          </g>
        </>
      )}
    </g>
  );
}
