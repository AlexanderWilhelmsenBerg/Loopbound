import { terrain, type Point, type Zone } from "./content";

export const directions = [
  "east",
  "southeast",
  "south",
  "southwest",
  "west",
  "northwest",
  "north",
  "northeast",
] as const;
export type Facing = (typeof directions)[number];
export function direction(x: number, y: number) {
  return directions[(Math.round((Math.atan2(y, x) * 4) / Math.PI) + 8) % 8];
}
export function fromKeys(held: ReadonlySet<string>) {
  const x =
    Number(held.has("KeyD") || held.has("ArrowRight")) - Number(held.has("KeyA") || held.has("ArrowLeft"));
  const y =
    Number(held.has("KeyS") || held.has("ArrowDown")) - Number(held.has("KeyW") || held.has("ArrowUp"));
  return x || y ? direction(x, y) : undefined;
}
export const distance = (a: Point, b: Point) => Math.hypot(a.x - b.x, a.y - b.y);

export function walkable(zone: Zone, { x, y }: Point) {
  // The fire and bedroll are inside the broad grass patch.
  if (
    zone === "hollow" &&
    ((x - 779) ** 2 + (y - 665) ** 2 < 28 ** 2 || (x > 845 && x < 942 && y > 645 && y < 673))
  )
    return false;
  return terrain[zone].some(({ points, radius }) => {
    for (let i = 1; i < points.length; i++) {
      const [ax, ay] = points[i - 1],
        [bx, by] = points[i];
      const dx = bx - ax,
        dy = by - ay;
      const f = Math.max(0, Math.min(1, ((x - ax) * dx + (y - ay) * dy) / (dx * dx + dy * dy)));
      if ((x - ax - f * dx) ** 2 + (y - ay - f * dy) ** 2 <= radius * radius) return true;
    }
    return false;
  });
}

// Slides around gentle bends while a direction is held. Never jump across a bank.
export function step(zone: Zone, from: Point, facing: Facing, amount: number) {
  const angle = (directions.indexOf(facing) * Math.PI) / 4;
  for (const offset of [0, 1, -1, 2, -2, 3, -3]) {
    const a = angle + (offset * Math.PI) / 8;
    const next = { x: from.x + amount * Math.cos(a), y: from.y + amount * Math.sin(a) };
    if (walkable(zone, next)) return next;
  }
  return from;
}

// Small lazy navigation grids keep tap-to-walk on the same ground as the stick.
const grids = new Map<Zone, Map<number, Point>>();
const unit = 12,
  stride = 160;
function gridFor(zone: Zone) {
  let grid = grids.get(zone);
  if (grid) return grid;
  grid = new Map();
  for (let y = 0; y < 1024; y += unit)
    for (let x = 0; x < 1536; x += unit)
      if (walkable(zone, { x, y })) grid.set((y * stride + x) / unit, { x, y });
  grids.set(zone, grid);
  return grid;
}
function nearest(grid: Map<number, Point>, target: Point) {
  let best = Infinity,
    key = -1;
  for (const [i, point] of grid) {
    const d = distance(target, point);
    if (d < best) {
      best = d;
      key = i;
    }
  }
  return key;
}
export function route(zone: Zone, from: Point, target: Point): Point[] {
  const grid = gridFor(zone);
  const start = nearest(grid, from),
    end = nearest(grid, target);
  if (distance(grid.get(end)!, target) > 112) return [];
  const queue = [start],
    parent = new Map([[start, -1]]);
  for (let i = 0; i < queue.length && !parent.has(end); i++) {
    const here = queue[i];
    for (const offset of [1, -1, stride, -stride, stride + 1, stride - 1, 1 - stride, -stride - 1]) {
      const next = here + offset;
      if (parent.has(next) || !grid.has(next)) continue;
      const a = grid.get(here)!,
        b = grid.get(next)!;
      if (!walkable(zone, { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 })) continue;
      queue.push(next);
      parent.set(next, here);
    }
  }
  if (!parent.has(end)) return [];
  const path = [];
  for (let k = end; k !== -1; k = parent.get(k)!) path.push(grid.get(k)!);
  return path.reverse();
}
