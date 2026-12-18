import { expect, test } from "@playwright/test";
import { start } from "./player-fixture.mjs";

test.use({ hasTouch: true, isMobile: true });

test("Act I pins are spaced, selectable and pinch zoom never chooses a stop", async ({ page }) => {
  const { save, load } = await start(page);
  await page.setViewportSize({ width: 320, height: 840 });
  save.loop.currentRegionId = "village_bellhollow";
  for (const id of [
    "orchard_row", "orchard_gate", "briar_lane", "creek_ford", "fallen_oak", "amulet_hollow",
    "village_bellhollow", "forest_path", "bandit_camp", "wizard_tower_outer", "wizard_tower_inner",
    "ridge_beacon", "old_mill", "bell_relay", "slate_quarry", "charcoal_ring",
  ]) save.flags["map_known_" + id] = true;
  await load(/Routes/);
  const routes = page.getByRole("region", { name: "World route map" });
  const tools = page.getByRole("group", { name: "World route map zoom" });
  const selector = page.getByLabel("Known destinations");
  await expect(routes.getByRole("button", { name: /Witch/ })).toHaveCount(0);
  await expect(routes.locator('[data-overview-landmark="witch_clearing"]')).toHaveCount(0);
  await expect(selector).toHaveValue("village_bellhollow");

  // Test the physical hit shapes, not SVG text bounding boxes.
  const circles = await routes.locator(".map-hit-target").evaluateAll((hits) =>
    hits.map((hit) => {
      const rect = hit.getBoundingClientRect();
      return { x: rect.left + rect.width / 2, y: rect.top + rect.height / 2, r: rect.width / 2 };
    })
  );
  expect(circles).toHaveLength(16);
  for (const [i, a] of circles.entries()) {
    for (const b of circles.slice(i + 1)) expect(Math.hypot(b.x - a.x, b.y - a.y)).toBeGreaterThan(a.r + b.r);
  }
  expect(await selector.evaluate((el) => el.getBoundingClientRect().height)).toBeGreaterThanOrEqual(48);

  await routes.scrollIntoViewIfNeeded();
  const bounds = await routes.boundingBox();
  const x = Math.round(bounds.x + bounds.width * 0.46);
  const y = Math.round(bounds.y + bounds.height * 0.5);
  const session = await page.context().newCDPSession(page);
  const points = (halfSpan, drift = 0) =>
    [{ x: x - halfSpan + drift, y, id: 1 }, { x: x + halfSpan + drift, y, id: 2 }];
  const touch = (type, touchPoints) => session.send("Input.dispatchTouchEvent", { type, touchPoints });
  await touch("touchStart", points(30));
  await touch("touchMove", points(50));
  await touch("touchMove", points(62));
  await touch("touchEnd", []);
  await expect(tools.getByRole("status")).toHaveText(/^20[5-9]%$/);
  await expect(selector).toHaveValue("village_bellhollow");
  const before = await routes.evaluate((element) => {
    const art = element.querySelector(".map-canvas");
    return { pan: element.scrollLeft, width: art.offsetWidth };
  });
  expect((before.pan + bounds.width * 0.46) / before.width).toBeCloseTo(0.46, 1);

  await touch("touchStart", [{ x, y, id: 1 }]);
  await touch("touchMove", [{ x: x - 62, y, id: 1 }]);
  await touch("touchEnd", []);
  await expect.poll(() => routes.evaluate((element) => element.scrollLeft)).toBeGreaterThan(before.pan + 25);
  await expect(selector).toHaveValue("village_bellhollow");

  await tools.getByRole("button", { name: "Fit map" }).click();
  await expect(tools.getByRole("status")).toHaveText("100%");
  await routes.getByRole("button", { name: /^Forest Path/ }).locator(".map-hit-target").tap();
  await expect(selector).toHaveValue("forest_path");
  await selector.selectOption("bell_relay");
  await expect(page.getByRole("heading", { name: "The Birch Bell Relay" })).toBeVisible();
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(320);
});

