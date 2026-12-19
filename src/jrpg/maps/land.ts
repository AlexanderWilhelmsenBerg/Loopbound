import type { Zone } from "../content.ts";
import { outlines } from "../ground.ts";
import { WIDTH as W, HEIGHT as H, LEAVES } from "../scenery.ts";
import { Brush, random, noise, ramp, pick, clamp, tint } from "./brush.ts";

// Distance in world pixels from the walkable outline, negative inside.
// Two sweeps give an eight-neighbour distance field for banks and verges.
export function verge(zone: Zone) {
  const mask = new Brush();
  mask.poly(outlines[zone][0], 1);
  const d = new Float32Array(W * H).fill(2048);
  for (const step of [1, -1]) {
    const up = step * W;
    for (let i = step === 1 ? W + 1 : d.length - W - 2; i > W && i < d.length - W - 1; i += step) {
      if (mask.color[i] !== mask.color[i - step] || mask.color[i] !== mask.color[i - up]) d[i] = 0;
      else
        d[i] = Math.min(
          d[i],
          1 + Math.min(d[i - step], d[i - up]),
          Math.SQRT2 + Math.min(d[i - up - 1], d[i - up + 1]),
        );
    }
  }
  for (let i = 0; i < d.length; i++) if (mask.color[i]) d[i] = -d[i];
  return (x: number, y: number) =>
    d[Math.round(Math.max(2, Math.min(H - 3, y))) * W + Math.round(Math.max(2, Math.min(W - 3, x)))];
}
export type Distance = ReturnType<typeof verge>;
const grass = ramp("102334 173538 204634 335a35 496d31 667e30 8b9c30 b3bb39 d7d447 efe366");
const stone = ramp("453854 615061 7c686d 977b75 bda084 d5b791 e8cd9e ffe5af");
const loam = ramp("613e3a 865035 a86239 c47e46 d99251 e8a960 f1bb73 f8c983 ffd992 ffe8a8");
export function ground(p: Brush, zone: Zone, edge: Distance) {
  const r = random(631);
  const court = zone === "ruins";
  for (let y = 0, i = 0; y < H; y++)
    for (let x = 0; x < W; x++, i++) {
      const d = edge(x, y);
      const clearing = zone === "hollow" && x > 482 && x < 1024 && y > 520 && y < 814;
      const broad = noise(x, y * 1.45, 71),
        fine = noise(x, y * 1.6, 11);
      const dapples = noise(x - y * 0.36, y * 1.7, 33) + fine * 0.42;
      const sun = (broad - 0.54) * 2 + (dapples - 0.75) * 3.2;
      const bank = d + fine * 6 + noise(x, y, 3) * 3 - 7;
      if (
        bank < 0 &&
        (!clearing || d > -16 || Math.hypot((x - 780) / 78, (y - 665) / 45) + 0.45 * fine < 1.12)
      ) {
        const paving = court && (y > 675 || x < 1022);
        const n = 4.8 + sun * 0.8 + clamp(-bank / 12) * 1.3 + fine + r(0.44) - (bank > -5 ? 1.7 : 0);
        p.color[i] = pick(paving ? stone : loam, n - (paving ? 1.7 : 0));
      } else {
        const meadow = clearing && d < -12;
        const shade = clamp((d - 7) / 72);
        const n = 5.4 + sun + fine * 1.5 + r(0.5) - shade * 5.5 - (court ? 1 : 0) + (meadow ? 0.55 : 0);
        p.color[i] = pick(grass, n);
        p.material[i] = LEAVES;
      }
    }
  // Broken strokes follow the ground plane. Grass tufts cast short shadows
  // and share a colour with their patch, even in a shaft of light.
  for (let n = 0; n < 54500; n++) {
    const x = Math.floor(r(W)),
      y = Math.floor(r(H)),
      i = y * W + x;
    const c = p.color[i];
    if (p.material[i] === LEAVES) {
      p.motion = LEAVES;
      const size = 2 + r(4);
      p.box(x - 1, y, size + 1, 2, tint(c, 0x122636, 0.32));
      for (let j = 0; j < 3; j++) {
        const a = x + r(5),
          h = size * (0.4 + r(0.85)),
          dx = r(5) - 2;
        const blade = tint(c, r() > 0.25 ? 0xf2ef67 : 0x074340, r(0.39));
        p.stroke(
          [
            [a, y],
            [a + dx * 0.4, y - h * 0.68],
            [a + dx, y - h],
          ],
          blade,
          1 + r(1.3),
        );
      }
    } else if (r() < 0.38) {
      p.motion = 0;
      const k = 1 + r(4);
      p.box(x, y, k + 1, 1 + r(1.8), tint(c, 0x70343a, r(0.33)));
      if (r() < 0.34) p.box(x, y - 1, k * 0.7, 1, tint(c, 0xfff2bf, 0.6));
    }
  }
  p.motion = 0;
}

// Thin slanting breaks in the canopy, clipped by pockets of shade.
export function lightShafts(p: Brush, beams: [number, number, number, number][]) {
  for (const [cx, cy, rx, ry] of beams) {
    for (let y = Math.max(0, cy - ry); y < Math.min(H, cy + ry); y++) {
      const centre = cx + (y - cy) * 0.49;
      for (let x = Math.max(0, Math.floor(centre - rx)); x < Math.min(W, centre + rx); x++) {
        const t = (x - centre) / rx;
        const d = 1 - t * t - ((y - cy) / ry) ** 2;
        if (d > 0) {
          const v = (0.08 + 0.15 * noise(x - y * 0.49, 0, 17) + 0.08 * noise(x, y, 31)) * d * d;
          p.color[y * W + x] = tint(p.color[y * W + x], 0xffec97, v);
        }
      }
    }
  }
}
