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
// Trail waypoints trace the painted atlas paths, where geography permits.
// Ordered by alphabetic region ID, the same as the route-edge key.
const areaTrailWaypoints: Readonly<Record<string, readonly AtlasPair[]>> = {
  "orchard_gate::orchard_row": [[364,358],[349,376],[328,390],[302,405],[285,427],[266,440],[242,445]],
  "briar_lane::orchard_gate": [[428,227],[427,249],[417,274],[403,299],[391,326],[376,349]],
  "briar_lane::creek_ford": [[438,218],[455,204],[465,213],[464,246],[477,264],[494,277],[511,286]],
  "creek_ford::fallen_oak": [[520,285],[543,275],[558,259],[566,231],[576,210],[597,199],[618,190]],
  "amulet_hollow::fallen_oak": [[701,327],[678,324],[672,304],[669,288],[675,268],[665,251],[656,233],[649,207]],
  "amulet_hollow::village_bellhollow": [[705,333],[684,326],[669,337],[652,358],[636,379],[604,410],[576,429],[549,450]],
  "forest_path::village_bellhollow": [[797,207],[770,219],[742,246],[713,260],[676,276],[638,287],[611,304],[590,327],[562,355],[535,385],[509,402],[493,426]],
  "amulet_hollow::forest_path": [[698,329],[674,318],[671,301],[669,282],[698,270],[731,252],[757,227],[782,212],[797,205]],
  "bell_relay::village_bellhollow": [[617,426],[598,431],[569,446],[544,453]],
  "old_mill::village_bellhollow": [[753,478],[761,495],[748,511],[718,520],[680,525],[645,524],[604,517],[563,507],[528,489],[502,481]],
  "forest_path::ridge_beacon": [[809,190],[815,161],[815,132],[798,115],[769,97],[757,81],[770,67],[792,60]],
  "bandit_camp::forest_path": [[995,235],[966,240],[942,230],[918,216],[892,206],[858,200],[837,190],[814,189]],
  "forest_path::witch_clearing": [[812,193],[838,205],[852,225],[865,256],[868,283],[885,303],[916,319],[946,343],[961,365],[971,393],[989,403],[1011,395]],
  "forest_path::wizard_tower_outer": [[808,190],[823,169],[846,157],[881,153],[910,149],[932,134],[945,119],[943,103]],
  "forest_path::slate_quarry": [[792,223],[786,241],[797,261],[800,283],[805,312],[811,345],[819,377],[829,406],[841,427],[864,424]],
  "charcoal_ring::forest_path": [[882,286],[872,274],[865,246],[851,221],[843,208],[826,198],[807,193]],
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
