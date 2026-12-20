import { test, expect } from "@playwright/test";
const slot = "loopbound.hollow.jrpg.v1";
const click = (page, name) => page.getByRole("button", { name, exact: true }).tap();
async function save(page, patch) {
  return page.evaluate(
    async ({ slot, patch }) => {
      const db = await new Promise((resolve) => {
        const request = indexedDB.open("loopbound", 1);
        request.onsuccess = () => resolve(request.result);
      });
      const value = await new Promise((resolve) => {
        const req = db.transaction("saves").objectStore("saves").get(slot);
        req.onsuccess = () => resolve(JSON.parse(req.result ?? "null"));
      });
      if (patch)
        await new Promise((resolve) => {
          const tx = db.transaction("saves", "readwrite");
          tx.objectStore("saves").put(JSON.stringify({ ...value, ...patch }), slot);
          tx.oncomplete = resolve;
        });
      db.close();
      return value;
    },
    { slot, patch },
  );
}
async function start(page, who = "Wren") {
  await page.goto("/");
  await click(page, who);
  await expect(page.locator(".speech")).toContainText(who === "Wren" ? "Kestrel" : "Wren");
  await click(page, "Continue");
  await expect.poll(() => save(page)).toMatchObject({ hero: who });
}
async function loadAt(page, patch) {
  // Let any outgoing pagehide save finish before the fixture writes to IndexedDB.
  await page.goto("/licenses/alegreya.txt");
  await save(page, patch);
  await page.goto("/");
  await click(page, "Continue");
}
test("the first clue is reachable by touch, saves, and does not reveal the ruins", async ({ page }) => {
  const errors = [];
  page.on("pageerror", (e) => errors.push(e.message));
  page.on("console", (m) => {
    if (m.type() === "error") errors.push(m.text());
  });
  await start(page);
  await page.keyboard.press("ArrowLeft");
  await expect(page.locator("canvas")).toHaveAttribute("data-facing", "west");
  await click(page, "Walk to · Abandoned pack");
  await expect(page.locator(".place")).toHaveText("Abandoned pack");
  await click(page, "Search");
  await expect(page.locator(".speech")).toContainText("Tracking 1");
  await click(page, "Continue");
  await expect.poll(async () => (await save(page)).memory.pack).toBe(true);
  await page.reload();
  await click(page, "Continue");
  await expect(page.locator(".status")).toContainText("Tracking 1");
  await expect(page.locator("main")).not.toContainText("Lost Court");
  await loadAt(page, { position: { x: 352, y: 270 } });
  await click(page, "Inspect");
  await expect(page.locator(".speech")).toContainText("Tracking 1 / 2");
  await expect(page.locator("main")).toHaveAttribute("data-zone", "hollow");
  expect(errors).toEqual([]);
});
test("the spring cuts in, returns and an earned second clue opens the passage", async ({ page }) => {
  await start(page, "Kestrel");
  await loadAt(page, {
    position: { x: 1350, y: 439 },
    memory: { pack: true, print: false, quiet: false, passage: false, flame: false },
  });
  await click(page, "Fill water");
  await expect(page.locator('[data-scene="spring"] [data-scene-sprite="kestrel"]')).toBeVisible();
  await expect(page.locator(".speech")).toContainText("Water × 2");
  await click(page, "Continue");
  await expect.poll(async () => (await save(page)).water).toBe(2);
  await loadAt(page, { position: { x: 352, y: 270 } });
  await click(page, "Slip through");
  await expect(page.locator("main")).toHaveAttribute("data-zone", "ruins");
  await click(page, "Continue");
  await expect(page.locator("canvas")).toBeVisible();
});
for (const choice of ["Fight", "Sneak past", "Evocation"]) {
  test(choice + " resolves in the same character scene", async ({ page }) => {
    await start(page);
    await loadAt(page, {
      zone: "watch",
      position: { x: 250, y: 267 },
      memory: {
        pack: true,
        print: true,
        quiet: choice !== "Fight",
        passage: true,
        flame: choice !== "Fight",
      },
    });
    await click(page, "Approach");
    await expect(page.locator('[data-scene="watch"] [data-scene-sprite="wren"]')).toBeVisible();
    if (choice === "Fight") await expect(page.locator(".commands button")).toHaveCount(1);
    else await expect(page.locator(".commands button")).toHaveCount(3);
    if (choice === "Evocation") {
      await page.setViewportSize({ width: 390, height: 844 });
      for (const name of ["wren", "sentry"]) {
        // Nested SVG bounds include the entire source atlas. Project the visible crop instead.
        const edges = await page.locator(`[data-scene-sprite="${name}"]`).evaluate((image) => {
          const frame = image.ownerSVGElement;
          const crop = frame.viewBox.baseVal;
          return [crop.x, crop.x + crop.width].map(
            (x) => new DOMPoint(x, crop.y).matrixTransform(frame.getScreenCTM()).x,
          );
        });
        expect(Math.min(...edges)).toBeGreaterThanOrEqual(0);
        expect(Math.max(...edges)).toBeLessThanOrEqual(390);
      }
    }
    await page.locator(".commands button").filter({ hasText: choice }).tap();
    if (choice === "Fight") {
      for (const move of ["Strike", "Guard", "Strike", "Guard"]) {
        await page.locator(".commands button").filter({ hasText: move }).tap();
      }
    }
    await expect(page.locator(".ending")).toContainText("Beyond the gate");
    await click(page, "Play another loop");
    await expect(page.locator(".speech")).toContainText("Memories kept");
    await expect(page.locator(".status")).toContainText("Tracking 2");
  });
}
test("small screens keep the hero picker and journal controls reachable", async ({ page }) => {
  for (const width of [320, 375, 414, 768]) {
    await page.setViewportSize({ width, height: width === 768 ? 432 : 700 });
    await page.goto("/");
    const box = await page.locator(".identity").boundingBox();
    expect(box.x).toBeGreaterThanOrEqual(0);
    expect(box.x + box.width).toBeLessThanOrEqual(width + 1);
  }
  await start(page);
  for (const width of [320, 375, 414, 768]) {
    await page.setViewportSize({ width, height: width === 768 ? 370 : 635 });
    await click(page, "Journal");
    for (const button of await page.locator(".journal footer button").all()) {
      await expect(button).toBeInViewport({ ratio: 0.99 });
    }
    await click(page, "Resume");
  }
});

