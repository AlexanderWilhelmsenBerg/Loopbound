import { test, expect } from "@playwright/test";
import { readFileSync } from "node:fs";

async function closeDialogue(page) {
  const dialogue = page.locator(".dialogue-box");
  for (let i = 0; i < 12 && await dialogue.isVisible(); i++) {
    await dialogue.getByRole("button").first().click();
  }
}

test("Bellhollow's illustrated action index remembers real survey discoveries", async ({ page }) => {
  test.slow();
  await page.setViewportSize({ width: 320, height: 780 });
  await page.clock.install();
  await page.goto("/");
  await page.getByRole("button", { name: "A girl", exact: true }).click();
  await closeDialogue(page);
  const nav = page.getByRole("navigation", { name: "Game screens" });
  const map = page.getByRole("region", { name: "Bellhollow village map" });
  await expect(map).toHaveCount(0);

  // Stage already-travelled Act I only; don't grant any village survey or quest
  // progress. Walk the survey with the normal button, then loop and travel back.
  await nav.getByRole("button", { name: /Settings/ }).click();
  const download = page.waitForEvent("download");
  await page.getByRole("button", { name: "Export save", exact: true }).click();
  const path = await (await download).path();
  const save = JSON.parse(Buffer.from(readFileSync(path, "utf8"), "base64").toString("utf8"));
  Object.assign(save.flags, { wore_amulet_once: true, map_known_village_bellhollow: true, bandit_wall_cleared: true });
  Object.assign(save.loop, { currentRegionId: "village_bellhollow", loopNumber: 2, pendingDialogue: null });
  const importSave = async () => {
    await nav.getByRole("button", { name: /Settings/ }).click();
    await page.getByPlaceholder("Paste an exported save here to import…").fill(Buffer.from(JSON.stringify(save)).toString("base64"));
    await page.getByRole("button", { name: "Import save", exact: true }).click();
    await expect(page.getByText("Save imported.")).toBeVisible();
    await nav.getByRole("button", { name: /World/ }).click();
  };
  await importSave();

  await expect(map).toBeVisible();
  const stops = map.getByRole("group", { name: "Known village places" });
  const villageZoom = map.getByRole("group", { name: "Village map zoom" });
  await villageZoom.getByRole("button", { name: "Zoom in" }).click();
  await expect(villageZoom.getByText("150%")).toBeVisible();
  await villageZoom.getByRole("button", { name: "Fit map" }).click();
  await expect(stops.getByRole("button")).toHaveCount(3);
  await expect(map.locator("[data-map-art]")).toHaveCount(0);
  await map.getByRole("button", { name: /Select Sema/ }).click();
  await expect(stops.getByRole("button", { name: /Sema/ })).toHaveAttribute("aria-pressed", "true");
  await stops.getByRole("button", { name: /Maren/ }).focus();
  await page.keyboard.press("Enter");
  await map.getByRole("link", { name: "Ask Maren for a wild-herb commission" }).click();
  await expect(page.locator("#world-action-act_maren_request_wild_herbs")).toBeFocused();
  await expect(page.locator("#world-action-act_maren_request_wild_herbs").getByRole("button").first()).toBeEnabled();
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);

  const explore = page.locator("#world-action-act_explore_village_bellhollow").getByRole("button", { name: /Explore/ });
  const sweepUntil = async (stop) => {
    for (let tick = 0; tick < 12 && !await stop.isVisible(); tick++) {
      if (await explore.isEnabled()) await explore.click();
      await page.clock.runFor(15_000);
      await closeDialogue(page);
    }
    await expect(stop).toBeVisible();
    const stopTask = page.getByRole("button", { name: "Stop", exact: true });
    if (await stopTask.isVisible()) await stopTask.click();
  };
  await sweepUntil(stops.getByRole("button", { name: "Back Lanes" }));
  await expect(stops.getByRole("button")).toHaveCount(4);
  await expect(map.locator('[data-map-art="back-lanes"]')).toBeVisible();
  await expect(map.locator('[data-map-art="carters-yard"]')).toHaveCount(0);

  page.once("dialog", (dialog) => dialog.accept());
  await page.getByRole("button", { name: "Voluntary reset", exact: true }).click();
  await page.getByRole("button", { name: "Begin Loop 3", exact: true }).click();
  await closeDialogue(page);
  await expect(map).toHaveCount(0);
  const hollow = page.getByRole("region", { name: "The Hollow map" });
  await expect(hollow).toBeVisible();
  const hollowStops = hollow.getByRole("group", { name: "Known Hollow places" });
  await expect(hollowStops.getByRole("button", { name: "Root Hollow" })).toBeVisible();
  await expect(hollowStops.getByRole("button", { name: "Cold Spring" })).toHaveCount(0);
  await expect(hollow.locator('[data-map-art="cold-spring"]')).toHaveCount(0);
  const hollowZoom = hollow.getByRole("group", { name: "Hollow map zoom" });
  await hollowZoom.getByRole("button", { name: "Zoom in" }).click();
  await hollowZoom.getByRole("button", { name: "Zoom in" }).click();
  await expect(hollowZoom.getByText("200%")).toBeVisible();
  const hollowView = hollow.getByRole("region", { name: "Hollow map", exact: true });
  const mapBounds = await hollowView.boundingBox();
  if (!mapBounds) throw new Error("Missing Hollow viewport");
  const startOffset = await hollowView.evaluate((node) => node.scrollLeft);
  await page.mouse.move(mapBounds.x + 14, mapBounds.y + 12);
  await page.mouse.down();
  await page.mouse.move(mapBounds.x + 72, mapBounds.y + 12, { steps: 5 });
  await page.mouse.up();
  expect(await hollowView.evaluate((node) => node.scrollLeft)).toBeLessThan(startOffset - 20);
  await hollowZoom.getByRole("button", { name: "Fit map" }).click();
  if (process.env.HOLLOW_SCREENSHOT) await hollow.screenshot({ path: process.env.HOLLOW_SCREENSHOT });
  await nav.getByRole("button", { name: /Routes/ }).click();
  const destination = page.locator(".map-region-node").and(page.getByRole("button", { name: "Bellhollow", exact: true }));
  await destination.focus();
  await page.keyboard.press("Enter");
  await page.locator(".route-execute").getByRole("button", { name: /^Travel/ }).click();
  await page.clock.runFor(46_000);
  await nav.getByRole("button", { name: /World/ }).click();
  await expect(stops.getByRole("button", { name: "Back Lanes" })).toBeVisible();

  // Stage a late-survey import to exercise the remaining art without spending
  // several whole loops walking the same test route. Cross 70% in play.
  save.persistent.progress.explore_village_bellhollow = 69;
  await importSave();
  await expect(stops.getByRole("button", { name: "Bell Loft" })).toBeVisible();
  await expect(map.locator('[data-map-art="bell-loft"]')).toBeVisible();
  await expect(map.locator('[data-map-art="carters-yard"]')).toHaveCount(0);
  await sweepUntil(stops.getByRole("button", { name: /Carter/ }));
  await expect(stops.getByRole("button")).toHaveCount(6);
  await expect(map.locator('[data-map-art="carters-yard"]')).toBeVisible();
  await stops.getByRole("button", { name: "Bell Loft" }).click();
  await expect(map.getByText(/looks north over the whole treeline/)).toBeVisible();
  if (process.env.BELLHOLLOW_SCREENSHOT) await map.screenshot({ path: process.env.BELLHOLLOW_SCREENSHOT });

  // A remembered campsite still points to the faster sword action next loop.
  save.loop.currentRegionId = "amulet_hollow";
  save.flags.hollow_campsite_known = true;
  save.flags.known_old_campsite_sword = true;
  await importSave();
  await hollowStops.getByRole("button", { name: "Old Hunter’s Campsite" }).click();
  await hollow.getByRole("link", { name: "Get sword", exact: true }).click();
  const getSword = page.locator("#world-action-act_get_known_sword");
  await expect(getSword).toBeFocused();
  await getSword.getByRole("button", { name: /^Get sword/ }).click();
  await page.clock.runFor(4_000);
  await expect(page.locator(".sprite-dock canvas")).toHaveAttribute("data-pose", "armed");
});
