import { Brush, pick, random, type XY, TAU } from "./brush.ts";
import { stairs, marble, block, rock } from "./stone.ts";
import { fern, flowers, crown, lime, lilac } from "./woods.ts";

import { lightShafts, type Distance } from "./land.ts";
import { LEAVES } from "../scenery.ts";

function wisteria(p: Brush, x: number, y: number, w: number) {
  const r = random(Math.floor(x * 71 + y * 134));
  crown(p, x, y, w, 10, lime, 1.3);
  p.motion = LEAVES;
  for (let j = 0; j < w * 0.32; j++) {
    const u = x - w + r(w * 2),
      h = 10 + r(39);
    p.stroke(
      [
        [u, y],
        [u - 4, y + h * 0.56],
        [u - 2, y + h],
      ],
      0x345445,
    );
    for (let k = 2; k < h; k += 3) {
      const a = u - Math.sin((k / h) * Math.PI) * 3,
        b = y + k;
      p.oval(a, b, 4 - (k / h) * 3, 3, pick(lilac, 3 + r(3)));
      p.box(a - 2, b - 1, 3, 2, pick(lilac, 6 + r(4)));
    }
  }
  p.motion = 0;
}
function column(p: Brush, x: number, y: number, h: number) {
  p.shadow(x, y, 39, 13);
  block(p, x - 29, y - 15, 58, 19);
  block(p, x - 24, y - 23, 48, 14, 1);
  block(p, x - 17, y - h, 34, h - 22);
  for (let j = 0; j < 5; j++) {
    const u = x - 14 + j * 6;
    p.box(u, y - h + 6, 3, h - 32, pick(marble, 3 - j * 0.25));
    p.box(u - 1, y - h + 6, 2, h - 32, pick(marble, 8 - j * 0.57));
  }
  for (let i = 0; i < h - 55; i += 30) p.box(x - 16, y - h + 25 + i, 33, 2, marble[2]);
  block(p, x - 22, y - h - 4, 44, 13);
  block(p, x - 26, y - h - 12, 52, 15, 0.5);
  if (h < 104) wisteria(p, x - 6, y - h - 9, 16);
}

function court(p: Brush, edge: Distance) {
  const r = random(854);
  // Paving stones along the approach are clipped to the playable trail.
  for (let y = 680; y < 1028; y += 16)
    for (let x = 586 + (y % 32); x < 902; x += 31) {
      const u = x + r(4);
      if (edge(u + 15, y + 8) > -4) continue;
      block(p, u, y, 31, 17, r(2) - 0.76);
      if (r() < 0.15) flowers(p, u, y, 3, true);
    }
  const pos = (a: number, w: number): XY => [767 + Math.cos(a) * w, 565 + Math.sin(a) * w * 0.536];
  for (let k = 10; k >= 0; k--) {
    const count = 8 + k * 4;
    for (let j = 0; j < count; j++) {
      const a = ((j + (k % 2) * 0.5) * TAU) / count,
        b = a + TAU / count;
      const outer = 23 * (k + 1),
        inner = k * 23;
      const top = [pos(a, outer), pos(b, outer), pos(b, inner), pos(a, inner), pos(a, outer)];
      p.poly(top, pick(marble, 4 + r(3)));
      p.stroke(top, 0x574857, 2);
      p.stroke([pos(a, outer - 2), pos(b, outer - 2)], pick(marble, 7 + r(2)));
      for (let i = 0; i < 6; i++) {
        const [x, y] = pos(a + r(b - a), inner + r(22));
        p.box(x, y, 2 + r(3), 2, pick(marble, 3 + r(5)));
      }
      if (k > 5 && r() < 0.24) {
        const [x, y] = pos(a, outer);
        for (let i = 0; i < 14; i++)
          p.oval(x + r(21) - 10, y + r(10) - 5, 1 + r(4), 1 + r(2), pick(lime, 2 + r(4)));
      }
    }
  }
  for (const [w, c] of [
    [115, 0x5c4146],
    [111, 0xdca565],
    [107, 0x365a5b],
    [94, 0xd8b571],
    [91, 0x645157],
    [87, 0xb79578],
  ]) {
    p.oval(767, 565, w, w * 0.535, c);
  }
  for (let j = 0; j < 16; j++) {
    const a = (j * TAU) / 16;
    const [x, y] = pos(a, 100);
    p.oval(x, y, 4, 3, 0xffdc83);
    p.stroke([pos(a, 16), pos(a, 87)], 0x72524d, 1);
  }
  for (let j = 0; j < 8; j++) {
    const a = (j * TAU) / 8;
    const tip = pos(a, j % 2 ? 69 : 91),
      base: XY = [767, 565];
    const l = pos(a - 0.41, 25),
      right = pos(a + 0.41, 25);
    p.poly([tip, l, base], 0x84f1cc);
    p.poly([tip, right, base], 0x278688);
    p.stroke([l, tip, right], 0x1f4b58, 2);
  }
  p.oval(767, 565, 19, 10, 0x754333);
  p.oval(767, 564, 15, 8, 0xffce71);
  p.oval(767, 564, 10, 6, 0x29b9ae);
}