test("the book records clues across a rewind and reload without leaking other routes", async ({ page }) => {
  await start(page, "Kestrel");
  await page.keyboard.press("j");
  const journal = page.getByRole("region", { name: "Journal", exact: true });
  await expect(journal).toContainText("Find Wren");
  await click(page, "People");
  await expect(journal).not.toContainText("sentry");
  await click(page, "Skills");
  await expect(journal).not.toContainText("Evocation");
  await page.keyboard.press("Escape");
  await click(page, "Walk to · Abandoned pack");
  await expect(page.locator(".place")).toHaveText("Abandoned pack");
  await click(page, "Search");
  await click(page, "Continue");
  await click(page, "Journal");
  await click(page, "Notes");
  await expect(journal).toContainText("Wren’s sleeve");
  await click(page, "Rewind");
  await click(page, "Rewind");
  await click(page, "Continue");
  await expect.poll(async () => (await save(page)).loop).toBe(2);
  await page.reload();
  await click(page, "Continue");
  await page.keyboard.press("m");
  await click(page, "Loops");
  await expect(journal).toContainText("Loop 1 · Rewound");
  await click(page, "Notes");
  await expect(journal).toContainText("Wren’s sleeve");
  await expect(journal).not.toContainText("Lost Court");
  await click(page, "Resume");
  await expect.poll(async () => (await save(page)).elapsed).toBe(0);
});
test("idle fire and greenery move independently of time, and walking uses in-between poses", async ({
  page,
}) => {
  await page.emulateMedia({ reducedMotion: "no-preference" });
  await start(page);
  const field = page.locator('canvas[data-field="hollow"]');
  // Project world anchors using the initial camera on the landscape fixture.
  const pixels = () =>
    field.evaluate((canvas) => {
      const ctx = canvas.getContext("2d");
      const sample = (x, y) => {
        const { data } = ctx.getImageData(
          Math.round(canvas.width / 2 + ((x - 716) * canvas.height) / 332),
          Math.round(0.55 * canvas.height + ((y - 693) * canvas.height) / 332),
          36,
          32,
        );
        return data.reduce((sum, n) => sum + n, 0);
      };
      return [sample(764, 633), sample(950, 708), sample(638, 685)];
    });
  const first = await pixels();
  await expect.poll(async () => (await pixels()).every((value, i) => value !== first[i])).toBe(true);
  expect((await save(page)).elapsed).toBe(0);
  await field.evaluate((canvas) => {
    const seen = new Set();
    const observer = new MutationObserver(() => {
      if (Number(canvas.dataset.stride) >= 0) seen.add(canvas.dataset.stride);
      canvas.dataset.poses = String(seen.size);
    });
    observer.observe(canvas, { attributes: true, attributeFilter: ["data-stride"] });
  });
  await click(page, "Walk to · Abandoned pack");
  await expect(page.locator(".place")).toHaveText("Abandoned pack");
  await expect.poll(async () => Number(await field.getAttribute("data-poses"))).toBeGreaterThan(4);
  await expect(field).toHaveAttribute("data-stride", "-1");
});

