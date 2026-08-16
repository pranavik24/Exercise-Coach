import { test, expect } from "@playwright/test";

test.describe("ReForm entry flow", () => {
  test("shows the personal-baseline promise and exercise choices", async ({ page }) => {
    await page.goto("/");
    await expect(page.getByRole("link", { name: "ReForm" })).toBeVisible();
    await expect(page.getByRole("heading", { name: /Notice when your movement starts to change/i })).toBeVisible();
    await expect(page.getByRole("link", { name: /Squat/i })).toBeVisible();
    await expect(page.getByRole("link", { name: /Lateral Arm Raise/i })).toBeVisible();
    await expect(page.getByRole("link", { name: /Push-up/i })).toHaveCount(0);
    await expect(page.getByRole("link", { name: /^Plank$/i })).toHaveCount(0);
    await expect(page.getByText(/No perfect-body standard/i)).toBeVisible();
  });

  test("opens setup without requesting camera access until the user opts in", async ({ page }) => {
    await page.goto("/session?exercise=squat");
    await expect(page.getByRole("heading", { name: /Notice the moment your movement changes/i })).toBeVisible();
    await expect(page.getByRole("button", { name: /Enable camera/i })).toBeVisible();
    await expect(page.getByRole("button", { name: /Start calibration/i })).toBeDisabled();
  });
});
