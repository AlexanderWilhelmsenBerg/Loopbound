import { Brush, pick, random, ramp, type XY } from "./brush.ts";
import { LEAVES } from "../scenery.ts";
import { lime } from "./woods.ts";
export const shale = ramp("0b1729 182234 243044 374155 4c5061 686471 85807d aca18f d2c093 fbe5af");
export const marble = ramp("1e2337 37334b 4e475d 696174 827984 9f938e bbaf9c d8c9ab f6dfaf fff7cb");

export function rock(p: Brush, x: number, y: number, w: number, h: number, moss = true, shade = 0) {
  const r = random(Math.round(x * 1081 + y * 59));
  const top = y - h;
  const pt = (u: number, v: number): XY => [x + u * w, top + v * h];
  const a = pt(-0.9, 0.43),
    b = pt(-0.52, 0.07),
    c = pt(0.27, 0),
    d = pt(0.76, 0.19),
    e = pt(0.94, 0.58);
  const f = pt(0.82, 0.94),
    g = pt(0.11, 1.02),
    k = pt(-0.8, 0.95),
    l = pt(-1, 0.7);
  const m = pt(-0.33, 0.34),
    n = pt(0.24, 0.39),
    o = pt(0.46, 0.32);
  const sides = [a, b, c, d, e, f, g, k, l, a];
  p.motion = 0;
  p.shadow(x, y - 2, w * 1.06, h * 0.16);
  p.poly(sides, shale[1]);
  p.stroke(sides, shale[0], 2);
  const face = (pts: XY[], v: number) => p.poly(pts, pick(shale, shade + v));
  face([a, b, c, d, o, n, m], 7);
  face([l, a, m, pt(-0.56, 0.74), k], 5);
  face([a, b, m], 8);
  face([m, n, g, k, pt(-0.39, 0.74)], 4.4);
  face([n, o, d, e, pt(0.6, 0.64), f, g], 3);
  p.stroke([b, m, n], pick(shale, 8 + shade), 2);
  if (w < 9) return;
  for (let i = 0; i < w * 0.54; i++) {
    const u = r(1.65) - 0.81,
      v = 0.41 + r(0.22);
    const tone = 4.8 - u * 2 + shade + r(3) - 1.5;
    p.stroke([pt(u, v), pt(u - 0.08, v + 0.14), pt(u - 0.09, 0.93 - r(0.13))], pick(shale, tone), 1 + r(2));
  }
  p.stroke([pt(-0.1, 0.9), pt(-0.22, 0.73), pt(-0.14, 0.55), pt(-0.18, 0.38)], shale[2], 1.5);
  if (moss) {
    p.motion = LEAVES;
    for (let i = 0; i < w * 2; i++) {
      const u = r(1.72) - 0.86,
        v = 0.095 + r(0.2) + u * u * 0.34 - 0.15 * r();
      const [a, b] = pt(u, v);
      const t = shade + 5 - u * 2 + r(4) - v * 9;
      p.oval(a, b + 2, 2 + r(4), 2 + r(3), pick(lime, t - 2));
      p.oval(a, b, 2 + r(3), 1 + r(2), pick(lime, t + 0.9));
      if (r() < 0.1)
        p.stroke(
          [
            [a, b],
            [a - 2, b + r(h * 0.38)],
          ],
          pick(lime, t - 1),
          2,
        );
    }
    p.motion = 0;
  }
}

// A dressed block with a bevel, chipped edge and pale top plane.
export function block(p: Brush, x: number, y: number, w: number, h: number, shade = 0) {
  const r = random(Math.round(x * 311 + y * 33));
  const c = (n: number) => pick(marble, n + shade);
  p.motion = 0;
  p.box(x, y, w, h, c(0));
  p.box(x + 1, y + 2, w - 2, h - 4, c(4));
  p.box(x + 2, y + 2, w - 6, h - 5, c(5));
  p.box(x + w - 4, y + 2, 3, h - 3, c(2));
  p.box(x + 2, y + 1, w - 4, Math.min(5, h * 0.26), c(7));
  p.box(x + 2, y + 2, w * 0.55, 1, c(9));
  for (let i = 0; i < w * 0.22; i++)
    p.box(x + 2 + r(w - 8), y + r(h - 5) + 2, 1 + r(3), 1 + r(2), c(r(4) + 3));
  if (r() < 0.45 && h > 13)
    p.stroke(
      [
        [x + w * 0.4, y],
        [x + w * 0.28, y + h * 0.4],
        [x + w * 0.43, y + h * 0.53],
        [x + w * 0.42, y + h * 0.8],
      ],
      c(2),
    );
}

export function stairs(p: Brush, x: number, y: number, w: number, count: number, step: number, dx = 0) {
  for (let i = 0; i < count; i++) {
    const u = x + dx * i,
      k = y + i * step,
      half = w * 0.5 + i * 1.2;
    for (let j = 0; j < 5; j++)
      block(p, u - half + j * half * 0.4, k, half * 0.4 + 1, step + 1, Math.sin(i + j * 7) * 0.8);
    p.box(u - half + 1, k + step - 4, 2 * half - 2, 2, 0x514453);
  }
}
