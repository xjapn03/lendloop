import { convexTest } from "convex-test";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { api } from "../_generated/api";
import schema from "../schema";

const modules = import.meta.glob("../**/*.ts");

beforeEach(() => {
  process.env.ADMIN_EMAILS = "admin@example.com";
});

afterEach(() => {
  process.env.ADMIN_EMAILS = "";
  delete process.env.DISCORD_ALERT_WEBHOOK_URL;
});

async function seedAdmin(t: ReturnType<typeof convexTest>) {
  const admin = t.withIdentity({
    tokenIdentifier: "test|admin-health",
    subject: "admin-health",
    name: "Health Admin",
    email: "admin@example.com",
  });
  await admin.mutation(api.users.sync, {});
  return admin;
}

describe("automation health", () => {
  it("summarizes failed events, stale leases, and failed reminders", async () => {
    const t = convexTest(schema, modules);
    const admin = await seedAdmin(t);
    const now = Date.now();
    await t.run(async (ctx) => {
      const ownerId = await ctx.db.insert("users", {
        tokenIdentifier: "test|health-owner",
        subject: "health-owner",
        name: "Health Owner",
        email: "health-owner@example.com",
        role: "user",
        trustedLender: false,
        createdAt: now,
        updatedAt: now,
      });
      const borrowerId = await ctx.db.insert("users", {
        tokenIdentifier: "test|health-borrower",
        subject: "health-borrower",
        name: "Health Borrower",
        email: "health-borrower@example.com",
        role: "user",
        trustedLender: false,
        createdAt: now,
        updatedAt: now,
      });
      const toolId = await ctx.db.insert("tools", {
        ownerId,
        name: "Health saw",
        category: "power-tools",
        condition: "good",
        description: "A circular saw used for the automation health test.",
        isDeleted: false,
        createdAt: now,
        updatedAt: now,
      });
      const loanId = await ctx.db.insert("loanRequests", {
        toolId,
        ownerId,
        borrowerId,
        startDate: "2026-01-01",
        endDate: "2026-01-02",
        status: "approved",
        createdAt: now,
        updatedAt: now,
      });
      await ctx.db.insert("automationEvents", {
        idempotencyKey: "request.created:failed",
        kind: "request.created",
        status: "failed",
        attempts: 2,
        lastError: "n8n webhook returned HTTP 500.",
        createdAt: now,
        updatedAt: now,
      });
      await ctx.db.insert("automationEvents", {
        idempotencyKey: "request.approved:stale",
        kind: "request.approved",
        status: "processing",
        attempts: 1,
        leaseToken: "stale",
        leaseUntil: now - 1,
        createdAt: now,
        updatedAt: now,
      });
      await ctx.db.insert("reminders", {
        loanId,
        borrowerId,
        reminderKey: "reminder:failed",
        reminderDate: "2026-01-01",
        status: "failed",
        error: "smtp down",
        createdAt: now,
        updatedAt: now,
      });
    });

    process.env.DISCORD_ALERT_WEBHOOK_URL = "https://discord.example/webhook";
    const health = await admin.query(api.admin.automationHealth, {});
    expect(health.events.failed).toBe(1);
    expect(health.events.stale).toBe(1);
    expect(health.reminders.failed).toBe(1);
    expect(health.lastError).toContain("HTTP 500");
    expect(health.discordConfigured).toBe(true);
  });

  it("rejects non-admin callers", async () => {
    const t = convexTest(schema, modules);
    await seedAdmin(t);
    const neighbor = t.withIdentity({
      tokenIdentifier: "test|neighbor-health",
      subject: "neighbor-health",
      name: "Neighbor",
      email: "neighbor@example.com",
    });
    await neighbor.mutation(api.users.sync, {});

    await expect(neighbor.query(api.admin.automationHealth, {})).rejects.toThrow(/admin/i);
  });
});
