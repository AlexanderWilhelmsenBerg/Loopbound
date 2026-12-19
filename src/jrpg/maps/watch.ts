import { Brush, random, ramp, pick, type XY } from "./brush.ts";
import { braziers } from "./landmarks.ts";
import { fire } from "./hollow.ts";

import { fern, maple, tree, flowers } from "./woods.ts";
import { lightShafts } from "./land.ts";

const timber = ramp("160f21 321c29 502b25 743c29 96512e b56b35 d58843 e8a552 f4c57a ffe8a3");
function plank(p: Brush, x: number, y: number, w: number, h: number, level: number) {
  const r = random(Math.round(x * 95 + y * 817));
  p.motion = 0;
  p.box(x, y, w, h, timber[0]);
  p.box(x + 1, y + 1, w - 2, h - 3, pick(timber, level - 1.1));
  p.box(x + 1, y + 1, w - 4, h - 6, pick(timber, level));
  p.box(x + 1, y + 1, 2, h - 6, pick(timber, level + 1.9));
  p.box(x + 2, y + 1, w - 4, 2, pick(timber, level + 3));
  for (let j = 0; j < 6; j++)
    p.box(x + 2 + r(w - 5), y + 4 + r(h * 0.6), 1, h * 0.12 + r(h * 0.2), pick(timber, level + r(4) - 2));
}

function post(p: Brush, x: number, y: number, width: number, h: number) {
  const r = width * 0.5;
  plank(p, x - r, y - h, width, h, 4);
  p.oval(x, y - h, r, r * 0.42, timber[1]);
  p.oval(x, y - h - 1, r - 1, r * 0.39, timber[8]);
  if (r > 8) p.oval(x + 1, y - h - 1, r * 0.54, r * 0.25, timber[6]);
  for (const v of [y - h + 9, y - h + 13]) {
    p.box(x - r - 1, v, width + 2, 4, timber[2]);
    p.box(x - r - 1, v, width + 1, 2, timber[7]);
    p.box(x - r + 2, v, 3, 2, timber[9]);
  }
}

function rope(p: Brush, x: number, y: number, w: number) {
  const points: XY[] = [];
  for (let k = 0; k < 22; k++) points.push([x + (w * k) / 21, y + Math.sin((k * Math.PI) / 21) * 9]);
  p.stroke(points, timber[1], 5);
  p.stroke(points, timber[6], 3);
  p.stroke(
    points.map(([u, v]) => [u, v - 1]),
    timber[8],
  );
  for (let j = 1; j < 21; j += 2) {
    const [u, v] = points[j];
    p.stroke(
      [
        [u, v + 1],
        [u + 1, v - 1],
      ],
      timber[4],
    );
  }
}

function bridge(p: Brush) {
  const r = random(908);
  p.light(761, 627, 287, 94, 0x041125, 0.66);
  for (const d of [-1, 1]) {
    const x = 762 + d * 233;
    const strut: XY[] = [
      [x, 692],
      [x - d * 74, 615],
    ];
    p.stroke(strut, timber[1], 18);
    p.stroke(strut, timber[3], 11);
    post(p, x, 717, 29, 113);
  }
  p.box(487, 600, 550, 30, timber[0]);
  p.box(488, 609, 548, 14, timber[3]);
  p.box(488, 618, 548, 3, timber[5]);
  for (let j = 0; j < 46; j++) {
    const x = 487 + j * 12,
      y = 532 + Math.sin((j / 45) * Math.PI) * 7;
    plank(p, x, y + r(2), 12, 75 + r(6), 5 + r(2));
    for (const v of [y + 9, y + 62]) {
      p.box(x + 5, v, 2, 3, timber[2]);
      p.dot(x + 5, v, 0xffe49a);
    }
  }
  // Keep the rails outside the y=545..595 crossing. The two large
  // near-side posts sit in the cutouts at the ends of the bridge.
  for (const y of [538, 636]) {
    for (let i = 0; i <= 6; i++) {
      const x = 529 + i * 78;
      if (i < 6) rope(p, x, y - 32, 78);
      const large = i === 0 || i === 6;
      post(p, x, y + 6, large ? 30 : 9, large ? (y === 636 ? 65 : 51) : 43);
    }
  }
}

