import { test, expect } from "@playwright/test";
import { readFileSync } from "node:fs";

async function closeDialogue(page) {
  const dialogue = page.locator(".dialogue-box");
  for (let i = 0; i < 12 && await dialogue.isVisible(); i++) await dialogue.getByRole("button").first().click();
}

async function readExport(page, nav) {
  await nav.getByRole("button", { name: /Settings/ }).click();
  const pending = page.waitForEvent("download");
  await page.getByRole("button", { name: "Export save", exact: true }).click();
  const local = await (await pending).path();
  if (!local) throw new Error("Missing save export");
  return JSON.parse(Buffer.from(readFileSync(local, "utf8"), "base64").toString("utf8"));
}

test("a wild-herb commission teaches a remembered route, not permanent ingredients", async ({ page }) => {
  test.slow();
  await page.setViewportSize({ width: 400, height: 800 });
  await page.clock.install();
  await page.goto("/");
  await page.getByRole("button", { name: "A girl", exact: true }).click();
  await closeDialogue(page);
  const nav = page.getByRole("navigation", { name: "Game screens" });
  // Start on an already walked Act I route. No herb knowledge, training,
  // ingredients, commission progress or recipe is granted by the fixture.
  const seed = await readExport(page, nav);
  Object.assign(seed.flags, { wore_amulet_once: true, bandit_wall_cleared: true,
    map_known_forest_path: true, map_known_village_bellhollow: true });
  Object.assign(seed.loop, { currentRegionId: "village_bellhollow", loopNumber: 2, pendingDialogue: null, health: 70 });
  seed.loop.worldState.path_open = true;
  await page.getByPlaceholder("Paste an exported save here to import…").fill(Buffer.from(JSON.stringify(seed), "utf8").toString("base64"));
  await page.getByRole("button", { name: "Import save", exact: true }).click();
  await expect(page.getByText("Save imported.")).toBeVisible();
  await nav.getByRole("button", { name: /World/ }).click();

  const row = (title) => page.locator(".action-row", { has: page.locator(".action-name", { hasText: title }) });
  const action = async (title, method, ms) => {
    await row(title).getByRole("button", method ? { name: method } : {}).first().click();
    await page.clock.runFor(ms);
    await closeDialogue(page);
  };
  const travel = async (name) => {
    await nav.getByRole("button", { name: /Routes/ }).click();
    const destination = page.locator(".map-region-node").and(page.getByRole("button", { name: new RegExp(`^${name}$`) }));
    await expect(destination).toHaveCount(1);
    await destination.focus(); await destination.press("Enter");
    await page.locator(".route-execute").getByRole("button", { name: /^Travel/ }).click();
    await page.clock.runFor(46_000);
    await nav.getByRole("button", { name: /World/ }).click();
    await expect(page.locator(".region-title")).toHaveText(name);
  };

  await action("Ask Maren for a wild-herb commission", /Ask about the two wild leaves/, 12_000);
  await travel("The Hollow");
  await expect(row("Pick fresh glassleaf")).toHaveCount(0);
  await action("Identify glassleaf at the seep", /Check which side holds the shine/, 23_000);
  await action("Pick fresh glassleaf", null, 7_000);
  await travel("Forest Path");
  await action("Identify silverstitch by the roots", /Compare the pale loops under the leaf/, 28_000);
  await action("Pick fresh silverstitch", null, 7_000);

  await travel("Bellhollow");
  await action("Lay out both leaves for Maren", null, 7_000);
  await action("Prepare a trail dressing", null, 23_000);
  const made = await readExport(page, nav);
  expect(Number(made.loop.resources.trail_dressing.__dec)).toBe(1);
  expect(made.persistent.progress["skill:herbology:known"]).toBe(1);
  expect(made.persistent.progress["skill:alchemy:known"]).toBe(1);
  await nav.getByRole("button", { name: /World/ }).click();
  await action("Apply the trail dressing", null, 3_000);
  const treated = await readExport(page, nav);
  expect(treated.loop.health).toBeGreaterThan(70);
  expect(Number(treated.loop.resources.trail_dressing.__dec)).toBe(0);
  await nav.getByRole("button", { name: /World/ }).click();
  await page.getByRole("button", { name: "Voluntary reset", exact: true }).click();
  await page.getByRole("dialog", { name: "End this loop?" }).getByRole("button", { name: "End loop" }).click();
  await page.getByRole("button", { name: "Begin Loop 3", exact: true }).click();
  await closeDialogue(page);
  await expect(page.locator(".region-title")).toHaveText("The Hollow");
  await expect(row("Identify glassleaf at the seep")).toHaveCount(0);
  await expect(row("Pick fresh glassleaf").getByRole("button")).toBeEnabled();
  const next = await readExport(page, nav);
  expect(Number(next.loop.resources.glassleaf.__dec)).toBe(0);
  expect(Number(next.loop.resources.silverstitch.__dec)).toBe(0);
  expect(next.persistent.progress["skill:alchemy:known"]).toBe(1);
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
});

test("an old garden stays visible for its current loop but cannot be built again", async ({ page }) => {
  await page.setViewportSize({ width: 400, height: 800 });
  await page.goto("/");
  await page.getByRole("button", { name: "A boy", exact: true }).click();
  await closeDialogue(page);
  const nav = page.getByRole("navigation", { name: "Game screens" });
  const seed = await readExport(page, nav);
  Object.assign(seed.flags, { wore_amulet_once: true, school_life_known: true, map_known_village_bellhollow: true });
  Object.assign(seed.loop, { currentRegionId: "village_bellhollow", loopNumber: 2, pendingDialogue: null });
  seed.persistent.aptitude.life.level = 1;
  seed.loop.generators.gen_herb_garden = { owned: 1, boostUntilLoopSec: 0 };
  await page.getByPlaceholder("Paste an exported save here to import…").fill(Buffer.from(JSON.stringify(seed), "utf8").toString("base64"));
  await page.getByRole("button", { name: "Import save", exact: true }).click();
  await expect(page.getByText("Save imported.")).toBeVisible();
  await nav.getByRole("button", { name: /World/ }).click();
  const garden = page.locator(".action-row", { hasText: "Herb Garden" });
  await expect(garden).toContainText("Existing beds last this loop");
  await expect(garden.getByRole("button", { name: /^Tend/ })).toBeEnabled();
  await expect(garden.getByRole("button", { name: /^Build/ })).toHaveCount(0);
  await garden.getByRole("button", { name: /^Tend/ }).click();
  await expect(garden).toContainText("boosted");
});
