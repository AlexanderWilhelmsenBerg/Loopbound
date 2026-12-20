import type { Point, Zone } from "./content";
import { walkable, canCross } from "./ground";
export { walkable, canCross };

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

// Slides around gentle bends while a direction is held. Never jump across a bank.
export function step(zone: Zone, from: Point, facing: Facing, amount: number) {
  const angle = (directions.indexOf(facing) * Math.PI) / 4;
  for (const offset of [0, 1, -1, 2, -2, 3, -3]) {
    const a = angle + (offset * Math.PI) / 8;
    const next = { x: from.x + amount * Math.cos(a), y: from.y + amount * Math.sin(a) };
    if (canCross(zone, from, next)) return next;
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
function nearest(grid: Map<number, Point>, target: Point, connected?: Zone) {
  let best = connected ? 36 : Infinity,
    key = -1;
  for (const [i, point] of grid) {
    const d = distance(target, point);
    if (d < best && (!connected || canCross(connected, target, point))) {
      best = d;
      key = i;
    }
  }
  return key;
}
// Earlier saves may stand on a ledge that the old corridor model crossed.
export function safePosition(zone: Zone, p: Point) {
  if (!Number.isFinite(p.x) || !Number.isFinite(p.y)) return null;
  if (walkable(zone, p)) return p;
  const grid = gridFor(zone);
  const point = grid.get(nearest(grid, p));
  return point && distance(point, p) <= 96 ? point : null;
}
export function route(zone: Zone, from: Point, target: Point): Point[] {
  const grid = gridFor(zone);
  const start = nearest(grid, from, zone),
    end = nearest(grid, target, walkable(zone, target) ? zone : undefined);
  if (start === -1 || end === -1 || distance(grid.get(end)!, target) > 36) return [];
  const queue = [start],
    parent = new Map([[start, -1]]);
  for (let i = 0; i < queue.length && !parent.has(end); i++) {
    const here = queue[i];
    for (const offset of [1, -1, stride, -stride, stride + 1, stride - 1, 1 - stride, -stride - 1]) {
      const next = here + offset;
      if (parent.has(next) || !grid.has(next)) continue;
      const a = grid.get(here)!,
        b = grid.get(next)!;
      if (!canCross(zone, a, b)) continue;
      queue.push(next);
      parent.set(next, here);
    }
  }
  if (!parent.has(end)) return [];
  const path = [];
  for (let k = end; k !== -1; k = parent.get(k)!) path.push(grid.get(k)!);
  // Straighten the grid staircase so a tap doesn't flip facing every few pixels.
  path.reverse();
  if (walkable(zone, target) && canCross(zone, path[path.length - 1], target)) path.push(target);
  const turns: Point[] = [];
  let last = from;
  for (let i = 0; i < path.length; i++) {
    while (i + 1 < path.length && canCross(zone, last, path[i + 1])) i++;
    last = path[i];
    turns.push(last);
  }
  return turns;
}
