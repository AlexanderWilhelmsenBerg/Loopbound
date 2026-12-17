import { test, expect } from "@playwright/test";
import { readFileSync } from "node:fs";

test.use({ hasTouch: true });

async function zoomAllTheWay(surface) {
  const zoom = surface.getByRole("button", { name: "Zoom in", exact: true });
  for (let step = 0; step < 4; step++) await zoom.tap();
  await expect(surface.getByRole("status")).toHaveText("400%");
}

async function panLeft(page, surface) {
  await surface.scrollIntoViewIfNeeded();
  const before = await surface.evaluate(el => el.scrollLeft);
  const bounds = await surface.boundingBox();
  const touch = await page.context().newCDPSession(page);
  const y = Math.round(bounds.y + bounds.height / 2);
  const x = Math.round(bounds.x + bounds.width * 0.75);
  await touch.send("Input.dispatchTouchEvent", { type: "touchStart", touchPoints: [{ x, y }] });
  for (let step = 1; step <= 8; step++) {
    await touch.send("Input.dispatchTouchEvent", { type: "touchMove", touchPoints: [{ x: x - step * 12, y }] });
  }
  await touch.send("Input.dispatchTouchEvent", { type: "touchEnd", touchPoints: [] });
  await expect.poll(() => surface.evaluate(el => el.scrollLeft)).toBeGreaterThan(before + 30);
  // Let native momentum finish before testing the separate Center control.
  let lastPosition = before;
  let lastMovement = performance.now();
  await expect.poll(async () => {
    const position = await surface.evaluate(el => el.scrollLeft);
    if (position !== lastPosition) {
      lastPosition = position;
      lastMovement = performance.now();
    }
    return performance.now() - lastMovement;
  }, { intervals: [50] }).toBeGreaterThan(250);
  await touch.detach();
}

async function closeDialogue(page) {
  const dialogue = page.locator(".dialogue-box");
  for (let i = 0; i < 12 && await dialogue.isVisible(); i++) {
    await dialogue.getByRole("button").first().click();
  }
}

async function stageBellhollow(page) {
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
  return { save, importSave, map, nav };
}

test("the grain cart and Poll change places as the clock advances", async ({ page }) => {
  const { save, importSave, map, nav } = await stageBellhollow(page);
  save.loop.inLoopClockSec = save.loop.doomClock.elapsedSec = 7199;
  await importSave();
  await expect(map.locator('[data-map-art="poll-at-forge"]')).toBeVisible();
  await expect(map.locator('[data-map-art="mill-cart-broken"]')).toBeVisible();
  await expect(map.locator('[data-map-art="poll-at-mill"]')).toHaveCount(0);
  await map.getByRole("button", { name: "Select Mill yard on map" }).tap();
  await expect(map.getByText(/One wheel has split at the hub/)).toBeVisible();
  await expect(map.getByText(/You remember the repair slate/)).toHaveCount(0);
  await map.getByRole("link", { name: "Read the mill’s repair slate" }).click();
  await page.locator("#world-action-act_read_poll_mill_slate").getByRole("button").click();
  await page.clock.runFor(1800);
  await expect(map.locator('[data-map-art="poll-at-mill"]')).toBeVisible();
  await expect(map.locator('[data-map-art="poll-at-forge"]')).toHaveCount(0);
  await expect(map.getByRole("link", { name: "Ask Poll about Bess’s charcoal" })).toBeVisible();
  await expect(map.getByText(/You remember the repair slate/)).toBeVisible();
  await map.getByRole("button", { name: "Poll’s forge", exact: true }).click();
  await expect(map.getByText(/He’s taken his tools down to the mill/)).toBeVisible();
  await expect(map.getByRole("link", { name: "Ask Poll about Bess’s charcoal" })).toHaveCount(0);
  await nav.getByRole("button", { name: /Journal/ }).click();
  await page.getByRole("button", { name: "People", exact: true }).click();
  await expect(page.getByRole("region", { name: "Poll" })).toContainText("Poll’s mill round");

  save.loop.inLoopClockSec = save.loop.doomClock.elapsedSec = 10800;
  await importSave();
  await expect(map.locator('[data-map-art="poll-at-forge"]')).toBeVisible();
  await expect(map.locator('[data-map-art="barn-cart-mended"]')).toBeVisible();
  await expect(map.locator('[data-map-art="mill-cart-broken"]')).toHaveCount(0);
});

