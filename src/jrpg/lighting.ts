import { hearths } from "./fire";
import type { Landscape } from "./scenery";
import { visible, type Brush, type Screen } from "./pixels";
import { breeze } from "./wind";

// Ellipses in full-size world space. The fixed centres pin the light to
// gaps in the canopy and individual banks as the camera follows the hero.
type Pool = [x: number, y: number, rx: number, ry: number];
const sun: Record<Landscape, Pool[]> = {
  hollow: [
    [645, 619, 88, 36],
    [859, 739, 107, 31],
    [544, 711, 59, 23],
    [955, 591, 55, 22],
    [739, 440, 96, 37],
    [494, 281, 55, 19],
    [376, 309, 49, 21],
    [234, 501, 83, 23],
    [1110, 693, 80, 27],
    [1324, 459, 70, 18],
    [1177, 350, 31, 17],
  ],
  watch: [
    [226, 187, 71, 34],
    [272, 274, 104, 23],
    [333, 582, 111, 41],
    [427, 631, 48, 20],
    [1115, 557, 105, 33],
    [1260, 450, 61, 25],
    [1415, 404, 97, 24],
    [507, 780, 43, 19],
  ],
  ruins: [
    [478, 268, 75, 26],
    [797, 259, 111, 22],
    [614, 520, 157, 36],
    [842, 670, 107, 33],
    [923, 416, 66, 17],
    [763, 827, 48, 21],
    [1186, 571, 83, 24],
    [1343, 486, 50, 15],
  ],
  spring: [
    [625, 342, 99, 28],
    [883, 170, 118, 35],
    [449, 712, 129, 39],
  ],
  gate: [
    [224, 382, 94, 37],
    [405, 519, 141, 29],
    [1411, 337, 61, 21],
  ],
};

const banks: Partial<Record<Landscape, Pool[]>> = {
  hollow: [
    [1229, 378, 52, 18],
    [1428, 426, 50, 17],
    [1486, 314, 25, 32],
    [1343, 241, 30, 23],
  ],
  watch: [
    [610, 363, 47, 46],
    [857, 465, 46, 42],
    [601, 729, 44, 58],
    [865, 763, 39, 43],
    [684, 129, 42, 39],
  ],
  ruins: [
    [1273, 344, 29, 23],
    [1392, 281, 26, 58],
    [1173, 414, 28, 22],
    [247, 428, 33, 33],
    [184, 752, 29, 55],
  ],
  spring: [
    [742, 561, 72, 31],
    [1254, 851, 85, 28],
    [880, 871, 43, 29],
  ],
};

function pool(c: Brush, x: number, y: number, rx: number, ry: number, rgb: string, alpha: number, angle = 0) {
  c.save();
  c.translate(x, y);
  c.rotate(angle);
  c.scale(rx, ry);
  const radial = c.createRadialGradient(0, 0, 0, 0, 0, 1);
  radial.addColorStop(0, "rgba(" + rgb + ",1)");
  radial.addColorStop(0.46, "rgba(" + rgb + ",0.48)");
  radial.addColorStop(1, "rgba(" + rgb + ",0)");
  c.fillStyle = radial;
  c.globalAlpha = alpha;
  c.fillRect(-1, -1, 2, 2);
  c.restore();
}

// Draw after the actors, before the HUD. The light falling on a hero is
// the same light that catches the path or the planks beneath their feet.
export function illuminate(c: Brush, scene: Landscape, view: Screen, t: number) {
  c.save();
  for (const [x, y, w, h] of sun[scene]) {
    if (!visible(view, x, y, w > 85 ? 260 : w * 1.4)) continue;
    const sway = breeze(x, y, t);
    const phase = t * 0.72 + x * 0.17;
    const d = 4 * sway + Math.sin(phase) * 1.8;
    // A canopy shadow breaks the lit area into smaller pools.
    c.globalCompositeOperation = "multiply";
    pool(c, x - d, y, w, h, "58,94,135", 0.11 + 0.045 * Math.sin(phase * 0.73), -0.17);
    c.globalCompositeOperation = "screen";
    for (let j = 0; j < 6; j++) {
      const offset = Math.sin(phase + j * 2.35);
      pool(
        c,
        x + w * 0.69 * Math.sin(j * 7 + x) + d,
        y + h * 0.62 * Math.cos(j * 11 + y) + offset,
        w * (j % 2 ? 0.22 : 0.39),
        h * (j % 2 ? 0.36 : 0.52),
        "255,215,104",
        0.135 + 0.072 * offset + 0.04 * sway,
        -0.27,
      );
    }
    // Narrow, angled strips of sun through the openings in the trees.
    if (w > 85)
      pool(c, x + 32 + d, y - 98, 17 + 4 * sway, 155, "255,235,151", 0.045 + 0.018 * Math.sin(phase), 0.36);
  }
  c.globalCompositeOperation = "screen";
  for (const [x, y, w, h] of banks[scene] ?? []) {
    if (!visible(view, x, y, w + h)) continue;
    const phase = t * 2.3 + x;
    pool(c, x, y, w, h, "65,226,242", 0.095 + 0.035 * Math.sin(phase));
    for (let j = 0; j < 3; j++) {
      const f = Math.sin(phase + j * 2.1);
      pool(
        c,
        x + w * 0.25 * f,
        y + h * 0.39 * (j - 1) + 3 * f,
        w * 0.57,
        h * 0.14,
        "128,255,251",
        0.1 + 0.085 * f,
        -0.25,
      );
    }
  }
  for (const [i, { x, y }] of hearths(scene).entries()) {
    if (!visible(view, x, y, 145)) continue;
    const a = t + i * 0.41;
    const pulse = 0.55 * Math.sin(7.1 * a) + 0.28 * Math.sin(12.7 * a + 0.9) + 0.17 * Math.sin(19.2 * a);
    const blue = scene === "ruins";
    pool(
      c,
      x,
      y - 9,
      128 + 8 * pulse,
      98 + 6 * pulse,
      blue ? "22,154,255" : "255,107,26",
      0.22 + 0.065 * pulse,
    );
    pool(c, x, y - 14, 43, 42, blue ? "62,237,255" : "255,152,35", 0.3 + 0.065 * pulse);
  }
  c.restore();
}
