import { expect } from "@playwright/test";
import { readFileSync } from "node:fs";

export async function dismissDialogue(page) {
  const dialogue = page.locator(".dialogue-box");
  for (let line = 0; line < 12 && (await dialogue.isVisible()); line++) {
    await dialogue.getByRole("button").first().click();
  }
}

export async function start(page, protagonist = "boy") {
  await page.setViewportSize({ width: 400, height: 840 });
  await page.clock.install();
  await page.goto("/");
  await page.getByRole("radio", { name: "Short clock (experimental)", exact: true }).check();
  await page.getByRole("button", { name: "A " + protagonist, exact: true }).click();
  await dismissDialogue(page);
  const nav = page.getByRole("navigation", { name: "Game screens" });
  await nav.getByRole("button", { name: /Settings/ }).click();
  const download = page.waitForEvent("download");
  await page.getByRole("button", { name: "Export save", exact: true }).click();
  const path = await (await download).path();
  const save = JSON.parse(Buffer.from(readFileSync(path, "utf8"), "base64").toString("utf8"));
  Object.assign(save.flags, { wore_amulet_once: true, bandit_wall_cleared: true });
  Object.assign(save.loop, { loopNumber: 2, pendingDialogue: null });

  async function load(screen = /World/) {
    await nav.getByRole("button", { name: /Settings/ }).click();
    await page
      .getByPlaceholder(/Paste an exported save here to import/)
      .fill(Buffer.from(JSON.stringify(save)).toString("base64"));
    await page.getByRole("button", { name: "Import save", exact: true }).click();
    await expect(page.getByText("Save imported.")).toBeVisible();
    await nav.getByRole("button", { name: screen }).click();
  }
  return { save, nav, load };
}
