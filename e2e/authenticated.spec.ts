import { clerk, clerkSetup } from "@clerk/testing/playwright";
import { expect, test } from "@playwright/test";

const configured = Boolean(
  process.env.E2E_CLERK_USER_EMAIL &&
  process.env.NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY &&
  process.env.CLERK_SECRET_KEY,
);

test.describe("authenticated dashboard", () => {
  test.skip(!configured, "Set E2E_CLERK_USER_EMAIL and Clerk keys to run this spec.");
  test.beforeAll(async () => {
    await clerkSetup();
  });

  test("signed-in user can reach the dashboard", async ({ page }) => {
    await page.goto("/");
    await clerk.signIn({
      page,
      emailAddress: process.env.E2E_CLERK_USER_EMAIL!,
    });
    await page.goto("/dashboard");
    await expect(page).toHaveURL(/\/dashboard/);
    await expect(page.getByRole("heading", { name: /Browse the neighborhood/i })).toBeVisible();
  });
});
