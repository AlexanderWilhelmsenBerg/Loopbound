import { test, expect } from "@playwright/test";
import { readFileSync } from "node:fs";

async function skipDialogue(page) {
  const dialogue = page.locator(".dialogue-box");
  for (let n = 0; n < 12 && await dialogue.isVisible(); n++) await dialogue.getByRole("button").first().click();
}

test("actual backfires reveal sensations over loops, never a numeric instability meter", async ({ page }) => {
  test.slow();
  await page.setViewportSize({ width: 400, height: 800 });
  await page.clock.install();
  await page.goto("/");
  await page.getByRole("button", { name: "A girl", exact: true }).click();
  await skipDialogue(page);
  const nav = page.getByRole("navigation", { name: "Game screens" });
  await nav.getByRole("button", { name: /Settings/ }).click();
  const download = page.waitForEvent("download");
  await page.getByRole("button", { name: "Export save", exact: true }).click();
  const path = await (await download).path();
  if (!path) throw new Error("Missing starting save");
  // Start at the already earned Evocation threshold so this browser regression
  // can drive the actual no–Mana Control scene without replaying the full Act.
  const save = JSON.parse(Buffer.from(readFileSync(path, "utf8"), "base64").toString("utf8"));
  Object.assign(save.flags, { wore_amulet_once: true, bandit_wall_cleared: true, school_evocation_known: true });
  save.loop.currentRegionId = "amulet_hollow";
  save.loop.loopNumber = 2;
  save.persistent.aptitude.evocation.level = 1;
  save.persistent.journal.topics.push("poi_hollow_spring");
  save.loop.pendingDialogue = null;
  await page.getByPlaceholder("Paste an exported save here to import…").fill(Buffer.from(JSON.stringify(save), "utf8").toString("base64"));
  await page.getByRole("button", { name: "Import save", exact: true }).click();
  await expect(page.getByText("Save imported.")).toBeVisible();
  await nav.getByRole("button", { name: /World/ }).click();

  const sensation = page.locator(".magic-sensation");
  for (let loop = 2; loop <= 4; loop++) {
    await expect(sensation).toHaveCount(0);
    const cast = page.locator(".action-row", { hasText: "Overchannel the amulet" })
      .getByRole("button", { name: /Overchannel/ });
    await cast.click();
    await page.clock.runFor(18_000);
    await expect(page.locator(".dialogue-box")).toContainText("You pull");
    await skipDialogue(page);
    await page.getByRole("button", { name: `Begin Loop ${loop + 1}`, exact: true }).click();
    await skipDialogue(page);
  }
  await expect(sensation).toContainText("Magic Sense: Quiet");
  await expect(sensation.getByRole("progressbar")).toHaveCount(0);
  await expect(sensation).not.toContainText(/[0-9%]/);
  await expect(page.locator(".action-row", { hasText: "Let the strain run into wet stone" })).toBeVisible();
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
});
