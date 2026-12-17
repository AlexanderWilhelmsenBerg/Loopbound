import { test, expect } from "@playwright/test";
import { start } from "./player-fixture.mjs";

test("the ward pulses on the gate arch until unweaving, with a static reduced-motion version", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "no-preference" });
  const { save, load } = await start(page);
  save.loop.currentRegionId = "wizard_tower_outer";
  await load();
  const ward = page.locator('[data-map-layer="outer-glyphs"]');
  const halo = ward.locator(".tower-ward-halo");
  const switchTo = name => page.getByRole("group", { name: "Tower approach" }).getByRole("button", { name, exact: true });

  await expect(ward).toHaveAttribute("data-glow", "active");
  await expect(halo).toHaveCSS("animation-name", "tower-ward-bloom");
  const [low, high] = await halo.evaluate(element => {
    const glow = element.getAnimations()[0];
    glow.pause();
    glow.currentTime = 0;
    const minimum = Number(getComputedStyle(element).opacity);
    glow.currentTime = 1800;
    return [minimum, Number(getComputedStyle(element).opacity)];
  });
  expect(high - low).toBeGreaterThan(.3);

  await switchTo("Grounds").click();
  await expect(ward).toHaveAttribute("data-glow", "active");
  await expect(halo).toHaveCSS("animation-name", "tower-ward-bloom");
  await page.emulateMedia({ reducedMotion: "reduce" });
  await expect(halo).toHaveCSS("animation-name", "none");
  await expect(halo).toBeVisible();

  save.loop.worldState.gate_open = true;
  await load();
  await switchTo("Gate").click();
  await expect(ward).toHaveAttribute("data-glow", "dim");
  await expect(halo).toHaveCount(0);
  await expect(page.locator('[data-map-layer="open-tower-gate"]')).toBeVisible();
  await switchTo("Grounds").click();
  await expect(ward).toHaveAttribute("data-glow", "dim");
  await expect(halo).toHaveCount(0);
});
