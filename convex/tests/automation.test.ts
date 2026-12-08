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

async function seedApprovedLoan(
  t: ReturnType<typeof convexTest>,
  options: { endDate: string; suffix: string },
) {
  const now = Date.now();
  const ownerId = await t.run((ctx) =>
    ctx.db.insert("users", {
      tokenIdentifier: `test|owner-${options.suffix}`,
      subject: `owner-${options.suffix}`,
      name: `Owner ${options.suffix}`,
      email: `owner-${options.suffix}@example.com`,
      role: "user",
      trustedLender: false,
      createdAt: now,
      updatedAt: now,
    }),
  );
  const borrowerId = await t.run((ctx) =>
    ctx.db.insert("users", {
      tokenIdentifier: `test|borrower-${options.suffix}`,
      subject: `borrower-${options.suffix}`,
      name: `Borrower ${options.suffix}`,
      email: `borrower-${options.suffix}@example.com`,
      role: "user",
      trustedLender: false,
      createdAt: now,
      updatedAt: now,
    }),
  );
  const toolId = await t.run((ctx) =>
    ctx.db.insert("tools", {
      ownerId,
      name: `Overdue saw ${options.suffix}`,
      category: "power-tools",
      condition: "good",
      description: "A circular saw used for the automation robustness test.",
      isDeleted: false,
      createdAt: now,
      updatedAt: now,
    }),
  );
  const loanId = await t.run((ctx) =>
    ctx.db.insert("loanRequests", {
      toolId,
      ownerId,
      borrowerId,
      startDate: dateOnly(-5),
      endDate: options.endDate,
      status: "approved",
      createdAt: now,
      updatedAt: now,
    }),
  );
  return { loanId, borrowerId, toolId };
}

describe("overdue reminder robustness", () => {
  it("keeps scanning past sent reminders instead of starving later loans", async () => {
    const t = convexTest(schema, modules);
    await seedApprovedLoan(t, { endDate: dateOnly(-2), suffix: "a" });
    await seedApprovedLoan(t, { endDate: dateOnly(-2), suffix: "b" });
    const today = dateOnly(0);

    const firstBatch = await t.mutation(internal.automation.prepareOverdue, {
      date: today,
      limit: 1,
    });
    expect(firstBatch).toHaveLength(1);
    await t.mutation(internal.automation.completeReminder, {
      reminderKey: firstBatch[0]!.reminderKey,
      status: "sent",
      providerMessageId: "test-message",
    });

    const secondBatch = await t.mutation(internal.automation.prepareOverdue, {
      date: today,
      limit: 1,
    });
    expect(secondBatch).toHaveLength(1);
    expect(secondBatch[0]!.reminderKey).not.toBe(firstBatch[0]!.reminderKey);
  });

  it("records failed reminders and automation events", async () => {
    const t = convexTest(schema, modules);
    const { loanId } = await seedApprovedLoan(t, { endDate: dateOnly(-2), suffix: "c" });
    const [prepared] = await t.mutation(internal.automation.prepareOverdue, {
      date: dateOnly(0),
      limit: 10,
    });

    await t.mutation(internal.automation.completeReminder, {
      reminderKey: prepared!.reminderKey,
      status: "failed",
      error: "smtp down",
    });

    const reminder = await t.run((ctx) =>
      ctx.db
        .query("reminders")
        .withIndex("by_key", (q) => q.eq("reminderKey", prepared!.reminderKey))
        .unique(),
    );
    expect(reminder?.status).toBe("failed");
    expect(reminder?.error).toContain("smtp down");

    const event = await t.run((ctx) =>
      ctx.db
        .query("automationEvents")
        .withIndex("by_key", (q) => q.eq("idempotencyKey", `reminder:${prepared!.reminderKey}`))
        .unique(),
    );
    expect(event?.status).toBe("failed");
    expect(event?.loanId).toBe(loanId);
  });
});