test("travel from the witch to Bellhollow still walks through Forest Path", async ({ page }) => {
  const { save, load } = await start(page);
  save.loop.currentRegionId = "witch_clearing";
  save.loop.worldState.path_open = true;
  Object.assign(save.flags, {
    scroll_life_lead: true,
    map_known_forest_path: true,
    map_known_village_bellhollow: true,
    map_known_witch_clearing: true,
  });
  save.persistent.progress["travel:arrivals:witch_clearing"] = 3;
  save.persistent.progress["travel:arrivals:village_bellhollow"] = 2;
  await load(/Routes/);
  const routes = page.getByRole("region", { name: "World route map" });
  await expect(routes.locator('[data-overview-landmark="witch_clearing"]')).toBeVisible();
  const picker = page.getByLabel("Known destinations");
  await picker.selectOption("village_bellhollow");
  await expect(page.getByRole("button", { name: "Show first leg to Forest Path" })).toBeVisible();
  await expect(page.getByText(/Bellhollow: 2\/3\./)).toBeVisible();

  save.persistent.progress["travel:arrivals:village_bellhollow"] = 3;
  await load(/Routes/);
  await picker.selectOption("village_bellhollow");
  await expect(page.getByText(/Witch's Clearing → Forest Path → Bellhollow/)).toBeVisible();
  await expect(routes.locator('[data-on-itinerary="true"]')).toHaveCount(2);
  const selectedTrails = routes.locator('[data-on-itinerary="true"] > .overview-trail-line');
  await expect(selectedTrails.first()).toHaveCSS("stroke-width", "4px");
  await expect(routes.locator('[data-on-itinerary="false"] > .overview-trail-line').first()).toHaveCSS("stroke-width", "2.35px");
  await page.getByRole("button", { name: /^Travel to Bellhollow/ }).click();
  await expect(page.locator(".route-execute").getByRole("button", { name: /^Travel to Bellhollow/ })).toBeDisabled();
  await expect(page.getByText("Traveling to Forest Path", { exact: true })).toBeVisible();
  await page.clock.runFor(16_000);
  await expect(page.getByText("Traveling to Bellhollow", { exact: true })).toBeVisible();
  await page.clock.runFor(35_000);
  await expect(routes.getByRole("button", { name: /^Bellhollow, current location/ })).toBeVisible();
});

test("the atlas uses complete hard-edge area tiles without revealing unsurveyed stops", async ({ page }) => {
  const { save, load } = await start(page);
  save.loop.currentRegionId = "village_bellhollow";
  Object.assign(save.flags, { map_known_amulet_hollow: true, map_known_wizard_tower_outer: true });
  await load(/Routes/);
  const routes = page.getByRole("region", { name: "World route map" });
  const village = routes.locator('[data-overview-landmark="village_bellhollow"]');
  const hollow = routes.locator('[data-overview-landmark="amulet_hollow"]');
  const tower = routes.locator('[data-overview-landmark="wizard_tower_outer"]');
  await expect(village).toHaveAttribute("viewBox", "0 0 1536 1024");
  const tile = village.locator("[data-overview-direct-tile]");
  await expect(tile).toHaveAttribute("href", /bellhollow-painted-village/);
  await expect(tile).toHaveCSS("filter", "none");
  await expect(village.locator("mask")).toHaveCount(0);
  await expect(routes.locator("[data-overview-waterways] + [data-overview-ground-trails]")).toHaveCount(1);
  await expect(hollow.locator('[data-map-layer="survey-fog"]')).toHaveCount(1);
  await expect(hollow.locator('[data-survey-area="poi_hollow_spring"]')).toHaveCount(0);
  await expect(tower.locator('[data-map-overlay="cistern-stone-cover"]')).toHaveCount(1);

  save.persistent.journal.topics.push("poi_hollow_spring", "poi_tower_dry_cistern");
  await load(/Routes/);
  await expect(hollow.locator('[data-survey-area="poi_hollow_spring"]')).toHaveCount(1);
  await expect(tower.locator('[data-map-overlay="cistern-stone-cover"]')).toHaveCount(0);
});
