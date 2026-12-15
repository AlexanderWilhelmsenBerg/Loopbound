import { test, expect } from "@playwright/test";
import { readFileSync } from "node:fs";

test("Bellhollow’s errands change the Forest Path rescue and Maren’s bench at phone width", async ({ page }) => {
  test.slow();
  await page.setViewportSize({ width: 400, height: 780 });
  await page.clock.install();
  await page.goto("/");
  await page.getByRole("button", { name: "A girl", exact: true }).click();

  const dialogue = page.locator(".dialogue-box");
  const closeDialogue = async () => {
    for (let i = 0; i < 12 && await dialogue.isVisible(); i++) {
      await dialogue.getByRole("button").first().click();
    }
  };
  await closeDialogue();
  const nav = page.getByRole("navigation", { name: "Game screens" });
  await nav.getByRole("button", { name: /Settings/ }).click();
  const download = page.waitForEvent("download");
  await page.getByRole("button", { name: "Export save", exact: true }).click();
  const path = await (await download).path();
  if (!path) throw new Error("The initial save was not downloaded");
  const save = JSON.parse(Buffer.from(readFileSync(path, "utf8"), "base64").toString("utf8"));
  // Stage the existing route out of the Hollow. The player earns all the
  // errands, resources and landmark knowledge through their actual UI actions.
  Object.assign(save.flags, {
    wore_amulet_once: true,
    bandit_wall_cleared: true,
    map_known_village_bellhollow: true,
    map_known_forest_path: true,
  });
  Object.assign(save.loop, { currentRegionId: "village_bellhollow", loopNumber: 2, pendingDialogue: null });
  save.loop.worldState.path_open = true;
  await page.getByPlaceholder("Paste an exported save here to import…").fill(Buffer.from(JSON.stringify(save)).toString("base64"));
  await page.getByRole("button", { name: "Import save", exact: true }).click();
  await expect(page.getByText("Save imported.")).toBeVisible();
  await nav.getByRole("button", { name: /World/ }).click();

  const map = page.getByRole("region", { name: "Bellhollow village map" });
  const row = id => page.locator(`#world-action-${id}`);
  const perform = async (id, name, ms) => {
    await row(id).getByRole("button", { name }).click();
    await page.clock.runFor(ms);
  };
  const travel = async (name) => {
    await nav.getByRole("button", { name: /Routes/ }).click();
    await page.locator(".map-region-node").and(page.getByRole("button", { name, exact: true })).click();
    await page.locator(".route-execute").getByRole("button", { name: /^Travel/ }).click();
    await page.clock.runFor(21_000);
    await nav.getByRole("button", { name: /World/ }).click();
  };

  await expect(map.getByRole("button", { name: "Bell Loft", exact: true })).toHaveCount(0);
  await map.getByRole("button", { name: "Maren’s bench", exact: true }).click();
  await expect(map.getByRole("link", { name: /Bram/ })).toHaveCount(0);
  await map.getByRole("button", { name: "Poll’s forge", exact: true }).click();
  await map.getByRole("link", { name: "Ask Poll about Bess’s charcoal" }).click();
  await expect(row("act_ask_poll_about_charcoal")).toBeFocused();
  await perform("act_ask_poll_about_charcoal", /Read the tally/, 5500);
  await expect(dialogue).toContainText("Bess marked the load ready");
  await expect(dialogue.locator('[data-portrait="poll"]')).toBeVisible();
  await closeDialogue();
  await nav.getByRole("button", { name: /Journal/ }).click();
  await page.getByRole("button", { name: "People", exact: true }).click();
  await expect(page.locator('.journal-person [data-portrait="poll"]')).toBeVisible();
  await expect(page.locator('.journal-person [data-portrait="bess_orm"]')).toHaveCount(0);
  await nav.getByRole("button", { name: /World/ }).click();
  await perform("act_inspect_pike_storm_bell", /Go up with Orren/, 8500);
  await expect(dialogue).toContainText("I need it to have one out on the road");
  await closeDialogue();
  const clock = await page.locator(".world-clock").innerText();
  await map.getByRole("button", { name: "Bell Loft", exact: true }).click();
  await expect(map.locator('[data-map-art="bell-loft"]')).toBeVisible();
  await map.getByRole("link", { name: "Refit the storm bell’s rope guide" }).click();
  await expect(row("act_fix_pike_rope_guide")).toBeFocused();
  await expect(page.locator(".world-clock")).toHaveText(clock);
  await expect(row("act_fix_pike_rope_guide").getByRole("button", { name: /^Fit the grooved offcut/ })).toHaveCount(0);

  await travel("Forest Path");
  await perform("act_follow_orm_cart", /^Do it — Follow the black flecks/, 10_500);
  await expect(row("act_fetch_orm_charcoal")).toContainText("Day 1 · 16:00");
  await expect(page.locator('.location-routine [data-portrait="bess_orm"]')).toBeVisible();
  await perform("act_fetch_orm_charcoal", /Lift the sack/, 3500);
  await expect(dialogue).toContainText("Bess Orm");
  await expect(dialogue.locator('[data-portrait="bess_orm"]')).toBeVisible();
  await closeDialogue();
  await travel("Bellhollow");
  const delivery = row("act_deliver_orm_charcoal").getByRole("button", { name: /Set the charcoal/ });
  await delivery.click();
  await page.clock.runFor(1000);
  await expect(delivery.getByRole("progressbar", { name: "Current action progress" })).toBeVisible();
  await expect(delivery).not.toContainText("Can't afford");
  await page.clock.runFor(3500);
  await expect(dialogue).toContainText("Still dry");
  await closeDialogue();
  await expect(page.locator(".location-routine")).toContainText("Poll’s coals");

  await row("act_fix_pike_rope_guide").getByRole("button", { name: /^Fit the grooved offcut/ }).click();
  await perform("act_fix_pike_rope_guide", /^Do it — Fit the grooved offcut/, 5500);
  await expect(dialogue).toContainText("a carter below raises a hand");
  await closeDialogue();
  await expect(page.locator(".location-routine")).toContainText("Orren’s warning");

  await travel("Forest Path");
  await row("act_find_bram_shelter").getByRole("button", { name: /^Take the way through the roots/ }).click();
  await perform("act_find_bram_shelter", /^Do it — Take the way through the roots/, 5500);
  await expect(dialogue).toContainText("His eyes stay closed");
  await closeDialogue();
  await perform("act_bind_bram_wound", /Fold his sash/, 12_500);
  await row("act_help_bram_to_handcart").getByRole("button", { name: /^Use Bess’s spare sack/ }).click();
  await perform("act_help_bram_to_handcart", /^Do it — Use Bess’s spare sack/, 5500);
  await dialogue.getByRole("button", { name: "Continue", exact: true }).click();
  await expect(dialogue).toContainText("Maren’s in ten minutes");
  await closeDialogue();

  await travel("Bellhollow");
  await expect(page.locator(".location-routine")).toContainText("Bess’s charcoal is heating the wash water");
  await expect(page.locator(".location-routine")).toContainText("Orren has kept a gap");
  await map.getByRole("button", { name: "Maren’s bench", exact: true }).click();
  await map.getByRole("link", { name: "Check on Bram at Maren’s bench" }).click();
  await expect(row("act_visit_bram_at_maren")).toBeFocused();
  await expect(map.getByRole("link", { name: "Speak to Bram after his rest" })).toHaveCount(0);
  await perform("act_visit_bram_at_maren", /Ask Maren how he is doing/, 3500);
  await expect(dialogue).toContainText("Let him lie for now");
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
});