// Read the background itself, outside the animated actors, HUD and motes.
const patches = (canvas, boxes) =>
  canvas.evaluate((node, boxes) => {
    const c = node.getContext("2d");
    return boxes.map(([x, y, w, h]) => {
      const pixels = c.getImageData(x, y, w, h).data;
      return pixels.reduce((sum, n, i) => sum + n * (i % 17), 0);
    });
  }, boxes);

test("spring reflections and falls move but the shore, bridge and journal stay still", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "no-preference" });
  await start(page);
  const field = page.locator("canvas[data-field]");
  const memory = { pack: true, print: false, quiet: false, passage: false, flame: false };
  await loadAt(page, { position: { x: 1350, y: 439 }, memory });
  // On this landscape camera, these patches cover the surface, foam, a
  // canopy at the edge of the trail, and the centre of a rock in the pool.
  const pond = [
    [540, 88, 38, 32],
    [660, 4, 34, 14],
    [300, 240, 36, 30],
    [531, 22, 9, 5],
  ];
  await expect.poll(async () => (await patches(field, pond))[0]).toBeGreaterThan(0);
  await expect(field).toHaveAttribute("data-scenery", "worker");
  const a = await patches(field, pond);
  await expect
    .poll(async () => {
      const b = await patches(field, pond);
      return b.map((n, i) => n !== a[i]);
    })
    .toEqual([true, true, true, false]);
  await click(page, "Fill water");
  const close = page.locator(".stage canvas.scenery");
  await expect(page.locator(".speech")).toContainText("Water × 2");
  await expect(close).toHaveAttribute("data-scenery", "worker");
  const reflection = [[480, 256, 115, 68]];
  const before = await patches(close, reflection);
  await expect.poll(() => patches(close, reflection)).not.toEqual(before);
  await click(page, "Continue");
  await loadAt(page, { zone: "watch", position: { x: 775, y: 580 }, memory });
  const river = [
    [364, 60, 62, 42],
    [290, 201, 65, 19],
  ];
  await expect.poll(async () => (await patches(field, river))[0]).toBeGreaterThan(0);
  await expect(field).toHaveAttribute("data-scenery", "worker");
  const first = await patches(field, river);
  await expect
    .poll(async () => {
      const values = await patches(field, river);
      return values.map((n, i) => n !== first[i]);
    })
    .toEqual([true, false]);
  await click(page, "Journal");
  const frozen = await patches(field, river);
  await page.waitForTimeout(240);
  expect(await patches(field, river)).toEqual(frozen);
  await click(page, "Resume");
  await expect.poll(() => patches(field, river)).not.toEqual(frozen);
});
test("reduced motion uses a still field and spring close-up", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "no-preference" });
  await start(page);
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.waitForTimeout(150);
  async function still(canvas, points) {
    await expect(canvas).toHaveAttribute("data-scenery", "still");
    await expect.poll(async () => (await patches(canvas, points))[0]).toBeGreaterThan(0);
    const initial = await patches(canvas, points);
    await page.waitForTimeout(300);
    expect(await patches(canvas, points)).toEqual(initial);
  }
  await still(page.locator("canvas[data-field]"), [
    [452, 112, 90, 112],
    [200, 200, 90, 90],
  ]);
  await loadAt(page, { position: { x: 1350, y: 439 } });
  await click(page, "Fill water");
  await expect(page.locator(".speech")).toContainText("Water × 2");
  await still(page.locator(".stage canvas.scenery"), [[470, 165, 180, 165]]);
});

