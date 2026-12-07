import { convexTest } from "convex-test";
import { describe, expect, it } from "vitest";
import { internal } from "../_generated/api";
import schema from "../schema";

const modules = import.meta.glob("../**/*.ts");

function dateOnly(offsetDays: number): string {
  return new Date(Date.now() + offsetDays * 86_400_000).toISOString().slice(0, 10);
}

describe("overdue reminder idempotency", () => {
  it("creates one reminder per loan and date, then stops after it is sent", async () => {
    const t = convexTest(schema, modules);
    const ownerId = await t.run(async (ctx) =>
      ctx.db.insert("users", {
        tokenIdentifier: "test|owner",
        subject: "owner",
        name: "Owner",
        email: "owner@example.com",
        role: "user",
        trustedLender: false,
        createdAt: Date.now(),
        updatedAt: Date.now(),
      }),
    );
    const borrowerId = await t.run(async (ctx) =>
      ctx.db.insert("users", {
        tokenIdentifier: "test|borrower",
        subject: "borrower",
        name: "Borrower",
        email: "borrower@example.com",
        role: "user",
        trustedLender: false,
        createdAt: Date.now(),
        updatedAt: Date.now(),
      }),
    );
    const toolId = await t.run(async (ctx) =>
      ctx.db.insert("tools", {
        ownerId,
        name: "Overdue saw",
        category: "power-tools",
        condition: "good",
        description: "A circular saw used for the overdue test.",
        isDeleted: false,
        createdAt: Date.now(),
        updatedAt: Date.now(),
      }),
    );
    const loanId = await t.run(async (ctx) =>
      ctx.db.insert("loanRequests", {
        toolId,
        ownerId,
        borrowerId,
        startDate: dateOnly(-5),
        endDate: dateOnly(-2),
        status: "approved",
        createdAt: Date.now(),
        updatedAt: Date.now(),
      }),
    );

    const today = dateOnly(0);
    const first = await t.mutation(internal.automation.prepareOverdue, {
      date: today,
      limit: 10,
    });
    expect(first).toHaveLength(1);
    expect(first[0]?.reminderKey).toBe(`${loanId}:${today}`);

    const second = await t.mutation(internal.automation.prepareOverdue, {
      date: today,
      limit: 10,
    });
    expect(second).toHaveLength(1);
    const reminderRows = await t.run(async (ctx) => ctx.db.query("reminders").collect());
    expect(reminderRows).toHaveLength(1);

    await t.mutation(internal.automation.completeReminder, {
      reminderKey: first[0]!.reminderKey,
      status: "sent",
      providerMessageId: "test-message",
    });
    const third = await t.mutation(internal.automation.prepareOverdue, {
      date: today,
      limit: 10,
    });
    expect(third).toHaveLength(0);

    await t.mutation(internal.automation.completeReminder, {
      reminderKey: first[0]!.reminderKey,
      status: "sent",
      providerMessageId: "duplicate",
    });
    const events = await t.run(async (ctx) => ctx.db.query("automationEvents").collect());
    expect(events.filter((event) => event.idempotencyKey.startsWith("reminder:"))).toHaveLength(1);
  });
});