function sanctuary(p: Brush) {
  const r = random(699);
  p.box(680, 110, 190, 117, 0x10283c);
  p.oval(775, 121, 94, 95, 0x10283c);
  p.light(775, 169, 112, 146, 0x0d8191, 0.66);
  for (let i = 0; i < 105; i++)
    p.box(690 + r(168), 60 + r(144), 1 + r(2), 1 + r(4), r() > 0.5 ? 0x36c0be : 0x328098);
  for (let j = 0; j < 5; j++)
    for (let k = 0; k < 9; k++) block(p, 641 + k * 30, 208 + j * 15, 30, 16, r(2) - 0.43);
  stairs(p, 772, 282, 148, 17, 11);
  for (const d of [-1, 1]) {
    for (let i = 0; i < 9; i++) {
      const u = 772 + d * (91 + i * 3.6);
      block(p, u - 13, 263 + i * 22, 26, 28, r(1.6) - 0.8);
      if (i % 4 === 0) block(p, u - 20, 240 + i * 22, 40, 36);
    }
    column(p, 774 + d * 91, 231, 119);
    column(p, 774 + d * 158, 251, 164);
  }
  const point = (a: number, s: number): XY => [774 + s * Math.cos(a), 117 - s * Math.sin(a)];
  for (let j = 0; j < 17; j++) {
    const a = (j * Math.PI) / 17,
      b = ((j + 1) * Math.PI) / 17,
      u = j === 8 ? 122 : 109;
    const pts = [point(a, u), point(b, u), point(b, 73), point(a, 73), point(a, u)];
    p.poly(pts, pick(marble, 4 + r(3)));
    p.stroke(pts, marble[1], 2);
    p.stroke([point(a, u - 3), point(b, u - 3)], marble[8], 3);
    p.stroke([point(a, 81), point(b, 81)], marble[3], 2);
    if (j % 3 === 0) p.stroke([point(a, 89), point(a + 0.08, 96), point(a + 0.15, 88)], marble[3], 2);
  }
  for (const [x, y, w] of [
    [609, 78, 41],
    [662, 55, 27],
    [856, 29, 32],
    [901, 99, 38],
    [938, 78, 36],
  ])
    wisteria(p, x, y, w);
  p.shadow(774, 226, 51, 12);
  block(p, 733, 216, 82, 14);
  block(p, 739, 193, 70, 26, -1);
  block(p, 733, 184, 82, 14, 0.5);
  p.oval(774, 188, 33, 6, 0x19485e);
  for (let j = 0; j < 5; j++) {
    const x = 746 + j * 14;
    p.stroke(
      [
        [x, 202],
        [x + 4, 208],
        [x, 214],
        [x - 4, 208],
        [x, 202],
      ],
      0x6ceddf,
      2,
    );
  }
  p.light(774, 170, 75, 93, 0x0bdeff, 0.57);
  p.poly(
    [
      [758, 181],
      [752, 151],
      [768, 166],
      [779, 122],
      [783, 160],
      [795, 144],
      [788, 180],
      [775, 190],
    ],
    0x23ecff,
  );
  p.poly(
    [
      [764, 182],
      [775, 153],
      [780, 173],
      [785, 163],
      [781, 182],
      [774, 188],
    ],
    0xe2ffff,
  );
  p.light(774, 176, 33, 46, 0xa2ffff, 0.48);
}

function chest(p: Brush) {
  p.shadow(1368, 477, 39, 9);
  p.oval(1368, 450, 32, 16, 0x2b1824);
  p.box(1336, 450, 65, 28, 0x2b1824);
  p.oval(1368, 450, 29, 14, 0x8b2922);
  p.box(1339, 453, 59, 22, 0x682022);
  p.box(1340, 441, 54, 6, 0xd05426);
  for (const y of [451, 472]) {
    p.box(1338, y, 61, 4, 0xce7629);
    p.box(1338, y, 60, 2, 0xffdb78);
  }
  for (const x of [1342, 1387]) {
    p.box(x, 441, 6, 34, 0xcf7d35);
    p.box(x, 442, 2, 31, 0xffdd6d);
    for (const y of [445, 458, 468]) p.box(x + 2, y, 2, 2, 0x492731);
  }
  p.box(1359, 449, 17, 15, 0x39222b);
  p.box(1360, 450, 15, 13, 0xffb632);
  p.oval(1367, 455, 3, 3, 0x421e22);
  p.box(1366, 457, 3, 4, 0x421e22);
  p.light(1367, 454, 53, 48, 0xffba42, 0.24);
}

export function ruins(p: Brush, edge: Distance) {
  court(p, edge);
  sanctuary(p);
  for (const [x, y, h] of [
    [363, 437, 104],
    [495, 442, 76],
    [523, 671, 89],
    [585, 762, 46],
    [1041, 526, 59],
    [1092, 441, 139],
    [1024, 699, 88],
    [965, 770, 38],
  ]) {
    column(p, x, y, h);
    flowers(p, x - 21, y + 5, 9, true);
    fern(p, x + 26, y + 2, 1.3);
  }
  for (const [x, y] of [
    [410, 311],
    [1116, 272],
    [1253, 792],
    [394, 858],
    [976, 904],
  ]) {
    rock(p, x, y, 41, 43);
    wisteria(p, x, y - 33, 30);
  }
  for (let i = 0; i < 6; i++) block(p, 1294 + i * 30, 383 + Math.abs(i - 2) * 9, 31, 45);
  wisteria(p, 1327, 395, 31);
  wisteria(p, 1446, 412, 27);
  chest(p);
  lightShafts(p, [
    [662, 184, 94, 332],
    [817, 558, 114, 325],
    [949, 176, 58, 266],
    [1295, 479, 71, 208],
  ]);
}