test("Bellhollow falls back to its authored tiles if the painting cannot load", async ({ page }) => {
  await page.route("**/bellhollow-painted-village*.webp", route => route.abort());
  const { importSave, map } = await stageBellhollow(page);
  await importSave();
  await expect(map.locator('[data-map-layer="painted-terrain"]')).toBeVisible();
  await expect(map.locator('[data-map-layer="painted-village"]')).toHaveCount(0);
  await expect(map.getByRole("button", { name: "Select Bell Loft on map" })).toHaveCount(0);
  await map.getByRole("button", { name: "Select Mill yard on map" }).tap();
  await expect(map.getByRole("link", { name: "Read the mill’s repair slate" })).toBeVisible();
});

test("Bellhollow lights change as the game clock reaches night", async ({ page }) => {
  const { save, importSave, map } = await stageBellhollow(page);
  await importSave();
  await expect(map).toBeVisible();
  const clock = page.locator(".world-clock");
  await expect(clock).toHaveText("Day 1 · 12:00");
  await expect(map.getByText("Day", { exact: true })).toBeVisible();
  await expect(map.locator("[data-map-lighting]")).toHaveCount(0);
  const preview = map.getByRole("region", { name: "Village map" });
  if (process.env.BELLHOLLOW_DAY_SCREENSHOT) await preview.screenshot({ path: process.env.BELLHOLLOW_DAY_SCREENSHOT });

  save.loop.inLoopClockSec = save.loop.doomClock.elapsedSec = 8 * 3600 - 5;
  await importSave();
  await expect(map.getByText("Dusk", { exact: true })).toBeVisible();
  await expect(clock).toHaveText("Day 1 · 19:59");
  await page.clock.runFor(2_000);
  await expect(clock).toHaveText("Day 1 · 19:59");
  await page.getByRole("button", { name: /^Mingle/ }).click();
  await page.clock.runFor(2_000);
  await expect(map.getByText("Night", { exact: true })).toBeVisible();
  await expect(clock).toHaveText(/Day 1 · 20:[0-5][0-9]/);
  await expect(map.locator('[data-map-lighting="night"] [data-map-light]')).toHaveCount(3);
  await expect(map.getByRole("button", { name: "Select Bell Loft on map" })).toHaveCount(0);
  if (process.env.BELLHOLLOW_NIGHT_SCREENSHOT) await preview.screenshot({ path: process.env.BELLHOLLOW_NIGHT_SCREENSHOT });
});

