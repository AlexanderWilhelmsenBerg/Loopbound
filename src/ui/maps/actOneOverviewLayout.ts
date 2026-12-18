// Illustrated positions live with the presentation. They never drive movement or gates.
type AtlasPoint = { x: number; y: number };

export const actOneOverviewPins: Readonly<Record<string, AtlasPoint>> = {
  orchard_row: { x: 233, y: 421 },
  orchard_gate: { x: 363, y: 367 },
  briar_lane: { x: 420, y: 230 },
  creek_ford: { x: 519, y: 297 },
  fallen_oak: { x: 637, y: 194 },
  amulet_hollow: { x: 725, y: 337 },
  village_bellhollow: { x: 495, y: 462 },
  forest_path: { x: 791, y: 206 },
  bandit_camp: { x: 1012, y: 243 },
  wizard_tower_outer: { x: 941, y: 116 },
  wizard_tower_inner: { x: 1000, y: 44 },
  witch_clearing: { x: 1006, y: 387 },
  ridge_beacon: { x: 787, y: 72 },
  old_mill: { x: 724, y: 477 },
  bell_relay: { x: 637, y: 440 },
  slate_quarry: { x: 866, y: 417 },
  charcoal_ring: { x: 898, y: 283 },
};

// Bigger tap targets in open space without borrowing a neighbor's hit area.
export function actOneOverviewHitRadius(point: AtlasPoint, others: readonly AtlasPoint[]): number {
  const nearest = Math.min(...others.filter((other) => other !== point)
    .map((other) => Math.hypot(other.x - point.x, other.y - point.y)));
  return Math.min(70, (nearest - 2) / 2);
}

// These bend across the drawn valley instead of cutting straight over ridges
// and creek banks. Each key is a sorted pair of actual travel-edge endpoints.
const trailBends: Readonly<Record<string, AtlasPoint>> = {
  "orchard_gate::orchard_row": { x: 304, y: 422 },
  "briar_lane::orchard_gate": { x: 390, y: 289 },
  "briar_lane::creek_ford": { x: 452, y: 284 },
  "creek_ford::fallen_oak": { x: 594, y: 274 },
  "amulet_hollow::fallen_oak": { x: 654, y: 277 },
  "amulet_hollow::village_bellhollow": { x: 591, y: 415 },
  "forest_path::village_bellhollow": { x: 616, y: 307 },
  "amulet_hollow::forest_path": { x: 755, y: 251 },
  "bell_relay::village_bellhollow": { x: 570, y: 479 },
  "old_mill::village_bellhollow": { x: 600, y: 504 },
  "forest_path::ridge_beacon": { x: 770, y: 139 },
  "bandit_camp::forest_path": { x: 883, y: 255 },
  "forest_path::witch_clearing": { x: 890, y: 325 },
  "forest_path::wizard_tower_outer": { x: 883, y: 185 },
  "forest_path::slate_quarry": { x: 814, y: 333 },
  "charcoal_ring::forest_path": { x: 838, y: 275 },
};

export function actOneTrailBend(from: string, to: string): AtlasPoint | undefined {
  return trailBends[[from, to].sort().join("::")];
}

type AtlasPair = readonly [number, number];
// Gates/trailheads from the original pictures, with junctions between them.
// Ordered by alphabetic region ID, the same as the route-edge key.
const areaTrailWaypoints: Readonly<Record<string, readonly AtlasPair[]>> = {
  "orchard_gate::orchard_row": [[348,383],[313,408],[277,443],[253,450],[234,448],[234,437]],
  "briar_lane::orchard_gate": [[415,232],[435,255],[409,301],[386,335]],
  "briar_lane::creek_ford": [[456,205],[468,211],[465,247],[502,270]],
  "creek_ford::fallen_oak": [[551,268],[559,233],[578,203],[601,194]],
  "amulet_hollow::fallen_oak": [[689,329],[667,308],[670,265],[649,229],[671,201]],
  "amulet_hollow::village_bellhollow": [[689,329],[659,349],[629,387],[587,413],[550,449]],
  "forest_path::village_bellhollow": [[755,215],[731,249],[690,276],[632,285],[587,335],[551,372],[496,414]],
  "amulet_hollow::forest_path": [[755,327],[769,298],[765,256],[755,215]],
  "bell_relay::village_bellhollow": [[601,432],[580,441],[549,449]],
  "old_mill::village_bellhollow": [[760,473],[776,483],[766,511],[704,518],[655,519],[576,525],[496,486]],
  "forest_path::ridge_beacon": [[812,173],[822,158],[817,131],[783,103],[751,84]],
  "bandit_camp::forest_path": [[973,238],[949,237],[919,211],[871,205],[827,190]],
  "forest_path::witch_clearing": [[827,196],[857,224],[860,249],[868,301],[919,326],[956,366],[979,409],[1005,413]],
  "forest_path::wizard_tower_outer": [[812,173],[848,153],[876,150],[914,158],[942,136]],
  "forest_path::slate_quarry": [[785,219],[801,252],[805,294],[794,330],[807,373],[830,440]],
  "charcoal_ring::forest_path": [[864,307],[854,293],[842,264],[825,233],[809,216]],
};

export function actOneTrailPoints(from: string, to: string, a: AtlasPoint, b: AtlasPoint): AtlasPoint[] | undefined {
  const ports = areaTrailWaypoints[[from, to].sort().join("::")];
  if (!ports) return undefined;
  const points = ports.map(([x, y]) => ({x, y}));
  const ordered = [a, ...(from < to ? points : points.reverse()), b];
  // Ease each turn into the next stretch. Use the same points for the paint,
  // highlighted route, and moving marker so they always agree.
  const towards = (origin: AtlasPoint, end: AtlasPoint, fraction: number) => ({
    x: origin.x + (end.x - origin.x) * fraction,
    y: origin.y + (end.y - origin.y) * fraction,
  });
  const near = (corner: AtlasPoint, end: AtlasPoint) =>
    towards(corner, end, Math.min(.33, 14 / Math.max(1, Math.hypot(end.x - corner.x, end.y - corner.y))));
  return [a, ...ordered.slice(1, -1).flatMap((corner, i) => {
    const enter = near(corner, ordered[i]);
    const exit = near(corner, ordered[i + 2]);
    return [enter, ...[.25, .5, .75].map((t) =>
      towards(towards(enter, corner, t), towards(corner, exit, t), t)
    ), exit];
  }), b];
}

export function atlasTrailPath(points: AtlasPoint[]): string {
  return points.map(({x, y}, index) => `${index === 0 ? "M" : "L"} ${x} ${y}`).join(" ");
}

export function atlasTrailProgress(points: AtlasPoint[], progress: number): AtlasPoint {
  const lengths = points.slice(1).map((point, i) => Math.hypot(point.x - points[i].x, point.y - points[i].y));
  let remaining = lengths.reduce((sum, length) => sum + length, 0) * progress;
  for (const [index, length] of lengths.entries()) {
    if (length > remaining) {
      const a = points[index];
      const b = points[index + 1];
      const t = remaining / length;
      return {x: a.x + (b.x - a.x) * t, y: a.y + (b.y - a.y) * t};
    }
    remaining -= length;
  }
  return points[points.length - 1];
}
