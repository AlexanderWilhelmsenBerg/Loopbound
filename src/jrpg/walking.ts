import type { heroes } from "./actors";

type Actor = (typeof heroes)[keyof typeof heroes];
// Poses in a 100-unit rig. One foot is planted for half a cycle, then
// pushes off, passes under the hips and reaches for the next contact.
// [forward, lift, knee bend, boot pitch, arm swing, body rise]
const poses = [
  [15, 0, 1, -8, 32, 1],
  [10, 0, 2, 0, 29, 0],
  [5, 0, 2, 0, 17, 1],
  [0, 0, 1, 0, 0, 2],
  [-5, 0, 0, 0, -16, 3],
  [-10, 0, 0, 5, -27, 2],
  [-15, 1, 1, 14, -32, 1],
  [-16, 4, 3, 23, -29, 0],
  [-10, 7, 6, 24, -17, 1],
  [-1, 8, 7, 12, 0, 2],
  [8, 6, 5, -5, 16, 3],
  [14, 3, 2, -12, 27, 2],
];
export const walkFrame = (travel: number) => Math.floor(travel / 7) % poses.length;
const frames = new Map<string, HTMLCanvasElement>();

// Cut the original boots and sleeves at their seams. Both halves of a stride
// use the same head and costume, so changing support foot never flips the face.
export function walkingSprite(
  actor: Actor,
  image: HTMLImageElement | ImageBitmap,
  view: number,
  frame: number,
) {
  const key = actor.id + "-" + view + "-" + frame;
  const cached = frames.get(key);
  if (cached) return cached;
  const sheet = document.createElement("canvas");
  sheet.width = 180;
  sheet.height = 270;
  const ctx = sheet.getContext("2d")!;
  ctx.scale(2.5, 2.5);
  ctx.translate(36, 6);
  const [left, top, right, bottom] = actor.stand[view];
  const unit = (bottom - top) / 100;
  const width = (right - left) / unit;
  const gold = actor.id === "wren";
  const side = [0, 0.72, 1, 0.72, 0][view];
  const front = [1, 0.7, 0, -0.7, -1][view];
  const rise = poses[frame][5];
  const rock = Math.sin((frame * Math.PI) / 6) * 1.2 * front;
  function line(x: number, y: number, u: number, v: number, size: number, color: string) {
    ctx.lineWidth = size;
    ctx.strokeStyle = color;
    ctx.lineCap = "round";
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.lineTo(u, v);
    ctx.stroke();
  }
  const ink = "#211824";
  function leg(near: boolean) {
    const sign = near ? 1 : -1;
    const [stride, lift, bend, angle] = poses[(frame + (near ? 0 : 6)) % 12];
    const base = -sign * front * 7;
    const x = base + stride * side;
    const y = 99 - lift + front * stride * 0.26 - side * (near ? 0 : 4);
    const kneeX = (x + base + rock) * 0.5 + bend * side;
    const kneeY = 81 - (lift + rise) * 0.5;
    const shadows = near ? "#50373a" : "#3a2930";
    for (const [size, color] of [
      [13, ink],
      [10, shadows],
      [6, near ? "#684748" : "#503338"],
    ] as const) {
      line(base + rock, 67 - rise, kneeX, kneeY, size, color);
      line(kneeX, kneeY, x, y - 7, size - 2, color);
    }
    // Use the foreground boot in both diagonal and profile views. Clipping
    // around the ankle excludes the back foot where the two overlap.
    const [bootX, bootY, bootWidth] = (
      gold
        ? [
            [-17, 82, 16],
            [-14, 82, 16],
            [-10, 82, 20],
            [-4, 82, 19],
            [-16, 82, 16],
          ]
        : [
            [-17, 82, 16],
            [-16, 82, 16],
            [-11, 82, 19],
            [-4, 82, 19],
            [-17, 82, 16],
          ]
    )[view];
    ctx.save();
    ctx.translate(x, y - 10);
    ctx.rotate((angle * side * Math.PI) / 180);
    ctx.beginPath();
    ctx.moveTo(-6, -7);
    ctx.lineTo(5, -7);
    ctx.lineTo(5, 0);
    ctx.lineTo(bootWidth - 8, 4);
    ctx.lineTo(bootWidth - 8, 12);
    ctx.lineTo(-7, 12);
    ctx.lineTo(-7, 1);
    ctx.closePath();
    ctx.clip();
    ctx.drawImage(
      image,
      left + (width / 2 + bootX) * unit,
      top + bootY * unit,
      bootWidth * unit,
      18 * unit,
      -8,
      -7,
      bootWidth,
      18,
    );
    ctx.restore();
  }
  function arm(near: boolean) {
    const sign = near ? 1 : -1;
    const swing = poses[(frame + (near ? 0 : 6)) % 12][4];
    const shoulder = -sign * front * 13 - 1 * side;
    ctx.save();
    ctx.translate(rock + shoulder, 44 - rise);
    ctx.rotate((side * swing * Math.PI) / 180);
    // Cut from the frontal pose to keep the folds, cuff and fingers legible.
    const [ax, ay, bx, by] = actor.stand[0];
    const scale = (by - ay) / 100;
    if (shoulder > 0) ctx.scale(-1, 1);
    const len = 29 + swing * front * 0.12;
    const inset = (bx - ax) / scale / 2 - 13;
    ctx.beginPath();
    ctx.moveTo(-5, 0);
    ctx.lineTo(1, -3);
    ctx.lineTo(6, 0);
    ctx.lineTo(5, 8);
    ctx.lineTo(1, len - 2);
    ctx.lineTo(-10, len - 2);
    ctx.lineTo(-10, 7);
    ctx.closePath();
    ctx.clip();
    ctx.drawImage(
      image,
      ax,
      ay + scale * 39,
      (bx - ax) / 2,
      scale * 32,
      -inset,
      -4,
      (bx - ax) / scale / 2,
      len + 4,
    );
    ctx.restore();
  }
  leg(false);
  leg(true);
  arm(false);
  ctx.save();
  ctx.translate(rock, -rise);
  // Separate the hanging arms from the tunic, leaving the scarf and hair intact.
  ctx.beginPath();
  ctx.moveTo(-26, -1);
  ctx.lineTo(26, -1);
  ctx.lineTo(26, 39);
  ctx.lineTo(12, 43);
  ctx.lineTo(10, 56);
  ctx.lineTo(14, 73);
  ctx.lineTo(9, 75);
  ctx.lineTo(-9, 75);
  ctx.lineTo(-14, 72);
  ctx.lineTo(-10, 56);
  ctx.lineTo(-12, 43);
  ctx.lineTo(-26, 39);
  ctx.closePath();
  ctx.clip();
  ctx.drawImage(image, left, top, right - left, bottom - top, -width / 2, 0, width, 100);
  if (side) {
    // Fill the near side seam where the resting arm covered the belt.
    const [ax, ay, bx, by] = actor.stand[view < 3 ? 0 : 4];
    const ratio = (by - ay) / 100;
    const seam = view === 2 ? 16 : 9;
    const x = view === 2 ? -11 : -front * 14 - 4;
    ctx.drawImage(
      image,
      (ax + bx) / 2 - ratio * 10,
      ay + ratio * 47,
      ratio * seam,
      ratio * 26,
      x,
      47,
      seam,
      26,
    );
  }
  ctx.restore();
  arm(true);
  frames.set(key, sheet);
  return sheet;
}