test("Bellhollow's illustrated action index remembers real survey discoveries", async ({ page }) => {
  // This test runs two real surveys and a reset with the simulated clock.
  test.setTimeout(180_000);
  const { save, importSave, map, nav } = await stageBellhollow(page);
  await importSave();

  await expect(map).toBeVisible();
  const stops = map.getByRole("group", { name: "Known village places" });
  const villageZoom = map.getByRole("group", { name: "Village map zoom" });
  await villageZoom.getByRole("button", { name: "Zoom in" }).click();
  await expect(villageZoom.getByText("150%")).toBeVisible();
  await villageZoom.getByRole("button", { name: "Fit map" }).click();
  await expect(stops.getByRole("button")).toHaveCount(5);
  await expect(map.locator('[data-map-art="back-lanes"], [data-map-art="bell-loft"]')).toHaveCount(0);
  const painting = map.locator('[data-map-layer="painted-village"]');
  await expect(painting).toBeVisible();
  const dimensions = await painting.evaluate(async image => {
    const response = await fetch(image.getAttribute("href"));
    const bitmap = await createImageBitmap(await response.blob());
    return [bitmap.width, bitmap.height];
  });
  expect(dimensions).toEqual([1536, 1024]);
  await expect(map.locator("[data-map-bell-shutter]")).toBeVisible();
  expect(await map.locator("[data-map-layer]").evaluateAll(layers => layers.map(layer => layer.dataset.mapLayer)))
    .toEqual(["painted-village", "furnishings", "landmarks", "residents"]);
  const beforeMap = await page.locator(".world-clock").textContent();
  await zoomAllTheWay(map);
  const villageViewport = map.getByRole("region", { name: "Village map" });
  await panLeft(page, villageViewport);
  await expect(stops.getByRole("button", { name: /Market/ })).toHaveAttribute("aria-pressed", "true");
  await map.getByRole("button", { name: "Center on selected place" }).press("Enter");
  await expect.poll(() => villageViewport.evaluate(el => {
    const viewport = el.getBoundingClientRect();
    const marker = el.querySelector('[aria-pressed="true"]').getBoundingClientRect();
    const visibleCenter = viewport.left + el.clientLeft + el.clientWidth / 2;
    return Math.abs((marker.left + marker.width / 2) - visibleCenter);
  })).toBeLessThan(2);
  await stops.getByRole("button", { name: /Sema/ }).press("Enter");
  await expect(stops.getByRole("button", { name: /Sema/ })).toHaveAttribute("aria-pressed", "true");
  await map.getByRole("button", { name: "Fit map" }).tap();
  await expect(map.getByRole("status")).toHaveText("100%");
  await expect(page.locator(".world-clock")).toHaveText(beforeMap);
  await map.getByRole("button", { name: /Select Sema/ }).click();
  await expect(stops.getByRole("button", { name: /Sema/ })).toHaveAttribute("aria-pressed", "true");
  await map.getByRole("button", { name: "Select Poll’s forge on map" }).tap();
  await expect(stops.getByRole("button", { name: "Poll’s forge" })).toHaveAttribute("aria-pressed", "true");
  await map.getByRole("link", { name: "Ask Poll about Bess’s charcoal" }).click();
  await expect(page.locator("#world-action-act_ask_poll_about_charcoal")).toBeFocused();
  await stops.getByRole("button", { name: /Maren/ }).focus();
  await page.keyboard.press("Enter");
  await map.getByRole("link", { name: "Ask Maren for a wild-herb commission" }).click();
  await expect(page.locator("#world-action-act_maren_request_wild_herbs")).toBeFocused();
  await expect(page.locator("#world-action-act_maren_request_wild_herbs").getByRole("button").first()).toBeEnabled();
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);

  const explore = page.locator("#world-action-act_explore_village_bellhollow").getByRole("button", { name: /Explore/ });
  const sweepUntil = async (surveyButton, stop) => {
    for (let tick = 0; tick < 12 && !await stop.isVisible(); tick++) {
      if (await surveyButton.isEnabled()) await surveyButton.click();
      await page.clock.runFor(15_000);
      await closeDialogue(page);
    }
    await expect(stop).toBeVisible();
    const stopTask = page.getByRole("button", { name: "Stop", exact: true });
    if (await stopTask.isVisible()) await stopTask.click();
  };
  await sweepUntil(explore, stops.getByRole("button", { name: "Back Lanes" }));
  await expect(stops.getByRole("button")).toHaveCount(6);
  await expect(map.locator('[data-map-art="back-lanes"]')).toBeVisible();
  await expect(map.locator('[data-map-character="brandon"]')).toBeVisible();
  await expect(map.locator('[data-map-art="carters-yard"]')).toHaveCount(0);

  await page.getByRole("button", { name: "Voluntary reset", exact: true }).click();
  await page.getByRole("dialog", { name: "End this loop?" }).getByRole("button", { name: "End loop" }).click();
  await page.getByRole("button", { name: "Begin Loop 3", exact: true }).click();
  await expect(page.locator(".dialogue-box")).toBeVisible();
  await closeDialogue(page);
  await expect(map).toHaveCount(0);
  const hollow = page.getByRole("region", { name: "The Hollow map" });
  await expect(hollow).toBeVisible();
  const hollowStops = hollow.getByRole("group", { name: "Known Hollow places" });
  await expect(hollowStops.getByRole("button", { name: "Root Hollow" })).toBeVisible();
  await expect(hollowStops.getByRole("button", { name: "Cold Spring" })).toHaveCount(0);
  const artwork = hollow.locator('[data-map-layer="hollow-artwork"]');
  await expect(artwork).toBeVisible();
  await expect(artwork.locator("..")).toHaveAttribute("mask", /^url\(/);
  await expect(hollow.locator('[data-map-layer="survey-fog"]')).toHaveCount(1);
  await expect(hollowStops.getByRole("button", { name: "Shrine Stones" })).toHaveCount(0);
  const springCutout = hollow.locator('[data-survey-area="poi_hollow_spring"]');
  await expect(springCutout).toHaveCount(0);
  await expect(hollow.locator("[data-survey-area]")).toHaveCount(0);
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
  if (process.env.HOLLOW_UNSURVEYED_SCREENSHOT) await hollowView.screenshot({ path: process.env.HOLLOW_UNSURVEYED_SCREENSHOT });
  const walkHollow = page.locator("#world-action-act_explore_amulet_hollow").getByRole("button", { name: /Explore/ });
  await sweepUntil(walkHollow, hollowStops.getByRole("button", { name: "Cold Spring" }));
  await expect(springCutout).toHaveCount(1);
  await expect(hollow.locator('[data-survey-area="poi_hollow_shrine"]')).toHaveCount(0);
  await expect(hollow.locator('[data-survey-area="poi_hollow_west_watch"]')).toHaveCount(0);
  await expect(hollow.locator("[data-survey-area]")).toHaveCount(1);
  if (process.env.HOLLOW_PARTIAL_SCREENSHOT) await hollowView.screenshot({ path: process.env.HOLLOW_PARTIAL_SCREENSHOT });

  await page.getByRole("button", { name: "Voluntary reset", exact: true }).click();
  await page.getByRole("dialog", { name: "End this loop?" }).getByRole("button", { name: "End loop" }).click();
  await page.getByRole("button", { name: "Begin Loop 4", exact: true }).click();
  await expect(page.locator(".dialogue-box")).toBeVisible();
  await closeDialogue(page);
  await expect(springCutout).toHaveCount(1);
  await expect(hollow.locator("[data-survey-area]")).toHaveCount(1);
  await expect(hollowStops.getByRole("button", { name: "Cold Spring" })).toBeVisible();
  await nav.getByRole("button", { name: /Routes/ }).click();
  const atlas = page.getByRole("group", { name: "World route map zoom" });
  await zoomAllTheWay(atlas);
  const routes = page.getByRole("region", { name: "World route map" });
  const beforePan = await routes.evaluate(el => el.scrollLeft);
  await routes.scrollIntoViewIfNeeded();
  const bounds = await routes.boundingBox();
  await page.mouse.move(bounds.x + bounds.width * 0.7, bounds.y + bounds.height * 0.55);
  await page.mouse.down();
  await page.mouse.move(bounds.x + bounds.width * 0.3, bounds.y + bounds.height * 0.55, { steps: 6 });
  await page.mouse.up();
  await expect.poll(() => routes.evaluate(el => el.scrollLeft)).toBeGreaterThan(beforePan + 30);
  const known = page.getByLabel("Known destinations");
  await known.selectOption("village_bellhollow");
  await expect(page.getByRole("heading", { name: "Bellhollow", exact: true })).toBeVisible();
  await expect(atlas.getByRole("status")).toHaveText("400%");
  await page.locator(".route-execute").getByRole("button", { name: /^Travel/ }).click();
  await page.clock.runFor(46_000);
  await nav.getByRole("button", { name: /World/ }).click();
  await expect(stops.getByRole("button", { name: "Back Lanes" })).toBeVisible();

  // The ledger links the mill to the forge only after the yard survey.
  save.persistent.progress.explore_village_bellhollow = 70;
  await importSave();
  await expect(stops.getByRole("button", { name: "Bell Loft" })).toBeVisible();
  await expect(map.locator("[data-map-bell-shutter]")).toHaveCount(0);
  await expect(map.locator('[data-map-art="carters-yard"]')).toBeVisible();
  await stops.getByRole("button", { name: /Carter/ }).click();
  await expect(map).toContainText("wagon ledger");
  await expect(stops.getByRole("button")).toHaveCount(8);
  // At fit zoom the two nearby stops still have separately tappable pins.
  await map.getByRole("button", { name: /Select Sema/ }).tap();
  await expect(stops.getByRole("button", { name: /Sema/ })).toHaveAttribute("aria-pressed", "true");
  await map.getByRole("button", { name: /Select Bell Loft/ }).tap();
  await expect(stops.getByRole("button", { name: "Bell Loft" })).toHaveAttribute("aria-pressed", "true");
  await expect(map.getByText(/looks north over the whole treeline/)).toBeVisible();
  if (process.env.BELLHOLLOW_SCREENSHOT) await map.screenshot({ path: process.env.BELLHOLLOW_SCREENSHOT });

  Object.assign(save.flags, {
    map_known_wizard_tower_inner: true, map_known_wizard_tower_outer: true, map_known_ridge_beacon: true,
  });
  await importSave();
  await nav.getByRole("button", { name: /Routes/ }).click();
  const towerLabels = await routes.locator(".map-region-label").evaluateAll(labels => labels
    .filter(label => ["The Ritual Chamber", "Tower Approach", "Ridge Beacon"].includes(label.textContent))
    .map(label => {
      const rect = label.getBoundingClientRect();
      const map = label.ownerSVGElement.getBoundingClientRect();
      return { top: rect.top, bottom: rect.bottom, inside: rect.top >= map.top && rect.right <= map.right };
    }));
  expect(towerLabels).toHaveLength(3);
  expect(towerLabels.every(label => label.inside)).toBe(true);
  const ordered = towerLabels.sort((a, b) => a.top - b.top);
  expect(ordered[2].top).toBeGreaterThanOrEqual(ordered[1].bottom);

  // A remembered campsite still points to the faster sword action next loop.
  save.loop.currentRegionId = "amulet_hollow";
  save.flags.hollow_campsite_known = true;
  save.persistent.journal.topics.push("poi_hollow_shrine", "poi_hollow_herb_banks", "poi_hollow_game_trail");
  save.flags.known_old_campsite_sword = true;
  await importSave();
  await expect(hollowStops.getByRole("button", { name: "Shrine Stones" })).toBeVisible();
  await expect(hollow.locator('[data-map-art="shrine"]')).toBeVisible();
  await expect(hollow.locator('[data-survey-area="poi_hollow_shrine"]')).toHaveCount(1);
  await expect(hollow.locator('[data-survey-area="poi_hollow_campsite"]')).toHaveCount(1);
  await expect(hollowStops.getByRole("button", { name: "Herb Banks" })).toBeVisible();
  await expect(hollowStops.getByRole("button", { name: "Deer Trail" })).toBeVisible();
  await expect(hollow.locator('[data-map-art="herb-banks"]')).toBeVisible();
  await expect(springCutout).toHaveCount(0);
  // Maren's field lesson can reveal the banks on their own. Their footprint
  // must reach from the starting clearing along the walkable approach.
  const banksFootprint = hollow.locator('[data-survey-area="poi_hollow_herb_banks"]');
  expect(await banksFootprint.evaluate(polygon =>
    [[548, 472], [591, 465], [655, 445], [717, 415], [750, 364], [764, 316]]
      .every(([x, y]) => polygon.isPointInFill(new DOMPoint(x, y))),
  )).toBe(true);
  await expect(hollow.locator('[data-map-art="deer-trail"]')).toBeVisible();
  if (process.env.HOLLOW_SCREENSHOT) await hollow.screenshot({ path: process.env.HOLLOW_SCREENSHOT });
  await hollowStops.getByRole("button", { name: "Old Hunter’s Campsite" }).click();
  await hollow.getByRole("link", { name: "Get sword", exact: true }).click();
  const getSword = page.locator("#world-action-act_get_known_sword");
  await expect(getSword).toBeFocused();
  await getSword.getByRole("button", { name: /^Get sword/ }).click();
  await page.clock.runFor(4_000);
  await expect(page.locator(".sprite-dock canvas")).toHaveAttribute("data-pose", "armed");

  // A later loop can already know the two-step sequence. The map reaches
  // its closed disclosure so either task can still be selected individually.
  save.flags.bandit_wall_cleared = false;
  save.persistent.muscleMemory.lifetimeReps.rep_task_act_fight_bandit_sentry = 12;
  save.persistent.muscleMemory.lifetimeReps.rep_group_combat = 12;
  save.persistent.progress["compound:hollow_sword_and_sentry:finishes"] = 3;
  await importSave();
  await hollowStops.getByRole("button", { name: /Old Hunter/ }).click();
  await hollow.getByRole("link", { name: "Get sword", exact: true }).click();
  const sequence = page.getByRole("region", { name: "Fight sentry sequence" });
  await expect(sequence).toBeFocused();
  await expect(sequence.getByRole("button", { name: /^Get sword/ })).toBeEnabled();

  save.persistent.progress.explore_amulet_hollow = 100;
  await importSave();
  await expect(surveyTrees).toHaveCount(0);
  await expect(hollow.locator("[data-survey-area]")).toHaveCount(0);
  await expect(hollow.locator('[data-map-layer="forest"]')).toBeVisible();
  if (process.env.HOLLOW_SURVEYED_SCREENSHOT) await hollowView.screenshot({ path: process.env.HOLLOW_SURVEYED_SCREENSHOT });
});

test("Hollow artwork uses only the appropriate discovery cutouts and removes fog when surveyed", async ({ page }) => {
  const { save, importSave } = await stageBellhollow(page);
  save.loop.currentRegionId = "amulet_hollow";
  const hollow = page.getByRole("region", { name: "The Hollow map" });
  const artwork = hollow.locator('[data-map-layer="hollow-artwork"]');
  const maskHost = artwork.locator("..");
  for (const point of ["spring", "shrine", "west_watch"]) {
    const topic = "poi_hollow_" + point;
    save.persistent.journal.topics = [topic];
    await importSave();
    await expect(maskHost).toHaveAttribute("mask", /^url\(/);
    await expect(hollow.locator("[data-survey-area]")).toHaveCount(1);
    await expect(hollow.locator('[data-survey-area="' + topic + '"]')).toHaveCount(1);
  }
  save.persistent.progress.explore_amulet_hollow = 100;
  await importSave();
  await expect(artwork).toBeVisible();
  await expect(maskHost).not.toHaveAttribute("mask");
  await expect(hollow.locator('[data-map-layer="survey-fog"]')).toHaveCount(0);
});