test("a WebView without worker canvases still animates the camp", async ({ page }) => {
  await page.addInitScript(() => {
    Object.defineProperty(window, "OffscreenCanvas", { value: undefined });
  });
  await start(page);
  const field = page.locator("canvas[data-field]");
  await expect(field).toHaveAttribute("data-scenery", "local");
  const fire = [[475, 132, 44, 42]];
  const first = await patches(field, fire);
  await expect.poll(() => patches(field, fire)).not.toEqual(first);
});

test("the Lost Court cascade flows beside fixed masonry", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "no-preference" });
  await start(page);
  await loadAt(page, {
    zone: "ruins",
    position: { x: 1365, y: 490 },
    memory: { pack: true, print: true, quiet: false, passage: true, flame: false },
  });
  const field = page.locator('canvas[data-field="ruins"]');
  await expect(field).toHaveAttribute("data-scenery", "worker");
  // The lower falls and the stone wall above the cedar chest.
  const areas = [
    [490, 83, 25, 24],
    [672, 118, 19, 17],
  ];
  const first = await patches(field, areas);
  await expect
    .poll(async () => (await patches(field, areas)).map((v, i) => v !== first[i]))
    .toEqual([true, false]);
});

test("a missing backing keeps the map and worker available", async ({ page }) => {
  let attempted = false;
  await page.route("**/behind-hollow-*.webp", (route) => {
    attempted = true;
    return route.abort();
  });
  await page.emulateMedia({ reducedMotion: "no-preference" });
  await start(page);
  const field = page.locator('canvas[data-field="hollow"]');
  await expect(field).toHaveAttribute("data-scenery", "worker");
  expect(attempted).toBe(true);
  const fire = [[475, 132, 44, 42]];
  const first = await patches(field, fire);
  await expect.poll(() => patches(field, fire)).not.toEqual(first);
});

test("title shows the living Hollow, honours reduced motion and keeps the menu interactive", async ({
  page,
}) => {
  // Preparing either the animated plate or its still should never force
  // a synchronous readback of the whole map on the touch input thread.
  await page.addInitScript(() => {
    window.mapReads = 0;
    const read = CanvasRenderingContext2D.prototype.getImageData;
    CanvasRenderingContext2D.prototype.getImageData = function (...args) {
      if (args[2] >= 1536 && args[3] >= 1024) window.mapReads++;
      return read.apply(this, args);
    };
  });
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto("/");
  const title = page.locator("canvas.title-landscape");
  await expect(title).toHaveAttribute("data-scenery", "still");
  // 844 × 390 title cover crop starts 151 map pixels below the north edge.
  // Flame, pool, shaded clearing and the stationary moss on the west rock.
  const points = [
    [765, 466, 28, 44],
    [1300, 160, 56, 43],
    [623, 459, 45, 22],
    [420, 543, 10, 6],
  ];
  const still = await patches(title, points);
  await page.waitForTimeout(200);
  expect(await patches(title, points)).toEqual(still);
  await page.emulateMedia({ reducedMotion: "no-preference" });
  await expect(title).toHaveAttribute("data-scenery", "worker");
  const active = await patches(title, points);
  await expect
    .poll(async () => (await patches(title, points)).map((v, i) => v !== active[i]))
    .toEqual([true, true, true, false]);
  await page.emulateMedia({ reducedMotion: "reduce" });
  await expect(title).toHaveAttribute("data-scenery", "still");
  expect(await patches(title, points)).toEqual(still);
  await click(page, "Wren");
  await expect(page.locator(".speech")).toBeVisible();
  await expect(title).toHaveCount(0);
  expect(await page.evaluate(() => window.mapReads)).toBe(0);
});

test("scenery can be switched on during reduced motion and off again from the journal", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto("/");
  const title = page.locator(".title-landscape");
  const field = page.locator("canvas[data-field]");
  await expect(title).toHaveAttribute("data-scenery", "still");
  await click(page, "Scenery off");
  await expect(title).toHaveAttribute("data-scenery", "worker");
  await click(page, "Wren");
  await expect(page.locator(".speech")).toBeVisible();
  await expect(field).toHaveAttribute("data-scenery", "worker");
  const camp = [[475, 132, 44, 42]];
  const first = await patches(field, camp);
  await expect.poll(() => patches(field, camp)).not.toEqual(first);
  await click(page, "Continue");
  await click(page, "Journal");
  await click(page, "Scenery on");
  await click(page, "Resume");
  await expect(field).toHaveAttribute("data-scenery", "still");
  const frozen = await patches(field, camp);
  await page.waitForTimeout(250);
  expect(await patches(field, camp)).toEqual(frozen);
  await page.emulateMedia({ reducedMotion: "no-preference" });
  await expect(field).toHaveAttribute("data-scenery", "worker");
});

