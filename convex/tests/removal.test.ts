import { convexTest } from "convex-test";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { api, internal } from "../_generated/api";
import schema from "../schema";

const modules = import.meta.glob("../**/*.ts");

function dateOnly(offsetDays: number): string {
  return new Date(Date.now() + offsetDays * 86_400_000).toISOString().slice(0, 10);
}

function identities(t: ReturnType<typeof convexTest>) {
  return {
    owner: t.withIdentity({
      tokenIdentifier: "test|owner",
      subject: "owner",
      name: "Owner",
      email: "owner@example.com",
    }),
    borrower: t.withIdentity({
      tokenIdentifier: "test|borrower",
      subject: "borrower",
      name: "Borrower",
      email: "borrower@example.com",
    }),
    admin: t.withIdentity({
      tokenIdentifier: "test|admin",
      subject: "admin",
      name: "Admin",
      email: "admin@example.com",
    }),
  };
}

beforeEach(() => {
  delete process.env.N8N_WEBHOOK_URL;
});

afterEach(() => {
  process.env.ADMIN_EMAILS = "";
  delete process.env.N8N_WEBHOOK_URL;
});

describe("tool removal", () => {
  it("blocks owners with approved loans and lets an admin force-cancel", async () => {
    process.env.ADMIN_EMAILS = "admin@example.com";
    const t = convexTest(schema, modules);
    const { owner, borrower, admin } = identities(t);

    await owner.mutation(api.users.sync, {});
    await borrower.mutation(api.users.sync, {});
    await admin.mutation(api.users.sync, {});

    const toolId = await owner.mutation(api.tools.create, {
      name: "Owner ladder",
      category: "garden",
      condition: "fair",
      description: "A six-foot aluminum ladder for the removal test.",
    });
    const requestId = await borrower.mutation(api.requests.create, {
      toolId,
      startDate: dateOnly(2),
      endDate: dateOnly(4),
    });
    await owner.mutation(api.requests.approve, { requestId });

    await expect(owner.mutation(api.tools.remove, { toolId })).rejects.toThrow(/approved loans/);

    await admin.mutation(api.admin.removeTool, { toolId });

    const [tool, request, audits] = await t.run(async (ctx) =>
      Promise.all([
        ctx.db.get(toolId),
        ctx.db.get(requestId),
        ctx.db
          .query("auditLogs")
          .withIndex("by_entity", (q) => q.eq("entityType", "tools").eq("entityId", toolId))
          .collect(),
      ]),
    );

    expect(tool?.isDeleted).toBe(true);
    expect(request?.status).toBe("cancelled");
    const forced = audits.find((entry) => entry.action === "admin.tool_removed_forced");
    expect(forced?.metadata?.cancelledApproved).toBe("1");

    const reminders = await t.mutation(internal.automation.prepareOverdue, {
      date: dateOnly(10),
      limit: 10,
    });
    expect(reminders).toHaveLength(0);
  });

  it("cancels pending requests when an owner removes a tool", async () => {
    const t = convexTest(schema, modules);
    const { owner, borrower } = identities(t);
    await owner.mutation(api.users.sync, {});
    await borrower.mutation(api.users.sync, {});

    const toolId = await owner.mutation(api.tools.create, {
      name: "Owner saw",
      category: "power-tools",
      condition: "good",
      description: "A circular saw for the pending removal test.",
    });
    const pendingId = await borrower.mutation(api.requests.create, {
      toolId,
      startDate: dateOnly(2),
      endDate: dateOnly(4),
    });

    await owner.mutation(api.tools.remove, { toolId });

    const pending = await t.run((ctx) => ctx.db.get(pendingId));
    expect(pending?.status).toBe("cancelled");
  });

  it("skips approved loans whose tool was soft-deleted", async () => {
    const t = convexTest(schema, modules);
    const { owner, borrower } = identities(t);
    await owner.mutation(api.users.sync, {});
    await borrower.mutation(api.users.sync, {});

    const toolId = await owner.mutation(api.tools.create, {
      name: "Owner drill",
      category: "power-tools",
      condition: "good",
      description: "A cordless drill for the deleted-tool reminder test.",
    });

    const [ownerDoc, borrowerDoc] = await t.run(async (ctx) =>
      Promise.all([
        ctx.db
          .query("users")
          .withIndex("by_token", (q) => q.eq("tokenIdentifier", "test|owner"))
          .unique(),
        ctx.db
          .query("users")
          .withIndex("by_token", (q) => q.eq("tokenIdentifier", "test|borrower"))
          .unique(),
      ]),
    );

    await t.run(async (ctx) => {
      const now = Date.now();
      await ctx.db.patch(toolId, { isDeleted: true, deletedAt: now, updatedAt: now });
      await ctx.db.insert("loanRequests", {
        toolId,
        ownerId: ownerDoc!._id,
        borrowerId: borrowerDoc!._id,
        startDate: dateOnly(-5),
        endDate: dateOnly(-2),
        status: "approved",
        createdAt: now,
        updatedAt: now,
      });
    });

    const reminders = await t.mutation(internal.automation.prepareOverdue, {
      date: dateOnly(0),
      limit: 10,
    });
    expect(reminders).toHaveLength(0);
  });
});