function fort(p: Brush) {
  p.shadow(229, 194, 213, 31);
  p.box(156, 35, 149, 168, 0x1c1625);
  for (let i = 0; i < 12; i++) {
    const w = 43 + i * 2;
    p.box(228 - w, 86 + i * 10, w * 2, 11, pick(timber, i * 0.42 + 1));
    p.box(229 - w, 87 + i * 10, w * 2, 2, pick(timber, i * 0.43 + 2));
  }
  for (let i = 0; i < 30; i++) {
    const x = i * 16 - 10;
    if (x > 153 && x < 288) continue;
    const y = 187 + Math.abs(x - 225) * 0.135,
      h = 109 + Math.sin(i * 12.27) * 9;
    plank(p, x, y - h, 17, h, 3 + (i % 3) * 0.6);
    p.poly(
      [
        [x, y - h + 2],
        [x + 8, y - h - 23],
        [x + 16, y - h + 1],
      ],
      timber[6],
    );
    p.poly(
      [
        [x + 8, y - h - 23],
        [x + 16, y - h + 1],
        [x + 10, y - h + 1],
      ],
      timber[3],
    );
    p.stroke(
      [
        [x, y - h],
        [x + 8, y - h - 23],
      ],
      timber[8],
      2,
    );
  }
  for (const x of [151, 300]) post(p, x, 203, 26, 160);
  for (const y of [58, 72]) {
    p.box(133, y, 191, 16, timber[1]);
    p.box(134, y + 2, 189, 10, timber[4]);
    p.box(136, y + 2, 185, 2, timber[7]);
    for (const x of [150, 300]) p.box(x, y + 6, 5, 4, timber[0]);
  }
  for (const [x, dir] of [
    [166, 1],
    [290, -1],
  ]) {
    for (let j = 0; j < 4; j++) plank(p, x + dir * 7 * j - 4, 90 + j * 3, 9, 116 - j * 6, 4 - j * 0.5);
    for (const y of [122, 184])
      p.stroke(
        [
          [x, y],
          [x + dir * 21, y - 3],
        ],
        0x302638,
        6,
      );
  }
  p.stroke(
    [
      [311, 29],
      [379, 29],
    ],
    timber[7],
    4,
  );
  p.poly(
    [
      [321, 31],
      [370, 31],
      [370, 137],
      [346, 112],
      [321, 137],
    ],
    0x681e30,
  );
  p.poly(
    [
      [324, 33],
      [367, 33],
      [367, 127],
      [346, 106],
      [324, 127],
    ],
    0xc33427,
  );
  p.poly(
    [
      [332, 33],
      [344, 33],
      [340, 108],
      [332, 114],
    ],
    0x962733,
  );
  p.stroke(
    [
      [325, 42],
      [345, 58],
      [366, 42],
      [366, 121],
    ],
    0xf6a542,
    2,
  );
  p.stroke(
    [
      [345, 63],
      [356, 79],
      [345, 94],
      [334, 79],
      [345, 63],
    ],
    0xffc45a,
    3,
  );
  for (const { x, y } of braziers) {
    p.shadow(x, y + 37, 20, 6);
    post(p, x, y + 38, 12, 33);
    p.poly(
      [
        [x - 20, y - 2],
        [x + 20, y - 2],
        [x + 10, y + 17],
        [x - 10, y + 17],
      ],
      0x201a2b,
    );
    p.box(x - 20, y - 1, 41, 4, 0x916039);
    for (let j = -2; j < 3; j++) p.box(x + 6 * j, y - 3, 2, 12, 0xe19437);
    fire(p, x, y);
  }
}

export function watch(p: Brush) {
  const r = random(133);
  for (const [x, y, w, n, dx] of [
    [249, 289, 66, 4, -4],
    [209, 346, 66, 7, -6],
    [172, 425, 69, 6, 8],
    [241, 507, 78, 6, 9],
  ]) {
    for (let j = 0; j < n; j++) {
      const u = x + j * dx,
        v = y + j * 10;
      const line: XY[] = [
        [u - w / 2, v + dx * 0.36],
        [u + w / 2, v - dx * 0.36],
      ];
      p.stroke(line, timber[2], 6);
      p.stroke(line, timber[5], 4);
      p.stroke(
        line.map(([a, b]) => [a, b - 2]),
        timber[8],
        2,
      );
      for (const side of [-1, 1]) p.box(u + side * w * 0.4, v - side * dx * 0.32, 3, 3, timber[3]);
    }
  }
  bridge(p);
  for (const [x, y, s] of [
    [38, 279, 0.91],
    [460, 278, 0.96],
    [1142, 468, 1.15],
    [1335, 346, 1.3],
    [1467, 760, 1.32],
    [333, 870, 1.17],
    [130, 740, 1.22],
  ]) {
    tree(p, x, y, s, maple, 1.36);
    fern(p, x + 27, y, 1.55);
    flowers(p, x - 12, y + 3, 9);
  }
  fort(p);
  for (let i = 0; i < 28; i++) fern(p, 491 + r(35), 631 + r(74), 0.43 + r(0.84));
  lightShafts(p, [
    [194, 257, 90, 292],
    [652, 508, 104, 257],
    [864, 392, 85, 222],
    [1346, 415, 117, 286],
  ]);
}
