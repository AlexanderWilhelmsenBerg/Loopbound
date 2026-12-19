import { LEAVES } from "../scenery.ts";
import { Brush, pick, ramp, random, TAU, type Ramp, type XY } from "./brush.ts";

export const pine = ramp("08152a 0b2133 103745 0f4950 18615a 288065 499456 78b44e b6d455 e2e86b fff49a");
export const maple = ramp("17162e 321d32 522234 802e2e a53828 c04b23 df6927 f58f2a ffb437 ffe06a fff6a5");
export const lilac = ramp("0a1733 151b41 242559 32306b 533a87 7050a7 9260c6 b984df e2aff4 f6d7ff fffafe");
export const lime = ramp("102033 133039 1b4835 2e5d2a 537922 769428 9bbb32 c5d837 e3ed5d fff584 fffac4");
const bark = ramp("120f21 261727 3b2428 533032 6c4132 865234 ac683c d08645 f4b45a ffe28c");

// A crown is composed of sprays, each with its own shadow, light-facing
// leaves and a ragged edge. Use the same brush for low bushes and old trees.
export function crown(p: Brush, x: number, y: number, w: number, h: number, palette: Ramp, light = 0) {
  const r = random(Math.round(x * 1419 + y * 67 + w * 167));
  p.motion = LEAVES;
  p.oval(x, y, w * 0.86, h * 0.75, palette[0]);
  const sprays: XY[] = [];
  for (let i = 0; i < Math.max(9, (w * h) / 99); i++) {
    const a = r(TAU),
      radius = Math.sqrt(r());
    sprays.push([Math.cos(a) * w * radius, Math.sin(a) * h * radius]);
  }
  sprays.sort((a, b) => b[1] - a[1]);
  for (const [dx, dy] of sprays) {
    const a = x + dx,
      b = y + dy,
      u = 6 + r(8);
    const level = light + 2.8 - (1.8 * dy) / h - (1.35 * dx) / w + r(2.3);
    p.oval(a, b + 1, u, u * 0.64, pick(palette, level - 3.6));
    p.oval(a - 1, b - 2, u * 0.87, u * 0.51, pick(palette, level - 1.6));
    for (let k = 0; k < 19; k++) {
      const angle = k * 2.4,
        size = Math.sqrt(r());
      const tx = Math.cos(angle) * size,
        ty = Math.sin(angle) * size;
      const v = level - ty * 1.55 - tx * 0.76 + r(1.9) - 1;
      const px = a + tx * u,
        py = b + ty * u * 0.78,
        sign = tx > 0 ? 1 : -1;
      p.box(px - 2, py, 4, 3, pick(palette, v - 1.35));
      p.box(px - 2 + sign, py - 1, 4, 2, pick(palette, v));
      p.box(px - 1 + 2 * sign, py - 2, 2, 1, pick(palette, v + 0.3));
      if (r() < 0.38) p.box(px - 1, py - 1, 2, 1, pick(palette, v + 1.8));
    }
  }
  p.motion = 0;
}

export function fern(p: Brush, x: number, y: number, s = 1, shade = 0, palette = lime) {
  const r = random(Math.round(x * 74 + y * 121));
  p.shadow(x, y, 15 * s, 4 * s);
  p.motion = LEAVES;
  for (let f = 0; f < 8; f++) {
    const span = (f % 2 === 0 ? -1 : 1) * (21 - f * 2 + r(5)) * s,
      lift = (12 + f * 1.75 + r(5)) * s;
    for (let i = 0; i < 14; i++) {
      const t = i / 14,
        u = x + t * span,
        v = y - lift * t * (2.5 - 2 * t);
      const n = shade + 3 + f * 0.4 + Math.sin(t * 3.6) * 2.5;
      const size = s * (1.5 + Math.sin(t * Math.PI) * 2);
      p.box(u, v, 1.8, 2, pick(palette, n - 2));
      if (i % 2 === 1) continue;
      for (const side of [-1, 1]) {
        p.stroke(
          [
            [u, v],
            [u + side * size, v - size * 0.7],
          ],
          pick(palette, n - 2),
          2.7 * s,
        );
        p.stroke(
          [
            [u, v - 1],
            [u + side * size, v - size * 0.7 - 1],
          ],
          pick(palette, n + r(0.9)),
          1.5 * s,
        );
      }
    }
  }
  p.motion = 0;
}

