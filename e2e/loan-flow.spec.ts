import { clerk, clerkSetup } from "@clerk/testing/playwright";
import { expect, test } from "@playwright/test";

const configured = Boolean(
  process.env.E2E_CLERK_OWNER_EMAIL &&
  process.env.E2E_CLERK_BORROWER_EMAIL &&
  process.env.NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY &&
  process.env.CLERK_SECRET_KEY,
);

function dateOnly(offsetDays: number): string {
  return new Date(Date.now() + offsetDays * 86_400_000).toISOString().slice(0, 10);
}

test.describe("two-user loan flow", () => {
  test.skip(!configured, "Set both Clerk test-user emails and Clerk keys to run this spec.");
  test.beforeAll(async () => {
    await clerkSetup();
  });

  test("owner lists, borrower requests, owner approves and returns", async ({ browser }) => {
    const toolName = `E2E drill ${Date.now()}`;
    const startDate = dateOnly(7);
    const endDate = dateOnly(9);

    const ownerContext = await browser.newContext();
    const borrowerContext = await browser.newContext();
    const owner = await ownerContext.newPage();
    const borrower = await borrowerContext.newPage();

    try {
      await owner.goto("/");
      await clerk.signIn({ page: owner, emailAddress: process.env.E2E_CLERK_OWNER_EMAIL! });
      await borrower.goto("/");
      await clerk.signIn({
        page: borrower,
        emailAddress: process.env.E2E_CLERK_BORROWER_EMAIL!,
      });

      // Owner creates a listing.
      await owner.goto("/dashboard/listings");
      await owner.getByRole("button", { name: "List a tool" }).first().click();
      await owner.locator("#tool-name").fill(toolName);
      await owner.locator("#tool-category").selectOption("power-tools");
      await owner.locator("#tool-condition").selectOption("good");
      await owner
        .locator("#tool-description")
        .fill("An end-to-end test drill with a charger and two batteries.");
      await owner.getByRole("button", { name: "Publish listing" }).click();
      await expect(owner.getByRole("heading", { name: toolName })).toBeVisible();

      // Borrower requests it from the dashboard.
      await borrower.goto("/dashboard");
      const browseCard = borrower
        .getByRole("heading", { name: toolName })
        .locator("xpath=ancestor::div[contains(@class,'rounded-2xl')][1]");
      await browseCard.getByRole("button", { name: "Request" }).click();
      await borrower.locator("#request-start").fill(startDate);
      await borrower.locator("#request-end").fill(endDate);
      await borrower.getByRole("button", { name: "Send request" }).click();
      await expect(borrower.getByText("Request sent")).toBeVisible();

      // Owner approves it.
      await owner.goto("/dashboard/incoming");
      const incomingCard = owner.locator("div.rounded-2xl").filter({ hasText: toolName }).first();
      await incomingCard.getByRole("button", { name: "Approve" }).click();
      await expect(owner.getByText("Request approved")).toBeVisible();

      // The borrower cannot close the loan; only the owner can.
      await borrower.goto("/dashboard/requests");
      const borrowerLoan = borrower
        .locator("div.rounded-2xl")
        .filter({ hasText: toolName })
        .first();
      await expect(borrowerLoan.getByText("The owner confirms the return.")).toBeVisible();
      await expect(borrower.getByRole("button", { name: "Mark returned" })).toHaveCount(0);

      // Owner confirms the return.
      await owner.goto("/dashboard/incoming");
      await owner
        .locator("div.rounded-2xl")
        .filter({ hasText: toolName })
        .first()
        .getByRole("button", { name: "Mark returned" })
        .click();
      await expect(owner.getByText("Loan marked as returned")).toBeVisible();

      // Borrower sees the returned state.
      await borrower.reload();
      await expect(
        borrower
          .locator("div.rounded-2xl")
          .filter({ hasText: toolName })
          .first()
          .getByText("Returned", { exact: true }),
      ).toBeVisible();
    } finally {
      await ownerContext.close();
      await borrowerContext.close();
    }
  });
});
