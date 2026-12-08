import { expect, test } from "@playwright/test";

test("public board renders without authentication", async ({ page }) => {
  await page.goto("/");
  await expect(page.getByRole("heading", { level: 1 })).toContainText("Borrow what you need");
  await expect(page.getByText("Lend what you don’t.")).toBeVisible();
  const signIn = page
    .getByRole("banner")
    .getByRole("link", { name: /Sign in to lend or borrow/i })
    .or(
      page
        .getByRole("banner")
        .getByRole("button", { name: /Sign in to lend or borrow/i }),
    );
  await expect(signIn).toBeVisible();
  await expect(page.getByRole("heading", { name: /Tools your neighbors/i })).toBeVisible();
});

test("health endpoint responds", async ({ request }) => {
  const response = await request.get("/api/health");
  expect(response.ok()).toBeTruthy();
  const body = await response.json();
  expect(body).toMatchObject({ status: "ok", service: "lendloop" });
});