export function flowers(p: Brush, x: number, y: number, n: number, violet = false) {
  const r = random(Math.round(x * 1234 + y));
  p.motion = LEAVES;
  for (let i = 0; i < n; i++) {
    const u = x + r(32) - 16,
      v = y + r(13) - 7,
      h = 3 + r(violet ? 15 : 7);
    p.stroke(
      [
        [u, v],
        [u - 2, v - h],
      ],
      0x366232,
      2,
    );
    p.box(u, v - 4, 4, 2, 0x9aba37);
    const palette = violet ? lilac : lime;
    const a = violet ? 3 : 1;
    for (let j = 0; j < a; j++) {
      const k = v - h + j * 3;
      p.box(u - 5, k, 6, 4, pick(palette, 4));
      const col = violet ? pick(palette, 6 + r(4)) : r() > 0.5 ? 0xfffcbd : 0xffca3c;
      p.box(u - 5, k - 1, 6, 2, col);
      p.box(u - 3, k - 3, 2, 5, col);
      p.box(u - 3, k - 1, 2, 2, violet ? 0xf4d7ff : 0xf88d2a);
    }
  }
  p.motion = 0;
}

// A tapered ribbon with sinuous bark ridges. Points run from root to tip.
export function limb(p: Brush, points: XY[], width: number, light = 0) {
  const r = random(Math.round(points[0][0] * 99 + points[0][1] + points[1][0]));
  const ridges = Array.from({ length: Math.ceil(width / 4) }, () => r(3.5) - 1.5);
  // Ease the joints. Bends and individual grain lines should not meet at
  // identical sharp corners, particularly on the ancient oak.
  const curve: XY[] = [points[0]];
  for (let i = 1; i < points.length; i++) {
    const [a, b] = points[i - 1],
      [x, y] = points[i];
    curve.push([a * 0.73 + x * 0.27, b * 0.73 + y * 0.27], [a * 0.27 + x * 0.73, b * 0.27 + y * 0.73]);
  }
  points = [...curve, points[points.length - 1]];
  const segments = points.length - 1;
  const path = (side: number, off: number) =>
    points.map(([x, y], i): XY => {
      const [u, v] = points[Math.max(0, i - 1)],
        [a, b] = points[Math.min(segments, i + 1)];
      const length = Math.hypot(a - u, b - v) || 1;
      const d =
        (side + 0.09 * Math.sin(i * 1.8 + off * 3) + 0.03 * Math.sin(i * 4 + off * 8)) *
        width *
        (1 - (0.92 * i) / segments) *
        0.5;
      return [x + ((b - v) * d) / length, y - ((a - u) * d) / length];
    });
  p.motion = 0;
  const sides = path(-1, 0).concat(path(1, 0).reverse());
  p.poly(sides, bark[1]);
  p.stroke(sides, bark[0], 3);
  for (let j = 0; j < ridges.length; j++) {
    const a = (2 * j) / ridges.length - 1,
      b = a + 2 / ridges.length;
    const n = 2.4 + light + Math.cos(a * 2.6 - 1.3) * 2 + ridges[j];
    const line = path(a, 2 * a);
    p.poly(line.concat(path(b, 2 * b).reverse()), pick(bark, n));
    p.stroke(line, pick(bark, n - 1.4), 1.6);
    if (r() < 0.7)
      p.stroke(
        path(a + 0.65 / ridges.length, 2 * a).slice(0, 2 + Math.floor(r(segments))),
        pick(bark, n + 1.8),
        1.5,
      );
  }
}

export function tree(p: Brush, x: number, y: number, s: number, palette = pine, light = 0) {
  const r = random(Math.round(x * 31 + y * 47));
  p.shadow(x, y, 61 * s, 16 * s);
  for (const sign of [-1, 1]) {
    for (let j = 0; j < 3; j++) {
      const w = (33 + r(39)) * s * sign;
      limb(
        p,
        [
          [x, y - 40 * s],
          [x + w * 0.24, y - 15 * s],
          [x + w * 0.6, y - 6 * s],
          [x + w, y + r(11) * s],
        ],
        (20 - j * 4) * s,
      );
    }
  }
  limb(
    p,
    [
      [x, y],
      [x - 4 * s, y - 34 * s],
      [x + 9 * s, y - 69 * s],
      [x - 4 * s, y - 114 * s],
      [x - 12 * s, y - 140 * s],
    ],
    52 * s,
    light * 0.5,
  );
  for (const d of [-1, 1]) {
    limb(
      p,
      [
        [x, y - 39 * s],
        [x + d * 19 * s, y - 73 * s],
        [x + d * 49 * s, y - 88 * s],
        [x + d * 63 * s, y - 122 * s],
      ],
      22 * s,
    );
  }
  for (let i = 0; i < 7; i++) {
    const u = (i % 2 === 0 ? -1 : 1) * (65 - i * 7);
    crown(
      p,
      x + u * s,
      y - (92 + i * 10 + r(12)) * s,
      (34 + r(24)) * s,
      (22 + r(14)) * s,
      palette,
      light + i * 0.34 - 0.44,
    );
  }
}