test("a warm reload keeps the pixel portraits and a sharply scaled field", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await start(page, "Kestrel");
  await page.reload();
  await click(page, "Continue");
  await expect
    .poll(() =>
      page.locator(".status .portrait").evaluate(async (el) => {
        const url = getComputedStyle(el).backgroundImage;
        if (!url.startsWith('url("data:image/png')) return false;
        const img = new Image();
        img.src = url.slice(5, -2);
        await img.decode();
        const ctx = document.createElement("canvas").getContext("2d");
        ctx.drawImage(img, 0, 0);
        const px = new Uint32Array(ctx.getImageData(40, 0, 40, 40).data.buffer);
        return img.width === 120 && new Set(px).size > 20;
      }),
    )
    .toBe(true);
  const field = page.locator("canvas[data-field]");
  await expect(field).toHaveAttribute("data-scenery", "still");
  const stats = await field.evaluate((canvas) => {
    const ctx = canvas.getContext("2d");
    const pixels = new Uint32Array(ctx.getImageData(0, 0, canvas.width, canvas.height).data.buffer);
    return { smooth: ctx.imageSmoothingEnabled, colours: new Set(pixels).size };
  });
  expect(stats.smooth).toBe(false);
  expect(stats.colours).toBeGreaterThan(50);
  // Allow the 126 scenery colours, costume ramps and contact shadow.
  // A filtered final scale would introduce thousands of colours.
  expect(stats.colours).toBeLessThan(300);
});

test("field and battle silhouettes keep fine detail and coloured edges", async ({ page }) => {
  // Capture the actual poses composited on the phone canvas. A high-detail
  // sprite routed through the coarse terrain pass would fail this check.
  await page.addInitScript(() => {
    const draw = CanvasRenderingContext2D.prototype.drawImage;
    window.figures = new Map();
    CanvasRenderingContext2D.prototype.drawImage = function (src, ...args) {
      if (this.canvas.dataset.field && src instanceof HTMLCanvasElement && src.width < src.height) {
        window.figures.set(src.height, src);
      }
      return draw.call(this, src, ...args);
    };
  });
  await page.emulateMedia({ reducedMotion: "reduce" });
  await start(page, "Wren");
  await expect.poll(() => page.evaluate(() => window.figures.has(73))).toBe(true);
  await loadAt(page, {
    hero: "Kestrel",
    zone: "watch",
    position: { x: 250, y: 267 },
    memory: { pack: true, print: true, quiet: false, passage: false, flame: false },
  });
  await expect(page.locator("canvas[data-field]")).toHaveAttribute("data-scenery", "still");
  await click(page, "Approach");
  await expect(page.locator('[data-scene-sprite][href^="data:image/png"]')).toHaveCount(2);
  const figures = await page.evaluate(async () => {
    const shapes = [...window.figures.values()];
    for (const image of document.querySelectorAll("[data-scene-sprite]")) {
      const img = new Image();
      img.src = image.href.baseVal;
      await img.decode();
      const c = document.createElement("canvas");
      c.width = img.width;
      c.height = img.height;
      c.getContext("2d").drawImage(img, 0, 0);
      shapes.push(c);
    }
    return shapes.map((c) => {
      const { width: w, height: h } = c;
      const pixels = new Uint32Array(c.getContext("2d").getImageData(0, 0, w, h).data.buffer);
      const edge = new Map();
      let total = 0;
      for (let i = 0; i < pixels.length; i++) {
        if (!pixels[i]) continue;
        if (i % w && (i + 1) % w && pixels[i - w] && pixels[i + w] && pixels[i - 1] && pixels[i + 1])
          continue;
        edge.set(pixels[i], (edge.get(pixels[i]) ?? 0) + 1);
        total++;
      }
      return { height: h, colours: edge.size, uniform: Math.max(...edge.values()) / total };
    });
  });
  expect(figures.map((f) => f.height).sort((a, b) => a - b)).toEqual([73, 87, 108, 120]);
  for (const pose of figures) {
    expect(pose.colours).toBeGreaterThan(6);
    expect(pose.uniform).toBeLessThan(0.65);
  }
});
