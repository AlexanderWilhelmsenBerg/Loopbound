import { Brush, random, ramp, pick, type XY, TAU } from "./brush.ts";
import { campfire } from "./landmarks.ts";
import { LEAVES } from "../scenery.ts";
import { crown, limb, lime, pine, fern, flowers } from "./woods.ts";
import { rock } from "./stone.ts";
import { lightShafts } from "./land.ts";

const leather = ramp("231423 402125 663121 8b4627 af622b d5843b fdbd61 ffe299");

// The hearth renderer bends the hot pixels of this resting pose. The rim,
// wood and head of each torch remain fixed as the flame rises.
export function fire(p: Brush, x: number, y: number) {
  const r = random(x);
  p.motion = 0;
  p.light(x, y - 6, 66, 60, 0xff720c, 0.48);
  p.light(x, y - 12, 32, 36, 0xffca21, 0.56);
  for (let j = 0; j < 9; j++) {
    const u = x - 12 + j * 3,
      h = 12 + Math.sin(j * 0.41) * 14 + r(11),
      dir = j % 2 ? 1 : -1;
    const tip: XY = [u + dir * 3, y - h];
    p.poly(
      [
        [u - 3, y],
        [u - 5, y - h * 0.35],
        [u, y - h * 0.63],
        tip,
        [u + 4, y - h * 0.64],
        [u + 4, y - h * 0.35],
        [u + 3, y],
      ],
      0xff6215,
    );
    p.poly(
      [
        [u - 4, y],
        [u - 3, y - h * 0.35],
        [u + dir, y - h * 0.79],
        [u + 1, y - h * 0.43],
        [u + 4, y - h * 0.33],
        [u + 2, y],
      ],
      0xffb718,
    );
  }
  p.poly(
    [
      [x - 10, y - 1],
      [x - 6, y - 17],
      [x - 3, y - 10],
      [x + 2, y - 30],
      [x + 3, y - 11],
      [x + 10, y - 19],
      [x + 8, y - 4],
      [x + 4, y + 1],
    ],
    0xfff46d,
  );
  p.poly(
    [
      [x - 6, y - 2],
      [x - 4, y - 11],
      [x, y - 6],
      [x + 3, y - 18],
      [x + 6, y - 3],
      [x + 1, y],
    ],
    0xfffdd1,
  );
  p.light(x, y - 5, 21, 26, 0xffee83, 0.46);
  for (let i = 0; i < 11; i++) p.box(x - 10 + r(19), y - 19 - r(27), 1 + r(1.2), 2, 0xffdf54);
}

