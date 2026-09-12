import { test, expect } from "@playwright/test";

async function closeDialogue(page) {
  for (let guard = 0; guard < 12; guard += 1) {
    const dialogue = page.locator(".dialogue-box");
    if ((await dialogue.count()) === 0 || !(await dialogue.isVisible())) return;
    const button = dialogue.getByRole("button").first();
    if ((await button.count()) === 0) return;
    await button.click();
  }
}

test.beforeEach(async ({ page }) => {
  await page.goto("/");
});

test("boots, selects a character, and navigates the main screens", async ({ page }) => {
  await expect(page.getByRole("heading", { name: "LOOPBOUND" })).toBeVisible();
  await page.getByRole("button", { name: "A boy" }).click();
  await closeDialogue(page);

  const nav = page.getByRole("navigation", { name: "Game screens" });
  await expect(nav).toBeVisible();
  await expect(page.getByText("Time is waiting", { exact: false })).toBeVisible();

  await nav.getByRole("button", { name: /Routes/ }).click();
  await expect(page.getByRole("heading", { name: "Routes" })).toBeVisible();

  await nav.getByRole("button", { name: /Skills/ }).click();
  await expect(page.getByRole("heading", { name: "Skills" })).toBeVisible();

  await nav.getByRole("button", { name: /Journal/ }).click();
  await expect(page.getByRole("heading", { name: "Journal" })).toBeVisible();
});

test("Content Studio renders resolved content and can apply a safe live edit", async ({ page }) => {
  await page.getByRole("button", { name: "A girl" }).click();
  await closeDialogue(page);

  // The Content Studio is a dev tool parked at the bottom of Settings, not a
  // seventh destination in the player's navigation bar.
  const nav = page.getByRole("navigation", { name: "Game screens" });
  await nav.getByRole("button", { name: /Settings/ }).click();
  await page.getByRole("button", { name: "Open Content Studio" }).click();

  await expect(page.getByRole("heading", { name: "Admin · Content Studio" })).toBeVisible();
  await expect(page.getByRole("heading", { name: "Diminishing-return simulator" })).toBeVisible();
  await expect(page.locator(".admin-view textarea")).not.toHaveValue("");

  await page.getByRole("button", { name: "Apply live" }).click();
  await expect(page.locator(".admin-status")).toContainText("Applied live");
});
