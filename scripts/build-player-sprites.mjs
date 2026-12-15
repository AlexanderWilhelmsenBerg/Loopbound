// Run with node scripts/build-player-sprites.mjs. Playwright is only needed
// for packing the source art, never by a game client or a production build.
import { chromium } from "playwright";
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";

const profiles = Object.fromEntries(
  ["wren", "kestrel"].map((name) => [
    name,
    "data:image/png;base64," +
      readFileSync(new URL("./player-profiles/" + name + ".png", import.meta.url)).toString("base64"),
  ]),
);
const output = new URL("../src/ui/art/player/", import.meta.url);
mkdirSync(output, { recursive: true });
const browser = await chromium.launch();
try {
  const page = await browser.newPage();
  await page.addScriptTag({ content: readFileSync(new URL("./cast-parts.js", import.meta.url), "utf8") });
  const { sheets, manifest } = await page.evaluate(packSprites, profiles);
  for (const [name, png] of Object.entries(sheets)) {
    writeFileSync(new URL(name + ".png", output), Buffer.from(png.split(",")[1], "base64"));
  }
  writeFileSync(new URL("clips.json", output), JSON.stringify(manifest, null, 2) + "\n");
} finally {
  await browser.close();
}

// Each drawing shares a 64px cell with the feet grounded at (24,57).
// Coordinates below are artist-authored key poses, always facing right.
async function packSprites(profiles) {
  const size = 64;
  const clips = {};
  const poses = [];
  const stillLegs = [23, 46, 20, 54, 29, 46, 29, 54];
  const rest = [20, 31, 22, 38, 31, 31, 32, 37];
  function add(name, times, still, frames) {
    if (times.length !== frames.length) throw new Error("Timing mismatch in " + name);
    clips[name] = { start: poses.length, times, still };
    poses.push(...frames.map((frame, i) => ({ name, i, ...frame })));
  }

  const breath = [470, 310, 420, 110, 340, 470];
  for (const name of ["idle", "armed"]) {
    add(
      name,
      breath,
      0,
      [0, -1, -2, -2, -1, 0].map((dy, i) => ({
        dy,
        blink: i === 3,
        flutter: [0, 1, 2, 1, 1, 0][i],
        arms:
          name === "armed"
            ? [22, 33, 30, 35 + dy, 31, 31, 33, 37]
            : [20, 31 + dy, 22, 38 + dy, 31, 31 + dy, 32, 37 + dy],
        blade: name === "armed" ? -39 + dy * 2 : undefined,
      })),
    );
  }

  // First four frames are the stance phase of one leg and the swing of
  // the other. Swap near and far limbs on the second half-stride.
  function stride(name, ms, keys) {
    const pair = (a, b, swap) => (swap ? [...b, ...a] : [...a, ...b]);
    add(
      name,
      Array(8).fill(ms),
      0,
      [false, true].flatMap((swap) =>
        keys.map(([bob, back, lead, trail, forward, flutter]) => ({
          dy: bob,
          hip: bob,
          lean: name === "run" ? 4 : 1,
          flutter,
          legs: pair(lead, back, swap),
          arms: pair(trail, forward, swap),
        })),
      ),
    );
  }
  stride("walk", 117, [
    [0, [22, 46, 15, 53], [30, 46, 32, 54], [16, 30, 14, 36], [33, 31, 38, 34], 3],
    [1, [23, 47, 17, 51], [29, 47, 28, 54], [17, 31, 17, 38], [32, 32, 36, 36], 2],
    [0, [28, 46, 23, 50], [26, 46, 24, 54], [21, 32, 23, 38], [30, 31, 31, 38], 3],
    [-1, [31, 44, 29, 51], [24, 46, 19, 54], [25, 31, 30, 35], [26, 31, 25, 37], 4],
  ]);
  stride("run", 76, [
    [-2, [19, 43, 10, 46], [34, 40, 38, 51], [16, 26, 14, 33], [38, 29, 42, 22], 6],
    [1, [20, 46, 12, 50], [34, 44, 32, 54], [17, 30, 15, 36], [37, 32, 43, 28], 5],
    [0, [27, 46, 19, 49], [29, 46, 23, 54], [23, 32, 30, 37], [30, 32, 37, 34], 6],
    [-2, [33, 41, 27, 49], [23, 44, 14, 52], [30, 29, 37, 24], [23, 29, 21, 34], 7],
  ]);

  // Wind-up, high guard, lunge, follow-through and recovery.
  const guard = [21, 46, 16, 54, 31, 46, 32, 54];
  const lunge = [23, 48, 15, 54, 36, 46, 37, 54];
  add("sword", [175, 110, 135, 75, 60, 80, 110, 120, 135], 4, [
    { arms: [22, 33, 30, 34, 32, 31, 35, 36], legs: guard, blade: -48 },
    { dx: -2, dy: 1, arms: [15, 30, 18, 22, 30, 31, 36, 29], legs: guard, blade: -92, flutter: 2 },
    { dx: -3, dy: 2, arms: [14, 25, 17, 21, 29, 32, 36, 31], legs: guard, blade: -125, flutter: 3 },
    { dy: 1, arms: [23, 20, 31, 18, 31, 33, 30, 39], legs: guard, blade: -35, flutter: 5 },
    { dx: 3, dy: 3, lean: 4, arms: [32, 29, 39, 28, 24, 33, 18, 36], legs: lunge, blade: -8, flutter: 7 },
    { dx: 4, dy: 4, lean: 5, arms: [34, 33, 40, 37, 24, 34, 18, 33], legs: lunge, blade: 31, flutter: 6 },
    { dx: 3, dy: 4, lean: 4, arms: [33, 36, 39, 40, 23, 35, 18, 37], legs: lunge, blade: 54, flutter: 4 },
    { dx: 1, dy: 2, lean: 2, arms: [27, 35, 34, 37, 28, 34, 28, 40], legs: guard, blade: 15, flutter: 3 },
    { arms: [23, 34, 31, 35, 31, 32, 35, 38], legs: guard, blade: -27 },
  ]);
  add("cast", [180, 130, 115, 120, 120, 125, 110, 150, 135, 180], 5, [
    { arms: [22, 34, 29, 34, 33, 31, 37, 30] },
    { arms: [23, 34, 31, 32, 34, 26, 38, 22], dy: 1 },
    { arms: [26, 33, 34, 28, 34, 29, 41, 31], flutter: 2 },
    { arms: [25, 28, 31, 22, 34, 31, 40, 35], dy: -1, flutter: 3 },
    { arms: [25, 29, 33, 24, 35, 31, 40, 35], dy: -2, flutter: 4 },
    { arms: [25, 33, 33, 34, 34, 25, 40, 20], dy: -1, flutter: 5 },
    { arms: [24, 34, 31, 32, 35, 25, 41, 22], dy: 1, flutter: 5 },
    { arms: [33, 30, 41, 28, 37, 27, 44, 25], lean: 3, dy: 2, flutter: 6, legs: guard },
    { arms: [31, 31, 39, 30, 35, 28, 41, 26], lean: 2, dy: 1, flutter: 4, legs: guard },
    { arms: [24, 34, 31, 35, 34, 30, 39, 30], flutter: 2 },
  ]);
  add(
    "bow",
    [160, 140, 185, 100, 170],
    2,
    [32, 29, 26, 32, 34].map((x, i) => ({
      arms: [x - 7, 30, x, 25, 36, 26, 43, 25],
      legs: guard,
      bow: true,
      flutter: i,
    })),
  );
  add(
    "eat",
    [155, 155, 235, 145, 155],
    2,
    [
      [29, 35],
      [32, 30],
      [32, 24],
      [33, 28],
      [29, 35],
    ].map(([x, y], i) => ({
      arms: [24, 34, x, y, 31, 32, 34, 36],
      dy: i === 2 ? 1 : 0,
      blink: i === 2,
    })),
  );
  add(
    "work",
    [250, 190, 225, 200],
    0,
    [0, 2, 4, 2].map((v) => ({
      lean: 2,
      dy: v,
      arms: [25, 34, 33, 31 + v, 34, 32, 39, 35 - v],
    })),
  );
  add("death", [0], 0, [
    {
      dy: 12,
      hip: 10,
      lean: 5,
      blink: true,
      legs: [27, 54, 16, 54, 34, 50, 35, 54],
      arms: [24, 44, 30, 51, 33, 43, 36, 49],
    },
  ]);
  add("victory", [0], 0, [{ arms: [15, 20, 15, 12, 35, 21, 40, 13], flutter: 2 }]);

  // One-shot idle gestures. Hands, head and hips use separate keys so the
  // feet stay planted while the actor shifts their weight.
  const atHip = [35, 31, 30, 36];
  add("hair", [130, 115, 115, 135, 150, 160, 160, 170, 110, 120, 155, 175], 0, [
    { arms: [22, 32, 28, 34, ...atHip] },
    { arms: [26, 31, 33, 25, ...atHip], headY: 1 },
    { arms: [30, 24, 32, 16, ...atHip], headY: 2, dy: 1 },
    { arms: [30, 20, 29, 12, ...atHip], headY: 3, dy: 1, blink: true },
    { arms: [27, 19, 26, 10, ...atHip], headY: 3, blink: true, ruffle: 1 },
    { arms: [23, 18, 22, 9, ...atHip], headY: 3, blink: true, ruffle: 2, flutter: 1 },
    { arms: [17, 18, 18, 10, ...atHip], headY: 2, ruffle: 3, flutter: 2 },
    { arms: [13, 20, 15, 13, ...atHip], ruffle: 2, flutter: 2 },
    { arms: [12, 23, 14, 17, ...atHip], dy: -1, ruffle: 1, flutter: 1 },
    { arms: [12, 26, 14, 21, ...atHip], dy: -1 },
    { arms: [14, 30, 15, 31, ...atHip] },
    { arms: rest },
  ]);
  const shift = { dx: -3, lean: 6, dy: 1, hip: 1, legs: [22, 46, 20, 54, 31, 47, 29, 54] };
  add("kiss", [160, 130, 125, 180, 170, 110, 125, 145, 160, 160, 160, 175], 0, [
    { dx: -1, lean: 1, arms: [22, 32, 28, 35, ...atHip] },
    { dx: -2, lean: 3, arms: [24, 34, 31, 30, 34, 31, 29, 36] },
    { ...shift, arms: [26, 33, 33, 26, 34, 32, 28, 36] },
    { ...shift, arms: [27, 32, 34, 24, 34, 32, 28, 36], blink: true, pucker: true },
    { ...shift, arms: [27, 32, 34, 24, 34, 32, 28, 36], blink: true, pucker: true, flutter: 1 },
    { ...shift, arms: [29, 32, 37, 26, 34, 32, 28, 36], blink: true, pucker: true, heart: [39, 22, 1] },
    { ...shift, arms: [31, 31, 40, 26, 34, 32, 28, 36], heart: [43, 19, 2], flutter: 1 },
    { ...shift, arms: [33, 30, 43, 26, 34, 32, 28, 36], heart: [47, 16, 3], flutter: 2 },
    { ...shift, arms: [33, 30, 43, 26, 34, 32, 28, 36], heart: [51, 13, 3], flutter: 1 },
    { dx: -2, lean: 4, arms: [29, 32, 39, 29, ...atHip], heart: [55, 10, 2] },
    { dx: -1, lean: 2, arms: [24, 33, 32, 34, ...atHip], heart: [57, 7, 0] },
    { arms: rest },
  ]);
  const exasperated = { dy: -1, palms: true, blink: true, frown: true };
  add("frustrated", [130, 145, 95, 95, 145, 165, 120, 125, 125, 130, 135, 165, 150, 200, 160], 0, [
    { dy: 1, headY: 1, arms: [18, 33, 25, 36, 32, 33, 32, 37] },
    { dy: 2, headY: 2, arms: [16, 32, 22, 34, 34, 32, 37, 33], blink: true },
    { arms: [13, 28, 7, 23, 36, 28, 43, 22], palms: true },
    { ...exasperated, arms: [13, 22, 8, 14, 36, 22, 42, 14], flutter: 2 },
    { ...exasperated, arms: [15, 19, 12, 10, 35, 19, 39, 10], flutter: 3 },
    ...[-2, 2, -3, 2, -2, 1].map((headX, i) => ({
      ...exasperated,
      headX,
      headY: i % 2,
      flutter: 2 - (i % 2),
      arms: [14, 20 + (i % 2), 10, 11 + (i % 2), 36, 20, 40, 11 + (i % 2)],
      shake: i % 2 ? 1 : -1,
    })),
    { arms: [13, 25, 6, 21, 36, 25, 44, 21], palms: true, blink: true, frown: true },
    { dy: 2, arms: [15, 32, 13, 37, 33, 32, 38, 37], headY: 1, frown: true },
    { dy: 2, headY: 2, blink: true },
    { dy: 1, headY: 1 },
  ]);

  const ink = "#281c21",
    leather = "#80442b",
    boot = "#502f28",
    edge = "#bb7350",
    skin = "#ffc08f";
  const palettes = {
    pine: ["#153438", "#24605a", "#45917d", "#9a3629", "#f07943"],
    moss: ["#25362d", "#45603a", "#8aab59", "#b85e24", "#ffc457"],
    river: ["#233342", "#345776", "#73a3bb", "#943831", "#f18757"],
    dusk: ["#2e2644", "#554377", "#9985c0", "#be732c", "#ffd978"],
    night: ["#1b2037", "#313757", "#626a98", "#617691", "#b9d3e7"],
    frost: ["#222639", "#475168", "#829db3", "#92816f", "#f7e3bb"],
  };
  const schools = {
    evocation: ["#c03d29", "#ff8734", "#ffe276"],
    life: ["#168570", "#60ebaa", "#dcffac"],
    fusion: ["#7545ca", "#c58aff", "#fff1fa"],
    transmutation: ["#b1427b", "#ff89bf", "#ffe6eb"],
    glyphwork: ["#2b75be", "#56cdff", "#ddffff"],
  };
  const swords = {
    steel: { length: 19, shade: "#53667b", flat: "#a2c6d3", shine: "#f3ffff", gold: "#ffc861" },
    practice: { length: 19, shade: "#834022", flat: "#cf8143", shine: "#ffd595", gold: "#e09551" },
    shortSword: { length: 15, shade: "#3a6b77", flat: "#7fc8cc", shine: "#e7ffff", gold: "#ffc764" },
    knife: { length: 10, shade: "#687390", flat: "#d3e0e2", shine: "#ffffff", gold: "#c88952" },
    bastardSword: { length: 24, shade: "#52658d", flat: "#afc0dc", shine: "#fffef1", gold: "#e7a22f" },
    longKatana: { length: 27, shade: "#677f94", flat: "#bbd5ed", shine: "#ffffff", gold: "#fc9d3b" },
    darkBastardSword: { length: 24, shade: "#211833", flat: "#473559", shine: "#ba96cd", gold: "#e1a14e" },
  };
  const columns = 16,
    rows = Math.ceil(poses.length / columns);
  const sheets = {};
  const makeCanvas = (w, h) => {
    const canvas = document.createElement("canvas");
    canvas.width = w;
    canvas.height = h;
    return canvas.getContext("2d", { willReadFrequently: true });
  };
  const ctx = makeCanvas(size, size);
  function sheet(name, variants, paint, track = poses) {
    const across = Math.min(columns, track.length);
    const down = Math.ceil(track.length / across);
    if (Math.max(size * across, size * down * variants.length) > 4096)
      throw new Error(name + " exceeds texture limit");
    const atlas = makeCanvas(size * across, size * down * variants.length);
    variants.forEach((variant, row) =>
      track.forEach((pose, i) => {
        ctx.clearRect(0, 0, size, size);
        paint(pose, variant);
        // At least one transparent pixel between cells, even at full extension.
        for (const [x, y, w, h] of [
          [0, 0, size, 1],
          [0, size - 1, size, 1],
          [0, 0, 1, size],
          [size - 1, 0, 1, size],
        ]) {
          if (ctx.getImageData(x, y, w, h).data.some((c, j) => j % 4 === 3 && c)) {
            throw new Error([name, row, pose.name, pose.i, "touches cell edge"].join(" "));
          }
        }
        atlas.drawImage(ctx.canvas, (i % across) * size, (Math.floor(i / across) + row * down) * size);
      }),
    );
    sheets[name] = atlas.canvas.toDataURL();
  }
  function box(x, y, w, h, color) {
    ctx.fillStyle = color;
    ctx.fillRect(Math.round(x), Math.round(y), w, h);
  }
  function line(x, y, a, b, color, thickness = 1) {
    const count = Math.max(1, Math.abs(a - x), Math.abs(b - y));
    const r = Math.floor(thickness / 2);
    for (let i = 0; i <= count; i++)
      box(x + ((a - x) * i) / count - r, y + ((b - y) * i) / count - r, thickness, thickness, color);
  }
  function limb(x, y, a, b, width, dark, lit) {
    line(x, y, a, b, ink, width + 2);
    line(x, y, a, b, dark, width);
    line(x + 1, y - 1, a + 1, b - 1, lit, Math.max(1, width - 2));
  }
  function leg(x, y, [k, h, u, v], near) {
    limb(x, y, k, h, 5, near ? "#443745" : "#342a37", near ? "#66505a" : "#473845");
    limb(k, h, u, v, 4, boot, near ? leather : "#643526");
    box(k - 3, h, 6, 3, ink);
    box(k - 2, h, 5, 2, near ? edge : leather);
    // The pushing foot rolls off the toe; the heel rises in flight.
    if (v < 54 && u < 21) {
      limb(u, v - 1, u + 4, v + 2, 3, boot, near ? leather : boot);
      line(u - 2, v + 1, u + 3, v + 4, ink, 2);
      line(u + 3, v + 2, u + 5, v + 2, near ? edge : leather);
      return;
    }
    box(u - 3, v - 1, 7, 5, ink);
    box(u + 2, v + 1, 5, 3, ink);
    box(u - 2, v, 5, 3, near ? leather : boot);
    box(u + 1, v + 1, 5, 2, near ? leather : boot);
    box(u + 2, v + 1, 3, 1, near ? edge : leather);
  }
  function arm(p, colors, near) {
    const [dark, mid, lit] = colors;
    const [e, f, u, v] = (p.arms ?? rest).slice(near ? 0 : 4);
    const x = 24 + (p.dx ?? 0) + (p.lean ?? 0) + (near ? -3 : 4),
      y = 27 + (p.dy ?? 0);
    limb(x, y, e, f, 5, near ? dark : ink, near ? mid : dark);
    line(x - 1, y - 1, x + 1, y - 1, near ? lit : mid, 2);
    limb(e, f, u, v, 3, "#957469", near ? "#ffe0ad" : "#d9af8a");
    line(e, f, Math.round((e + u) / 2), Math.round((f + v) / 2), near ? "#f8deb1" : "#c39c79", 3);
    box(u - 2, v - 2, 5, 5, ink);
    box(u - 1, v - 1, 3, 3, near ? skin : "#b97456");
    box(u - 1, v + 1, 2, 1, "#c27654");
    if (p.palms) {
      // Open hands, with a separate thumb on each palm.
      const skinTone = near ? skin : "#d89670";
      box(u - 3, v - 4, 7, 5, ink);
      box(u - 2, v - 3, 5, 4, skinTone);
      for (const d of [-2, 0, 2]) {
        box(u + d - 1, v - 6 + (d ? 1 : 0), 3, 3, ink);
        box(u + d, v - 5 + (d ? 1 : 0), 1, 3, skinTone);
      }
      box(u + (near ? 2 : -4), v - 1, 3, 2, ink);
      box(u + (near ? 2 : -3), v - 1, 2, 1, skinTone);
    }
    if (near && p.name === "hair" && p.i >= 2 && p.i <= 8) {
      for (const offset of [-2, 0, 2]) {
        box(u + offset - 1, v - 4, 3, 3, ink);
        box(u + offset, v - 3, 1, 3, skin);
      }
    }
    if (near && p.name === "kiss" && p.i >= 5 && p.i <= 9) {
      box(u - 1, v - 1, 7, 4, ink);
      box(u, v, 5, 2, skin);
      box(u + 4, v - 1, 2, 2, skin);
    }
    if (near && p.heart) {
      const [hx, hy, r] = p.heart;
      if (r === 0) {
        box(hx - 2, hy, 5, 1, "#fff0ba");
        box(hx, hy - 2, 1, 5, "#fff0ba");
      } else if (r === 1) {
        box(hx - 1, hy - 1, 3, 3, "#ff9b95");
      } else {
        const heart =
          r === 2
            ? [".x.x.", "xxxxx", ".xxx.", "..x.."]
            : [".xx.xx.", "xxxxxxx", "xxxxxxx", ".xxxxx.", "..xxx..", "...x..."];
        heart.forEach((row, j) =>
          [...row].forEach((pixel, k) => {
            if (pixel === "x") box(hx - r + k, hy - r + j, 1, 1, j < 2 ? "#ff929e" : "#eb596c");
          }),
        );
        box(hx - r + 1, hy - r + 1, 1, 1, "#fff1d5");
      }
    }
    if (near && p.name === "eat" && p.i < 4) {
      box(u - 1, v - 5, 5, 4, ink);
      box(u, v - 4, 3, 3, "#cb482d");
      box(u + 1, v - 6, 2, 1, "#80ab55");
    }
  }
  function costume(p, colors) {
    const [dark, mid, lit, scarf, trim] = colors;
    const x = 24 + (p.dx ?? 0),
      y = 37 + (p.hip ?? 0);
    const top = x + (p.lean ?? 0),
      neck = 24 + (p.dy ?? 0);
    const legs = p.legs ?? stillLegs;
    // Long travelling mantle. Each hem key follows the stride and stays
    // behind both legs, so it can share either protagonist's pose track.
    if (colors === palettes.dusk || colors === palettes.frost) {
      const trail = p.flutter ?? 0;
      for (let row = 0; row <= 15; row++) {
        const left = top - 4 - Math.round(((6 + trail) * row) / 15);
        const width = 6 + Math.round(row / 3);
        box(left, neck + row, width, 1, ink);
        if (row < 15) box(left + 1, neck + row, width - 2, 1, row === 14 ? trim : dark);
        if (row < 14) box(left + 2, neck + row, 2, 1, mid);
      }
    }
    arm(p, colors, false);
    leg(x + 2, y, legs.slice(4), false);
    leg(x - 2, y, legs, true);
    // A flared tunic, shaded back seam, belt, brass clasp and satchel.
    limb(top, neck + 3, x, y, 11, dark, mid);
    line(top + 4, neck + 3, x + 4, y, lit, 2);
    box(x - 7, y, 15, 4, ink);
    box(x - 6, y, 13, 3, dark);
    box(x - 2, y + 1, 8, 2, mid);
    if (colors === palettes.river || colors === palettes.night) {
      line(top - 4, neck + 1, x + 4, y - 3, ink, 3);
      line(top - 4, neck + 1, x + 4, y - 3, edge, 2);
      box(x + 1, y - 7, 2, 2, "#f5c763");
    }
    box(x - 6, y - 3, 14, 4, ink);
    box(x - 5, y - 2, 12, 2, leather);
    box(x + 3, y - 3, 4, 4, "#d69947");
    box(x + 4, y - 2, 2, 2, boot);
    box(x - 6, y - 3, 6, 6, ink);
    box(x - 5, y - 2, 4, 4, leather);
    box(x - 5, y - 2, 4, 1, edge);
    box(x - 4, y - 1, 1, 1, "#ffc461");
    // Loose scarf ends trail the shoulder and lift through each stride.
    const flow = p.flutter ?? 0;
    const end = top - 11 - flow;
    limb(top - 2, neck, end, neck + 6 - flow, 3, scarf, trim);
    line(end + 4, neck + 4 - flow, end - 1, neck + 9 - flow, ink, 3);
    line(end + 4, neck + 4 - flow, end - 1, neck + 8 - flow, scarf, 2);
    box(top - 6, neck - 1, 14, 5, ink);
    box(top - 5, neck, 12, 3, scarf);
    box(top, neck, 7, 2, trim);
    box(top + 4, neck + 2, 2, 2, trim);
  }
  sheet("clothes", Object.values(palettes), costume);
  sheet("sleeves", Object.values(palettes), (p, colors) => arm(p, colors, true));
  sheet("amulet", [0], (p) => {
    const x = 28 + (p.dx ?? 0) + (p.lean ?? 0),
      y = 29 + (p.dy ?? 0);
    box(x - 1, y - 2, 3, 5, ink);
    box(x - 2, y - 1, 5, 3, ink);
    box(x - 1, y - 1, 3, 3, "#e6ae58");
    box(x, y - 1, 1, 2, "#89ffff");
  });
  for (const [name, src] of Object.entries(profiles)) {
    const profile = new Image();
    profile.src = src;
    await profile.decode();
    // Keep the same loop milestones and gradually silver the hair.
    const ages = [0, 0.17, 0.38, 0.62, 0.9];
    sheet(name, ages, (p, age) => {
      const x = 10 + (p.dx ?? 0) + (p.lean ?? 0) + (p.headX ?? 0),
        y = (p.dy ?? 0) + (p.name === "death" ? 5 : 1) + (p.headY ?? 0);
      ctx.drawImage(profile, x, y);
      const pixels = ctx.getImageData(0, 0, size, size);
      const rgba = pixels.data;
      for (let j = 0; j < rgba.length; j += 4) {
        const col = ((j / 4) % size) - x,
          row = Math.floor(j / 4 / size) - y;
        if (rgba[j + 3] < 130) {
          rgba[j + 3] = 0;
          continue;
        }
        rgba[j + 3] = 255;
        if (rgba[j] < 46 || (row >= 15 && col >= 16) || (row >= 17 && col >= 10 && rgba[j] > 195)) continue;
        const silver = 110 + rgba[j] * 0.8;
        for (let k = 0; k < 3; k++) rgba[j + k] += age * (silver - rgba[j + k]);
      }
      ctx.putImageData(pixels, 0, 0);
      const eye = x + 18;
      box(eye - 1, y + 17, 4, 4, skin);
      box(eye + 3, y + 19, 1, 1, "#c47951");
      box(eye - 1, y + 16, 4, 1, ink);
      box(eye - 1, y + 20, 2, 1, "#df8266");
      if (p.blink) box(eye, y + 19, 3, 1, ink);
      else {
        box(eye, y + 17, 3, 3, "#ffeed3");
        box(eye + 1, y + 17, 2, 3, ink);
        box(eye + 1, y + 17, 1, 1, "#fff7d8");
      }
      box(eye + 1, y + 22, 2, 1, "#9c5243");
      if (p.pucker) {
        box(eye + 2, y + 21, 2, 2, "#b3504a");
        box(eye + 3, y + 21, 1, 1, "#ff936f");
      }
      if (p.ruffle) {
        const tip = x + 16 - p.ruffle;
        const dark = age > 0.5 ? "#9a8d89" : "#58312c";
        line(tip - 2, y + 7, tip + 2, y + 3, ink, 3);
        line(tip - 2, y + 7, tip + 2, y + 3, dark);
        line(tip + 2, y + 6, tip + 6, y + 4, ink, 2);
        line(tip + 2, y + 6, tip + 5, y + 4, dark);
      }
      if (p.frown) {
        line(eye - 1, y + 15, eye + 2, y + 17, ink);
        box(eye, y + 21, 3, 2, ink);
      }
      if (p.shake) {
        const sx = x + (p.shake === 1 ? 3 : 26);
        line(sx, y + 8, sx - 3 * p.shake, y + 9, "#ffe4a2");
        line(sx, y + 11, sx - 4 * p.shake, y + 12, "#ffe4a2");
      }
    });
  }

  sheet("sword", Object.keys(swords), (p, style) => {
    const { length, shade, flat, shine, gold } = swords[style];
    const dark = style === "darkBastardSword";
    const broad = style === "bastardSword" || dark;
    const curved = style === "longKatana";
    const small = style === "knife";
    if (["hair", "kiss", "frustrated"].includes(p.name)) {
      // Both hands are free during gestures. Park the accessory behind
      // the belt with the same visual finish as its equipped counterpart.
      const x = 21 + (p.dx ?? 0),
        y = 36 + (p.hip ?? 0);
      const tip = [x - Math.round(length * 0.54), y + Math.round(length * 0.68)];
      line(x, y, ...tip, ink, 5);
      line(x, y, ...tip, dark ? "#443052" : boot, 3);
      line(x, y, ...tip, shade, 1);
      box(tip[0] - 1, tip[1] - 1, 3, 3, gold);
      return;
    }
    if (p.blade === undefined) return;
    const [u, v] = p.arms.slice(2);
    const rad = (p.blade * Math.PI) / 180;
    // Foreshorten the silhouettes as the animation turns through depth.
    const reach = p.name === "sword" ? Math.min(length, [27, 20, 20, 22, 22, 23, 25, 27, 27][p.i]) : length;
    function point(along, side = 0) {
      const bend = curved ? -Math.round(3 * Math.pow(Math.max(0, along - 6) / (reach - 6), 2)) : 0;
      return [
        Math.round(u + along * Math.cos(rad) - (side + bend) * Math.sin(rad)),
        Math.round(v + along * Math.sin(rad) + (side + bend) * Math.cos(rad)),
      ];
    }
    const stroke = (a, b, c, w = 1) => line(...point(...a), ...point(...b), c, w);
    if (p.name === "sword" && (p.i === 4 || p.i === 5)) {
      const [tx, ty] = point(reach);
      const arc =
        p.i === 4
          ? [
              [-reach, -reach * 0.82],
              [-12, -reach * 0.78],
              [-4, -reach * 0.53],
              [0, -4],
              [0, 0],
            ]
          : [
              [2, -reach],
              [3, -reach * 0.6],
              [3, -reach * 0.3],
              [0, 0],
            ];
      arc.slice(1).forEach(([x, y], i) => {
        const [a, b] = arc[i];
        line(Math.min(61, tx + a), ty + b, Math.min(61, tx + x), ty + y, flat + "88", i + 1);
        line(Math.min(61, tx + a), ty + b, Math.min(61, tx + x), ty + y, shine);
      });
    }
    const hilt = small ? 3 : curved ? 8 : broad ? 7 : 4;
    stroke([-hilt], [4], ink, 3);
    stroke([-hilt], [4], curved ? "#ba3a37" : leather);
    if (curved) for (let i = -7; i < 0; i += 2) stroke([i], [i], "#ffd6a0");
    stroke([-hilt], [-hilt], gold, 2);
    // Draw the stepped contours first, then the two facets and glints.
    const radius = (n) => (n === reach ? 0 : broad && n < reach - 5 ? 2 : 1);
    // Connect adjacent samples along each facet so the highlight remains
    // unbroken as the sprite moves between horizontal and diagonal keys.
    for (let n = 4; n <= reach; n++) stroke([n - 1], [n], ink, 2 * radius(n) + 3);
    for (let n = 4; n <= reach; n++) stroke([n - 1], [n], shade, 2 * radius(n) + 1);
    for (let n = 4; n <= reach; n++) {
      const r = radius(n);
      stroke([n - 1], [n], flat);
      stroke([n - 1, -radius(n - 1)], [n, -r], shine);
      if (broad && n < reach - 4) stroke([n - 1, 1], [n, 1], dark ? "#896192" : "#829cbc");
    }
    if (small) stroke([reach - 2, 1], [reach, 0], shine);
    if (curved) {
      stroke([3, -3], [3, 3], ink, 3);
      stroke([3, -2], [3, 2], gold);
      stroke([4, -1], [4, 1], "#e65c34");
    } else if (broad) {
      for (const d of [-1, 1]) {
        stroke([4], [4, 4 * d], ink, 4);
        stroke([4, 4 * d], [6, 6 * d], ink, 3);
        stroke([4], [4, 4 * d], gold, 2);
        stroke([4, 4 * d], [6, 6 * d], gold);
      }
      stroke([5], [8], gold, 3);
      if (dark) {
        const [cx, cy] = point(6);
        for (let row = -3; row <= 3; row++) {
          const r = 3 - Math.abs(row);
          box(cx - r, cy + row, 2 * r + 1, 1, "#f2c374");
          if (r) box(cx - r + 1, cy + row, 2 * r - 1, 1, row <= 0 ? "#ed285d" : "#930d50");
        }
        box(cx, cy - 1, 1, 1, "#fff3fb");
      } else stroke([6], [6], "#34577e", 2);
    } else {
      const w = small ? 2 : 4;
      stroke([3, -w], [3, w], ink, 3);
      stroke([3, -w], [3, w], gold);
      if (style === "shortSword") {
        stroke([4, -3], [4, 3], gold);
        stroke([4], [4], "#1b707c", 2);
      }
    }
  });
  sheet("bow", [0], (p) => {
    if (!p.bow) return;
    const x = p.arms[2];
    for (const d of [-1, 1]) {
      line(x, 25, 37, 25 + 13 * d, "#fdd89f");
      limb(37, 25 + 13 * d, 43, 25 + 5 * d, 1, leather, edge);
      limb(43, 25 + 5 * d, 43, 25, 2, leather, edge);
    }
    if (p.i < 3) {
      line(x, 25, x + 22, 25, "#f5deaa");
      box(x + 21, 24, 3, 3, "#b2d8de");
    }
  });

  sheet("spells", Object.keys(schools), (p, school) => {
    if (p.name !== "cast") return;
    const [shadow, main, light] = schools[school];
    const [x, y, r] = [
      [35, 30, 1],
      [39, 27, 2],
      [41, 24, 3],
      [41, 26, 4],
      [42, 26, 5],
      [42, 28, 6],
      [43, 27, 6],
      [49, 26, 7],
      [54, 25, 4],
      [57, 24, 1],
    ][p.i];
    for (let k = 0; k < 3; k++) {
      const angle = p.i * 0.84 + (k * 2 * Math.PI) / 3;
      const dot = (t) => [Math.round(x + (r + 3) * Math.cos(t)), Math.round(y + (r + 4) * Math.sin(t))];
      line(...dot(angle - 0.5), ...dot(angle), main, 1);
      box(...dot(angle), 2, 2, light);
    }
    for (let h = -r; h <= r; h++) {
      const span = Math.floor(Math.sqrt(r * r - h * h));
      box(x - span, y + h, 2 * span + 1, 1, shadow + "b0");
      if (span) box(x - span + 1, y + h, 2 * span - 1, 1, main);
    }
    if (school === "evocation") {
      for (const d of [-1, 0, 1]) line(x + d * 3, y, x + d * 3 + (p.i % 2), y - r - 3 + (d ? 2 : 0), main, 2);
    } else if (school === "life") {
      box(x - 1, y - r, 3, 2 * r + 1, light);
      box(x - r, y - 1, 2 * r + 1, 3, light);
    } else {
      for (const d of [-1, 1]) {
        const offset = school === "fusion" ? 2 : 0;
        line(x - r, y, x + offset, y + d * r, light);
        line(x + offset, y + d * r, x + r, y, light);
        if (school === "glyphwork") line(x - d * r, y - r, x - d * r, y + r, main);
        if (school === "transmutation") line(x - r, y + d * r, x + r, y - d * r, light);
      }
    }
    box(x - 1, y - 1, 3, 3, light);
    box(x, y, 1, 1, "#ffffff");
  });
  return {
    sheets,
    manifest: {
      size,
      columns,
      rows,
      clips,
      outfits: Object.keys(palettes),
      weapons: Object.keys(swords),
      spells: Object.keys(schools),
      cast: globalThis.paintCast({ box, line, sheet, idle: poses.slice(clips.idle.start, clips.idle.start + clips.idle.times.length) }),
    },
  };
}
