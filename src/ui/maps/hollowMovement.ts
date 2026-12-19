export type MapPoint = { x: number; y: number };

const diagonal = Math.SQRT1_2;
const steps = {
  north: [0, -1], northeast: [diagonal, -diagonal], east: [1, 0],
  southeast: [diagonal, diagonal], south: [0, 1], southwest: [-diagonal, diagonal],
  west: [-1, 0], northwest: [-diagonal, -diagonal],
} as const;

export type WalkDirection = keyof typeof steps;
export const walkKeys = new Set([
  "ArrowUp", "KeyW", "ArrowRight", "KeyD", "ArrowDown", "KeyS", "ArrowLeft", "KeyA",
]);

export function directionFromKeys(held: ReadonlySet<string>): WalkDirection | undefined {
  const north = held.has("ArrowUp") || held.has("KeyW");
  const south = held.has("ArrowDown") || held.has("KeyS");
  const east = held.has("ArrowRight") || held.has("KeyD");
  const west = held.has("ArrowLeft") || held.has("KeyA");
  const vertical = north === south ? "" : north ? "north" : "south";
  const horizontal = east === west ? "" : east ? "east" : "west";
  return vertical || horizontal ? (vertical + horizontal) as WalkDirection : undefined;
}

type Path = {
  discovery?: string;
  radius: number;
  points: readonly (readonly [number, number])[];
};

// Feet follow the painted ground on the 1152 × 768 Hollow overlay. Separate
// discovery gates match the existing fog and keep the unlearned paths closed.
const paths: readonly Path[] = [
  { radius: 23, points: [[353, 334], [342, 376], [351, 420], [375, 463], [409, 483], [488, 506],
    [570, 526], [643, 511], [713, 493], [751, 460], [772, 414], [791, 389], [788, 350], [770, 308]] },
  { radius: 43, points: [[448, 462], [510, 475], [566, 477], [621, 475], [671, 461], [710, 444]] },
  { discovery: "poi_hollow_west_watch", radius: 19,
    points: [[351, 387], [305, 391], [248, 402], [194, 406], [140, 400], [108, 390]] },
  { discovery: "poi_hollow_shrine", radius: 16,
    points: [[353, 334], [367, 308], [352, 282], [329, 254], [320, 224], [304, 207], [280, 194], [267, 162], [264, 138]] },
  { discovery: "poi_hollow_game_trail", radius: 17,
    points: [[393, 475], [378, 510], [376, 544], [350, 570], [319, 591], [296, 617], [267, 637], [231, 647], [176, 638], [139, 659], [106, 688], [75, 711]] },
  { discovery: "poi_hollow_campsite", radius: 21,
    points: [[678, 500], [702, 531], [726, 555], [755, 573], [791, 597], [837, 609], [874, 611], [916, 590]] },
  { discovery: "poi_hollow_spring", radius: 17,
    points: [[770, 308], [775, 283], [795, 252], [817, 230], [826, 204], [849, 178], [879, 168], [922, 163]] },
  { discovery: "poi_hollow_herb_banks", radius: 18,
    points: [[788, 350], [805, 323], [828, 298], [854, 283]] },
  { discovery: "poi_hollow_deadfall", radius: 22,
    points: [[791, 389], [828, 391], [858, 402], [900, 417], [946, 421], [993, 415], [1035, 401], [1071, 378]] },
];

export function knownHollowPaths(discoveries: ReadonlySet<string>): readonly Path[] {
  return paths.filter(path => !path.discovery || discoveries.has(path.discovery));
}

function onPath({ x, y }: MapPoint, path: Path): boolean {
  const radiusSquared = path.radius * path.radius;
  for (let i = 1; i < path.points.length; i++) {
    const [ax, ay] = path.points[i - 1];
    const [bx, by] = path.points[i];
    const dx = bx - ax;
    const dy = by - ay;
    const fraction = Math.max(0, Math.min(1, ((x - ax) * dx + (y - ay) * dy) / (dx * dx + dy * dy)));
    if ((x - ax - dx * fraction) ** 2 + (y - ay - dy * fraction) ** 2 <= radiusSquared) return true;
  }
  return false;
}

export function stepInHollow(
  position: MapPoint,
  direction: WalkDirection,
  distance: number,
  availablePaths: readonly Path[],
): MapPoint {
  const [dx, dy] = steps[direction];
  const x = position.x + dx * distance;
  const y = position.y + dy * distance;
  const diagonalStep = { x, y };
  if (availablePaths.some(path => onPath(diagonalStep, path))) return diagonalStep;
  if (!dx || !dy) return position;

  // Keep sliding along a path edge when a diagonal runs into it.
  const horizontal = { x, y: position.y };
  if (availablePaths.some(path => onPath(horizontal, path))) return horizontal;
  const vertical = { x: position.x, y };
  return availablePaths.some(path => onPath(vertical, path)) ? vertical : position;
}
