import type { Point } from "./content";
import type { scenery } from "./scenery";

export type Screen = Point & { width: number; height: number };
export type Art = ReturnType<typeof scenery>;
export type Brush = CanvasRenderingContext2D | OffscreenCanvasRenderingContext2D;
export function visible(box: Screen, x: number, y: number, radius: number) {
  return (
    x + radius >= box.x &&
    x - radius < box.x + box.width &&
    y + radius >= box.y &&
    y - radius < box.y + box.height
  );
}

export function mix(a: number, b: number, f: number) {
  const u = 256 - f;
  return (
    0xff000000 |
    ((((a & 0xff00ff) * u + (b & 0xff00ff) * f) >>> 8) & 0xff00ff) |
    ((((a & 0xff00) * u + (b & 0xff00) * f) >>> 8) & 0xff00)
  );
}
