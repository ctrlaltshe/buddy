/**
 * E2E: Full flow with demo mode (NEXT_PUBLIC_DEMO_MODE=true).
 * Run: npm run test:e2e (starts dev server and runs tests)
 * For real Supabase, use auth.spec.ts and set TEST_USER_EMAIL / TEST_PASSWORD.
 */
import { test, expect } from "@playwright/test";

test.describe("Buddy MVP flow (demo mode)", () => {
  test("home redirects to dashboard when demo mode", async ({ page }) => {
    await page.goto("/", { waitUntil: "networkidle" });
    await expect(page).toHaveURL(/\/dashboard/, { timeout: 10000 });
  });

  test("dashboard shows create form and reminder list", async ({ page }) => {
    await page.goto("/dashboard");
    await expect(page.getByRole("heading", { name: /Buddy/i })).toBeVisible();
    await expect(page.getByPlaceholder(/remind me/i)).toBeVisible();
    await expect(page.getByText(/On your radar|Nothing here yet/i)).toBeVisible();
  });

  test("add reminder via natural language", async ({ page }) => {
    await page.goto("/dashboard");
    await page.getByPlaceholder(/remind me/i).fill("remind me to take vitamins at 8pm");
    await page.getByRole("button", { name: /^Add$/i }).click();
    await expect(page.getByText(/take vitamins/i).first()).toBeVisible({ timeout: 5000 });
  });

  test("snooze and complete reminder", async ({ page }) => {
    await page.goto("/dashboard");
    await page.getByPlaceholder(/remind me/i).fill("remind me to call Mom tomorrow at 10am");
    await page.getByRole("button", { name: /^Add$/i }).click();
    await expect(page.getByText(/call Mom/i).first()).toBeVisible({ timeout: 5000 });
    const snoozeBtn = page.getByRole("button", { name: /Snooze/i }).first();
    await snoozeBtn.click();
    await expect(page.getByText(/call Mom/i).first()).toBeVisible({ timeout: 3000 });
    await page.getByRole("button", { name: /Done/i }).first().click();
    await expect(page.getByText(/call Mom/i)).not.toBeVisible();
  });

  test("settings page loads and back to dashboard", async ({ page }) => {
    await page.goto("/settings");
    await expect(page).toHaveURL(/\/settings|\/login/);
    if (await page.getByRole("heading", { name: /Settings/i }).isVisible()) {
      await page.getByRole("link", { name: /Back to dashboard/i }).click();
      await expect(page).toHaveURL(/\/dashboard/);
    }
  });
});
