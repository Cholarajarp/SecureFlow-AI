import { expect, test } from "@playwright/test";

test("login page renders secureflow sign-in", async ({ page }) => {
  await page.goto("/login");
  await expect(page.getByRole("heading", { name: "SecureFlow AI" })).toBeVisible();
  await expect(page.getByLabel("Email")).toBeVisible();
});
