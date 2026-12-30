// From the repository root: node art-source/hollow/field/compare-court.mjs steps cart output
import { execFileSync } from "node:child_process";
import { closeSync, mkdirSync, openSync, readFileSync, statSync, unlinkSync, writeSync } from "node:fs";
import { join } from "node:path";
import assert from "node:assert/strict";

const [steps, cart, output] = process.argv.slice(2);
const fps = 30;
function capture(folder, title, left, color) {
  const file = join(folder, "walk.rgb");
  const trace = readFileSync(join(folder, "trace.csv"), "utf8").trim().split(/\r?\n/)
    .map(line => line.split(",").map(Number));
  assert.equal(statSync(file).size, trace.length * 640 * 360 * 3, "Incomplete field capture");
  const [, x, y, z] = trace[0];
  assert.ok(Math.hypot(x - 1160, y - 2112) < 1.2 && z === 94, "Expected the market fork");
  const arrival = trace.findIndex(([, x, y]) => Math.hypot(x - 1160, y - 1980) <= 0.7);
  assert.ok(arrival > 0 && trace[arrival][3] === 130, "Missed the upper landing");
  return { file, title, left, color, arrival, heights: trace.map(row => row[3]) };
}

const routes = [capture(steps, "Bell stairs", 0, "FFD085"), capture(cart, "Cart road", 648, "83E1CD")];
const frames = routes[0].heights.length;
assert.equal(frames, routes[1].heights.length, "Record for the same duration");

// Time and height use identical scales on both charts. Show the whole incline
// faintly, then trace the actual elevation at the player's feet as they move.
const width = 1288, height = 80;
const panel = Buffer.alloc(width * height * 3);
function pixel(x, y, color) {
  panel.writeUIntBE(color, 3 * (y * width + x), 3);
}
function profile({left, color, heights}, frame) {
  const start = left + 92, span = 522;
  const y = i => Math.round(60 - (heights[i] - 94) * 40 / 36);
  const progress = Math.round(span * frame / (frames - 1));
  const ink = parseInt(color, 16);
  let last = y(0);
  for (let x = 0; x <= span; x++) {
    const level = y(Math.round(x * (frames - 1) / span));
    pixel(start + x, 20, 0x324150);
    pixel(start + x, 60, 0x324150);
    for (let j = Math.min(last, level) - 1; j <= Math.max(last, level) + 1; j++)
      pixel(start + x, j, x <= progress ? ink : 0x526477);
    last = level;
  }
  for (let j = -6; j <= 6; j++) {
    for (let dx = -6 + Math.abs(j); dx <= 6 - Math.abs(j); dx++)
      pixel(start + progress + dx, y(frame) + j, Math.abs(j) + Math.abs(dx) < 5 ? 0xfff8e6 : ink);
  }
}

function labels({title, left, color, arrival}) {
  const text = (name, x, y, size, ink, font = "CrimsonText-SemiBold") =>
    `drawtext=fontfile=games/hollow/field/type/${font}.ttf:text='${name}':fontsize=${size}:fontcolor=0x${ink}:x=${left}+${x}:y=${y}-th/2`;
  const time = ((arrival + 1) / fps).toFixed(1);
  return [
    `drawbox=x=${left}:y=48:w=640:h=2:color=0x${color}:t=fill`,
    text(title, 20, 25, 28, color, "Almendra-Bold"),
    text("Walking", "620-tw", 25, 23, "E0E7ED") + `:enable='lt(n,${arrival})'`,
    text(`Arrived in ${time} s`, "620-tw", 25, 23, "FFF1DB") + `:enable='gte(n,${arrival})'`,
    text("Court", 18, 432, 20, "DCE4E8"),
    text("Market", 18, 472, 20, "DCE4E8")
  ];
}
const filters = [
  "[0:v]pad=648:360:0:0:color=0x121D2A[left];[left][1:v]hstack=inputs=2",
  "pad=1288:412:0:52:color=0x121D2A[views];[views][2:v]vstack=inputs=2",
  ...routes.flatMap(labels)
];
const input = (file, size) => ["-f","rawvideo","-pix_fmt","rgb24","-s",size,"-framerate",String(fps),"-i",file];
function ffmpeg(...args) {
  execFileSync("ffmpeg", ["-nostdin", "-n", "-v", "error", ...args], {stdio: "inherit"});
}

mkdirSync(output, {recursive: true});
const graph = join(output, "height.rgb");
const video = join(output, "approaches.mp4");
const fd = openSync(graph, "wx");
try {
  try {
    for (let frame = 0; frame < frames; frame++) {
      panel.fill(Buffer.from("121D2A", "hex"));
      for (const route of routes) profile(route, frame);
      assert.equal(writeSync(fd, panel), panel.length);
    }
  } finally {
    closeSync(fd);
  }
  ffmpeg(...routes.flatMap(route => input(route.file, "640x360")), ...input(graph, "1288x80"),
    "-filter_complex", filters.join(","), "-c:v", "libx264", "-preset", "slow", "-crf", "17",
    "-pix_fmt", "yuv420p", "-movflags", "+faststart", video);
} finally {
  unlinkSync(graph);
}
for (const [frame, name] of [[72,"steps"], [280,"bend"]])
  ffmpeg("-ss", String(frame / fps), "-i", video, "-frames:v", "1", "-update", "1", join(output, name + ".png"));
console.log(`${frames} frames at ${fps} fps. Arrival ticks ${routes.map(r => r.arrival + 1).join(" and ")}.`);
