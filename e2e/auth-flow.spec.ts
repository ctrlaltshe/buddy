/**
 * E2E: Auth + dashboard with real Supabase.
 * Set TEST_USER_EMAIL and TEST_PASSWORD in env, and NEXT_PUBLIC_DEMO_MODE=false.
 * Requires email confirmation disabled in Supabase for the test user.
 */
import { test, expect } from "@playwright/test";

const email = process.env.TEST_USER_EMAIL;
const password = process.env.TEST_PASSWORD;

test.describe("Buddy auth flow (Supabase)", () => {
  test.skip(!email || !password, "Set TEST_USER_EMAIL and TEST_PASSWORD to run auth E2E");

  test("login and reach dashboard", async ({ page }) => {
    await page.goto("/login");
    await page.getByLabel(/Email/i).fill(email!);
    await page.getByLabel(/Password/i).fill(password!);
    await page.getByRole("button", { name: /Sign in/i }).click();
    await expect(page).toHaveURL(/\/dashboard/, { timeout: 10000 });
  });

  test("after login: add reminder and open settings", async ({ page }) => {
    await page.goto("/login");
    await page.getByLabel(/Email/i).fill(email!);
    await page.getByLabel(/Password/i).fill(password!);
    await page.getByRole("button", { name: /Sign in/i }).click();
    await expect(page).toHaveURL(/\/dashboard/, { timeout: 10000 });
    await page.getByPlaceholder(/remind me/i).fill("remind me to test at 9pm");
    await page.getByRole("button", { name: /^Add$/i }).click();
    await expect(page.getByText(/test/i).first()).toBeVisible({ timeout: 5000 });
    await page.getByRole("link", { name: /Settings/i }).click();
    await expect(page).toHaveURL(/\/settings/);
  });
});