function campsite(p: Brush) {
  const r = random(356);
  for (let i = 0; i < 54; i++) {
    const x = 529 + r(446),
      y = 553 + r(224);
    if (Math.hypot((x - 752) / 238, (y - 668) / 116) < 1 && Math.hypot((x - 822) / 132, (y - 666) / 51) > 1)
      flowers(p, x, y, 1 + r(4));
  }
  const { x: cx, y: cy } = campfire;
  p.shadow(cx, cy + 7, 35, 15);
  p.oval(cx, cy + 4, 25, 13, 0x492328);
  p.oval(cx, cy + 3, 20, 10, 0xc54b16);
  for (let i = 0; i < 14; i++) {
    const a = TAU * (i / 14);
    rock(p, cx + Math.cos(a) * 24, cy + 6 + Math.sin(a) * 12, 5 + r(3), 7 + r(4), false, 1);
  }
  for (let i = -2; i <= 2; i++) {
    const x = cx + i * 8,
      y = cy + 10 - Math.abs(i) * 3;
    p.stroke(
      [
        [x, y],
        [cx + i * 2, cy - 6],
      ],
      0x351726,
      6,
    );
    p.stroke(
      [
        [x - 1, y - 1],
        [cx + i * 2 - 1, cy - 6],
      ],
      0x9e4319,
      3,
    );
    p.oval(x, y, 3, 2, 0xe3903a);
    p.oval(x + 1, y, 2, 1, 0x613321);
  }
  fire(p, cx, cy);
  // A rolled wool blanket and a leather satchel with straps and a brass clasp.
  p.shadow(893, 670, 57, 13);
  for (const [width, c, dy] of [
    [28, leather[0], 0],
    [25, 0x94502f, 0],
    [21, 0xd48c53, -2],
    [13, 0xffcf91, -5],
    [4, 0xffe4b6, -8],
  ]) {
    p.stroke(
      [
        [855, 653 + dy],
        [894, 667 + dy],
      ],
      c,
      width,
    );
    p.oval(855, 653 + dy, width * 0.43, width * 0.5, c);
  }
  for (const x of [860, 883]) {
    const y = 653 + (x - 855) * 0.36;
    p.stroke(
      [
        [x + 6, y - 11],
        [x + 1, y - 6],
        [x - 3, y + 3],
        [x - 4, y + 11],
      ],
      0x833521,
      5,
    );
    p.stroke(
      [
        [x + 6, y - 11],
        [x + 1, y - 6],
        [x - 3, y + 3],
      ],
      0xd86b31,
      3,
    );
    p.stroke(
      [
        [x + 7, y - 11],
        [x + 2, y - 6],
      ],
      0xffb95d,
      2,
    );
  }
  for (let j = 0; j < 5; j++) p.oval(897, 669, 11 - j * 2.1, 12 - j * 2.1, j % 2 ? 0xf7cd8a : 0x84452c);
  p.stroke(
    [
      [911, 635],
      [913, 625],
      [922, 624],
      [927, 636],
    ],
    leather[0],
    5,
  );
  p.stroke(
    [
      [911, 634],
      [914, 625],
      [921, 625],
      [925, 632],
    ],
    leather[5],
    2,
  );
  p.poly(
    [
      [900, 672],
      [900, 645],
      [905, 633],
      [915, 629],
      [933, 632],
      [940, 641],
      [946, 666],
      [938, 674],
      [915, 678],
    ],
    leather[0],
  );
  p.poly(
    [
      [903, 670],
      [903, 642],
      [911, 633],
      [931, 634],
      [938, 640],
      [943, 665],
      [934, 671],
      [914, 674],
    ],
    leather[3],
  );
  p.poly(
    [
      [904, 640],
      [913, 633],
      [928, 634],
      [933, 643],
      [930, 651],
      [915, 657],
      [903, 650],
    ],
    leather[5],
  );
  p.stroke(
    [
      [903, 649],
      [914, 656],
      [931, 651],
      [933, 639],
    ],
    leather[1],
    3,
  );
  p.stroke(
    [
      [905, 639],
      [913, 633],
      [927, 634],
    ],
    leather[6],
    2,
  );
  p.stroke(
    [
      [932, 644],
      [935, 669],
    ],
    leather[1],
    3,
  );
  for (const x of [907, 924]) {
    p.box(x, 640, 5, 29, leather[2]);
    p.box(x, 642, 2, 24, leather[4]);
    p.box(x - 1, 652, 7, 6, leather[7]);
    p.box(x + 1, 653, 3, 3, leather[2]);
  }
  p.box(914, 652, 6, 11, leather[1]);
  p.box(915, 655, 5, 5, leather[6]);
  p.light(870, 641, 61, 48, 0xffd56f, 0.13);
  rock(p, 929, 783, 34, 35, true);
  fern(p, 946, 759, 1.25);
  fern(p, 965, 733, 1.42);
  flowers(p, 898, 784, 9, true);
  for (const [x, y] of [
    [949, 777],
    [958, 769],
    [955, 781],
  ]) {
    p.box(x - 1, y - 5, 3, 7, 0xffde96);
    p.oval(x, y - 6, 5, 3, 0xab2e1e);
    p.oval(x - 1, y - 7, 4, 2, 0xff8e20);
    p.box(x - 2, y - 9, 3, 2, 0xffed9e);
  }
}

function thorns(p: Brush) {
  p.oval(354, 161, 109, 70, 0x101c2a);
  for (const d of [-1, 1]) {
    treeColumn(p, 353 + d * 89, 235, d);
    fern(p, 353 + d * 65, 238, 1.25);
    flowers(p, 353 + d * 80, 245, 9, true);
  }
  for (let i = 0; i < 8; i++) {
    const line: XY[] = [];
    for (let j = 0; j <= 30; j++) {
      const a = j * 0.23 + i * 5.24;
      line.push([271 + j * 5.5 + Math.sin(a) * 15, 114 + i * 12 + Math.sin(a * 1.34) * 24]);
    }
    p.stroke(line, 0x191320, 10);
    p.stroke(line, i % 2 ? 0x664628 : 0x485324, 6);
    p.stroke(
      line.map(([x, y]) => [x, y - 2]),
      i % 2 ? 0xbc7331 : 0xa8a437,
      2,
    );
    for (let j = 1; j < 30; j += 4) {
      const [x, y] = line[j],
        dir = (j + i) % 2 === 0 ? -1 : 1;
      p.poly(
        [
          [x - 3, y],
          [x + 4, y + dir * 2],
          [x + dir * 7, y - dir * 13],
        ],
        0xe1b356,
      );
      p.stroke(
        [
          [x + 3, y],
          [x + dir * 7, y - dir * 13],
        ],
        0x7a432a,
        2,
      );
    }
  }
}
function treeColumn(p: Brush, x: number, y: number, d: number) {
  limb(
    p,
    [
      [x, y],
      [x + d * 11, y - 72],
      [x - d * 17, y - 139],
      [x + d * 31, y - 243],
    ],
    79,
  );
  crown(p, x, y - 173, 82, 49, pine, 0.65);
}

