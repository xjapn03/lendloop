import { convexTest } from "convex-test";
import { describe, expect, it } from "vitest";
import { internal } from "../_generated/api";
import schema from "../schema";

const modules = import.meta.glob("../**/*.ts");

function dateOnly(offsetDays: number): string {
  return new Date(Date.now() + offsetDays * 86_400_000).toISOString().slice(0, 10);
}

async function seedLoan(t: ReturnType<typeof convexTest>) {
  const now = Date.now();
  const ownerId = await t.run((ctx) =>
    ctx.db.insert("users", {
      tokenIdentifier: "test|lease-owner",
      subject: "lease-owner",
      name: "Lease Owner",
      email: "lease-owner@example.com",
      role: "user",
      trustedLender: false,
      createdAt: now,
      updatedAt: now,
    }),
  );
  const borrowerId = await t.run((ctx) =>
    ctx.db.insert("users", {
      tokenIdentifier: "test|lease-borrower",
      subject: "lease-borrower",
      name: "Lease Borrower",
      email: "lease-borrower@example.com",
      role: "user",
      trustedLender: false,
      createdAt: now,
      updatedAt: now,
    }),
  );
  const toolId = await t.run((ctx) =>
    ctx.db.insert("tools", {
      ownerId,
      name: "Lease saw",
      category: "power-tools",
      condition: "good",
      description: "A circular saw used for the lease recovery test.",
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
      endDate: dateOnly(-2),
      status: "approved",
      createdAt: now,
      updatedAt: now,
    }),
  );
  return { loanId };
}

describe("notification lease recovery", () => {
  it("reaps an expired processing lease and marks it failed", async () => {
    const t = convexTest(schema, modules);
    const { loanId } = await seedLoan(t);
    const eventKey = `request.created:${loanId}`;
    await t.mutation(internal.automation.beginNotification, {
      idempotencyKey: eventKey,
      kind: "request.created",
      requestId: loanId,
      attempt: 1,
    });
    await t.mutation(internal.automation.claimNotification, {
      eventKey,
      deliveryId: "delivery-a",
    });
    await t.run(async (ctx) => {
      const event = await ctx.db
        .query("automationEvents")
        .withIndex("by_key", (q) => q.eq("idempotencyKey", eventKey))
        .unique();
      await ctx.db.patch(event!._id, { leaseUntil: Date.now() - 1 });
    });

    await expect(t.mutation(internal.automation.reapStaleNotifications, {})).resolves.toEqual({
      reaped: 1,
    });

    const event = await t.run((ctx) =>
      ctx.db
        .query("automationEvents")
        .withIndex("by_key", (q) => q.eq("idempotencyKey", eventKey))
        .unique(),
    );
    expect(event?.status).toBe("failed");
    expect(event?.lastError).toBe("lease_expired");
  });

  it("leaves a live lease alone", async () => {
    const t = convexTest(schema, modules);
    const { loanId } = await seedLoan(t);
    const eventKey = `request.created:${loanId}`;
    await t.mutation(internal.automation.beginNotification, {
      idempotencyKey: eventKey,
      kind: "request.created",
      requestId: loanId,
      attempt: 1,
    });
    await t.mutation(internal.automation.claimNotification, {
      eventKey,
      deliveryId: "delivery-a",
    });

    await expect(t.mutation(internal.automation.reapStaleNotifications, {})).resolves.toEqual({
      reaped: 0,
    });

    const event = await t.run((ctx) =>
      ctx.db
        .query("automationEvents")
        .withIndex("by_key", (q) => q.eq("idempotencyKey", eventKey))
        .unique(),
    );
    expect(event?.status).toBe("processing");
  });
});
