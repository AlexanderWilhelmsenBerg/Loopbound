import { expect, test } from "@playwright/test";
import { start } from "./player-fixture.mjs";

const moves = [
  [["KeyW"], "north"], [["KeyS"], "south"], [["ArrowRight"], "east"], [["ArrowLeft"], "west"],
  [["KeyW", "KeyD"], "northeast"], [["KeyS", "KeyA"], "southwest"],
  [["KeyW", "KeyA"], "northwest"], [["KeyS", "KeyD"], "southeast"],
];

test("Wren faces and moves eight ways on keyboard while the game clock and fog stay put", async ({ page }) => {
  const { save, load } = await start(page, "girl");
  save.loop.currentRegionId = "amulet_hollow";
  await load();
  const hollow = page.getByRole("region", { name: "The Hollow map" });
  const viewport = hollow.getByRole("region", { name: "Hollow map", exact: true });
  const hero = hollow.locator('[data-map-character="protagonist"]');
  const clock = page.locator(".world-clock");
  const beforeTime = await clock.textContent();
  await expect(hero.locator('[data-overworld-sprite="wren"]')).toBeVisible();
  await viewport.focus();
  await page.keyboard.press("KeyE");
  await expect(hollow.locator(".bellhollow-map-details")).toBeFocused();
  await viewport.focus();
  const beforeTap = await hero.getAttribute("transform");
  await page.keyboard.press("ArrowRight");
  await expect(hero).toHaveAttribute("data-facing", "east");
  await expect(hero).not.toHaveAttribute("transform", beforeTap ?? "");
  await page.keyboard.press("ArrowLeft");

  for (const [keys, facing] of moves) {
    const before = await hero.getAttribute("transform");
    for (const key of keys) await page.keyboard.down(key);
    await page.clock.runFor(130);
    await expect(hero).toHaveAttribute("data-facing", facing);
    await expect(hero).not.toHaveAttribute("transform", before ?? "");
    for (const key of keys) await page.keyboard.up(key);
  }

  const still = await hero.getAttribute("transform");
  await page.clock.runFor(300);
  await expect(hero).toHaveAttribute("transform", still ?? "");
  await expect(hero).toHaveAttribute("data-pose", "idle");
  await expect(clock).toHaveText(beforeTime ?? "");
  await expect(hollow.getByRole("button", { name: "Cold Spring", exact: true })).toHaveCount(0);
  await expect(hollow.locator('[data-map-character="sentry"]')).toHaveCount(0);
});

test.describe("touch controls", () => {
  test.use({ hasTouch: true });

  test("Kestrel moves on a held diagonal and keeps his position through the spring scene", async ({ page }) => {
    const { save, load } = await start(page);
    await page.setViewportSize({ width: 390, height: 840 });
    save.loop.currentRegionId = "amulet_hollow";
    save.persistent.journal.topics.push("poi_hollow_spring", "poi_hollow_west_watch");
    await load();
    const hollow = page.getByRole("region", { name: "The Hollow map" });
    const viewport = hollow.getByRole("region", { name: "Hollow map", exact: true });
    const hero = hollow.locator('[data-map-character="protagonist"]');
    await expect(hero.locator('[data-overworld-sprite="kestrel"]')).toBeVisible();
    await expect(hollow.locator('[data-overworld-sprite="sentry"]')).toBeVisible();
    await hollow.getByRole("group", { name: "Known Hollow places" })
      .getByRole("button", { name: /Western Watch Route/ }).click();
    await hollow.getByRole("button", { name: "Move east", exact: true }).press("Enter");
    await expect.poll(() => viewport.evaluate(node => node.scrollLeft)).toBeGreaterThan(40);

    const first = await hero.getAttribute("transform");
    const northeast = hollow.getByRole("button", { name: "Move northeast" });
    await northeast.scrollIntoViewIfNeeded();
    const bounds = await northeast.boundingBox();
    expect(bounds).not.toBeNull();
    const touch = await page.context().newCDPSession(page);
    await touch.send("Input.dispatchTouchEvent", { type: "touchStart", touchPoints: [{
      x: Math.round(bounds.x + bounds.width / 2), y: Math.round(bounds.y + bounds.height / 2),
    }] });
    await page.clock.runFor(350);
    await expect(hero).toHaveAttribute("data-facing", "northeast");
    await expect(hero).not.toHaveAttribute("transform", first ?? "");
    await touch.send("Input.dispatchTouchEvent", { type: "touchEnd", touchPoints: [] });
    await touch.detach();
    await expect(hero).toHaveAttribute("data-pose", "idle");

    const parked = await hero.getAttribute("transform");
    await hollow.getByRole("button", { name: "Cold Spring", exact: true }).click();
    await hollow.getByRole("link", { name: "Fill water at the Cold Spring" }).click();
    await page.locator("#world-action-act_fill_water_at_hollow_spring")
      .getByRole("button", { name: /^Fill water/ }).click();
    const spring = page.getByRole("region", { name: "Cold Spring", exact: true });
    await expect(spring.locator('[data-scene-sprite="kestrel"]')).toBeVisible();
    await page.clock.runFor(5500);
    await expect(spring).toHaveCount(0);
    await expect(hero).toHaveAttribute("transform", parked ?? "");
    await expect(hero).toHaveAttribute("data-facing", "northeast");
  });
});