function oak(p: Brush) {
  const r = random(672);
  p.shadow(758, 428, 151, 36);
  // The dark doorway sits between the two halves of the trunk.
  p.oval(758, 273, 74, 117, 0x241323);
  for (const d of [-1, 1]) {
    for (let j = 0; j < 3; j++) {
      limb(
        p,
        [
          [758 + d * 25, 286],
          [758 + d * (51 + j * 17), 210 - j * 16],
          [758 + d * (139 + j * 29), 177 - j * 16],
          [758 + d * (187 + j * 35), 117 - j * 30],
          [758 + d * (220 + j * 31), 85 - j * 36],
        ],
        93 - j * 16,
        1,
      );
    }
    limb(
      p,
      [
        [758 + d * 63, 410],
        [758 + d * 68, 343],
        [758 + d * 38, 262],
        [758 + d * 26, 165],
        [758 + d * 52, 91],
        [758 + d * 31, -51],
      ],
      124,
      1,
    );
  }
  for (let i = 0; i < 25; i++) {
    const x = 758 + r(475) - 237,
      y = 10 + r(93) + Math.abs(x - 758) * 0.16;
    crown(p, x, y, 55 + r(50), 32 + r(30), i % 3 ? pine : lime, 1.85 - y / 76);
  }
  for (const d of [-1, 1]) {
    for (let j = 0; j < 5; j++) {
      const root: XY[] = [
        [758 + d * 29, 188 + j * 12],
        [758 + d * 54, 269 + j * 9],
        [758 + d * (69 + 12 * (4 - j)), 338 + j * 16],
        [758 + d * (125 + 20 * (4 - j)), 354 + j * 22],
        [758 + d * (169 + 19 * (4 - j)), 396 + j * 19],
      ];
      limb(p, root, 65 - j * 3, 1.1);
      if (j < 4) crown(p, root[3][0], root[3][1] - 18, 23, 8, lime, 1);
      fern(p, root[4][0], root[4][1], 1.5);
      flowers(p, root[4][0], root[4][1] + 7, 7, true);
    }
  }
  for (let j = 0; j < 9; j++) {
    const col = pick(leather, 4 - j * 0.53);
    p.oval(758, 357, 61 - j * 2, 64 - j * 3, col);
    p.box(697 + j * 2, 353, 122 - j * 4, 69, col);
  }
  for (let y = 386; y < 432; y++) {
    const w = 44 + (y - 386) * 0.27;
    p.box(758 - w, y, 2 * w, 1, pick(leather, (y - 386) / 9 + r(0.85) - 0.65));
    for (let j = 0; j < 5; j++)
      p.box(758 - w + r(w * 2), y, 1 + r(5), 1, pick(leather, (y - 386) / 8 + r(2) - 1.5));
  }
  p.light(758, 425, 54, 40, 0xf09236, 0.38);
  for (const d of [-1, 1]) {
    for (let i = 0; i < 7; i++) {
      const x = 758 + d * (88 + r(100)),
        y = 143 + r(57);
      crown(p, x, y, 27 + r(29), 17 + r(11), i % 3 ? pine : lime, 1.3);
    }
    for (let i = 0; i < 5; i++) {
      const x = 758 + d * (95 + i * 18),
        y = 355 + i * 14;
      crown(p, x, y, 20, 8, lime, 1);
      fern(p, x - d * 5, y + 5, 0.75);
    }
  }
  for (const d of [-1, 1]) {
    limb(
      p,
      [
        [758 + d * 85, 446],
        [758 + d * 63, 392],
        [758 + d * 58, 344],
        [758 + d * 38, 302],
        [758 - d * 21, 269],
      ],
      51,
      1.5,
    );
    limb(
      p,
      [
        [758 + d * 64, 406],
        [758 + d * 80, 437],
        [758 + d * 128, 451],
        [758 + d * 171, 477],
      ],
      32,
      0.8,
    );
    fern(p, 758 + d * 93, 451, 1.2);
    flowers(p, 758 + d * 84, 456, 5);
    for (let j = 0; j < 5; j++) crown(p, 758 + d * (j * 16 + 7), 263 + j * j * 3.3, 19, 6, lime, 1.2);
  }
  // Small glowing growths in the cleft.
  p.motion = LEAVES;
  for (let i = 0; i < 40; i++) {
    const x = 758 + r(156) - 78,
      y = 226 + r(54);
    p.box(x, y, 2, 3, 0xffdd5a);
    p.light(x, y, 9, 9, 0xffc515, 0.38);
  }
  p.motion = 0;
}

export function hollow(p: Brush) {
  thorns(p);
  oak(p);
  campsite(p);
  crown(p, 1091, 479, 62, 32, pine, 1.25);
  lightShafts(p, [
    [672, 228, 119, 259],
    [848, 598, 109, 268],
    [545, 662, 70, 201],
    [1284, 302, 89, 271],
  ]);
}
