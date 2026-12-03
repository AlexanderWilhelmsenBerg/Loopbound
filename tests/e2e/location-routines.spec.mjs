import { test, expect } from "@playwright/test";
import { readFileSync } from "node:fs";

test("local activity changes as the actual clock advances, without adding a log or a control", async ({ page }) => {
  await page.setViewportSize({ width: 400, height: 700 });
  await page.goto("/");
  await page.getByRole("button", { name: "A boy" }).click();
  for (let guard = 0; guard < 12; guard++) {
    const dialogue = page.locator(".dialogue-box");
    if (!(await dialogue.isVisible())) break;
    await dialogue.getByRole("button").first().click();
  }
  const nav = page.getByRole("navigation", { name: "Game screens" });
  await nav.getByRole("button", { name: /Settings/ }).click();
  const pending = page.waitForEvent("download");
  await page.getByRole("button", { name: "Export save" }).click();
  const path = await (await pending).path();
  if (!path) throw new Error("Exported save had no local path");
  const save = JSON.parse(Buffer.from(readFileSync(path, "utf8").trim(), "base64").toString("utf8"));
  save.settings.textScale = 1.3;
  save.flags.wore_amulet_once = true;
  save.flags.bandit_wall_cleared = true;
  save.loop.loopNumber = 2;
  save.loop.currentRegionId = "village_bellhollow";
  save.loop.activeTask = null;
  save.loop.pendingDialogue = null;
  save.loop.ended = null;
  save.pendingSummary = null;
  save.loop.inLoopClockSec = 2 * 3600 - 30;
  save.loop.doomClock.elapsedSec = save.loop.inLoopClockSec;
  await page.getByPlaceholder("Paste an exported save here to import…")
    .fill(Buffer.from(JSON.stringify(save), "utf8").toString("base64"));
  await page.getByRole("button", { name: "Import save" }).click();
  await expect(page.getByText("Save imported.")).toBeVisible();
  await nav.getByRole("button", { name: /World/ }).click();
  const local = page.locator(".location-routine");
  await expect(local).toContainText("baker");
  await expect(local).toHaveCount(1);
  await expect(local.getByRole("button")).toHaveCount(0);
  await expect(page.locator("#story-log")).not.toContainText("baker");
  await page.getByRole("button", { name: /Mingle/ }).click();
  await expect(local).toContainText("bent hinge");
  await expect(local).toHaveCount(1);
  await expect(page.locator("#story-log")).not.toContainText("bent hinge");
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true);
});
