import type { Zone } from "../content.ts";
import { WIDTH as W, HEIGHT as H } from "../scenery.ts";
import { Brush, random, noise, type XY } from "./brush.ts";
import type { Distance } from "./land.ts";
import { tree, crown, pine, lime, lilac, maple, fern, flowers } from "./woods.ts";
import { rock } from "./stone.ts";
import { watchRiver, ruinsRiver } from "./water.ts";

// Keep the skyline clear around the authored landmarks and rivers.
function reserved(zone: Zone, x: number, y: number) {
  switch (zone) {
    case "hollow":
      return (
        (y < 454 && x > 545 && x < 965) || (x > 1155 && y < 414 && y > 106) || (x > 259 && x < 460 && y < 228)
      );
    case "watch":
      return Math.abs(x - watchRiver(y)) < 235 || (x < 425 && y < 217);
    case "ruins":
      return (
        (x > 571 && x < 984 && y < 460) ||
        (x > 1155 && y < 468 && y > 111) ||
        Math.abs(x - ruinsRiver(y)) < 60
      );
  }
}

export function forest(p: Brush, zone: Zone, edge: Distance) {
  const r = random(zone === "watch" ? 70 : zone === "ruins" ? 130 : 160);
  function palette(x: number, y: number) {
    const n = noise(x, y, 147);
    if (zone === "watch" && n > 0.45) return maple;
    if (zone === "ruins" && n > 0.57) return lilac;
    return pine;
  }
  // The forest floor fades into deep layers of cooler, overlapping leaves.
  for (let i = 0; i < 870; i++) {
    const x = r(W),
      y = r(H),
      d = edge(x, y);
    if (d < 35) continue;
    const w = Math.min(d - 12, 24 + r(58));
    crown(p, x, y, w, w * 0.65, palette(x, y), r(2.6) - 1.7);
  }
  const trees: XY[] = [];
  for (let i = 0; i < 790; i++) {
    const x = r(W + 90) - 45,
      y = r(H + 210) - 24;
    const d = edge(x, y);
    if (d < 80 || reserved(zone, x, y) || trees.some(([a, b]) => Math.hypot(a - x, b - y) < 96)) continue;
    trees.push([x, y]);
  }
  // Paint from back to front, checking both roots and overhanging crowns.
  for (const [x, y] of trees.sort((a, b) => a[1] - b[1])) {
    const s = Math.min(0.67 + r(0.68), edge(x, y) / 88);
    if (edge(x, y - 135 * s) < 109 * s || edge(x, y - 78 * s) < 80 * s) continue;
    tree(p, x, y, s, palette(x, y), r(2.6) - 0.86);
  }
  // Boulder outcrops and undergrowth frame the traversable space.
  for (let i = 0; i < 730; i++) {
    const x = r(W),
      y = r(H),
      d = edge(x, y);
    if (d < 18 || d > 122 || reserved(zone, x, y)) continue;
    const w = Math.min((d - 7) * 0.79, 10 + r(28));
    const h = Math.min(w * (0.65 + r(1.2)), edge(x, y - w) + 0.5 * w - 6);
    if (h < 8) continue;
    if (r() < 0.38) rock(p, x, y, w, h, true, r(2) - 1);
    else crown(p, x, y, w, h * 0.62, r() < 0.5 ? pine : lime, r(3) - 1);
  }
  for (let i = 0; i < 5600; i++) {
    const x = r(W),
      y = r(H),
      d = edge(x, y);
    if (d < 3 || d > 69 || reserved(zone, x, y)) continue;
    if (d > 18 && r() < 0.5) fern(p, x, y, 0.48 + r(0.68), r(3) - 1.5);
    else if (d < 23 && r() < 0.45) flowers(p, x, y, 2 + r(6), zone === "ruins" || r() < 0.44);
  }
}
