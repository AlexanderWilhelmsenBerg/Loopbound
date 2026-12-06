import { expect, test } from "@playwright/test";
import { readFileSync } from "node:fs";

async function dismissDialogue(page) {
  for (let i = 0; i < 12 && await page.locator(".dialogue-box").isVisible(); i++) {
    await page.locator(".dialogue-box").getByRole("button").first().click();
  }
}

test("restart the whole game from Settings on a narrow screen", async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 720 });
  await page.goto("/");
  await page.getByRole("radio", { name: /Short clock/ }).check();
  await page.getByRole("button", { name: "A girl", exact: true }).click();
  await dismissDialogue(page);
  const nav = page.getByRole("navigation", { name: "Game screens" });
  await nav.getByRole("button", { name: /Settings/ }).click();

  const pending = page.waitForEvent("download");
  await page.getByRole("button", { name: "Export save" }).click();
  const file = await (await pending).path();
  const save = JSON.parse(Buffer.from(readFileSync(file, "utf8"), "base64").toString("utf8"));
  save.loop.loopNumber = 3;
  save.flags.wore_amulet_once = true;
  save.flags.map_known_village_bellhollow = true;
  save.persistent.journal.topics.push("topic_sema_commission");
  await page.getByPlaceholder("Paste an exported save here to import.").fill(
    Buffer.from(JSON.stringify(save)).toString("base64")
  );
  await page.getByRole("button", { name: "Import save", exact: true }).click();
  await expect(page.locator(".loopnum")).toHaveText("Loop 3");

  const restart = page.getByRole("button", { name: "Restart game", exact: true });
  await restart.click();
  const dialog = page.getByRole("dialog", { name: "Restart the entire game?" });
  await expect(dialog).toContainText("map discoveries");
  await expect(dialog.getByRole("button", { name: "Cancel" })).toBeFocused();
  await dialog.getByRole("button", { name: "Cancel" }).click();
  await expect(restart).toBeFocused();
  await expect(page.locator(".loopnum")).toHaveText("Loop 3");
  await restart.click();
  await page.keyboard.press("Escape");
  await expect(dialog).not.toBeVisible();
  await restart.click();
  await dialog.getByRole("button", { name: "Erase save and restart" }).click();
  await expect(page.getByRole("button", { name: "A boy", exact: true })).toBeVisible();

  await page.reload();
  await expect(page.getByRole("radio", { name: "Standard", exact: true })).toBeChecked();
  await page.getByRole("button", { name: "A boy", exact: true }).click();
  await dismissDialogue(page);
  await expect(page.locator(".loopnum")).toHaveText("Loop 1");
  await expect(nav.getByRole("button", { name: /World/ })).toHaveAttribute("aria-current", "page");
  await nav.getByRole("button", { name: /Settings/ }).click();
  const newExport = page.waitForEvent("download");
  await page.getByRole("button", { name: "Export save" }).click();
  const newPath = await (await newExport).path();
  const fresh = JSON.parse(Buffer.from(readFileSync(newPath, "utf8"), "base64").toString("utf8"));
  expect(fresh.meta).toMatchObject({ protagonistGender: "boy", pacingPreset: "standard", totalLoops: 0 });
  expect(fresh.flags.map_known_village_bellhollow).toBeUndefined();
  expect(fresh.persistent.journal.topics).not.toContain("topic_sema_commission");
});
