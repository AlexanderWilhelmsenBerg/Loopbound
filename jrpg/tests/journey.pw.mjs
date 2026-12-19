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
    await expect(page.getByText("Resume")).toBeInViewport();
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
