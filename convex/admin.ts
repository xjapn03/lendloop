import { v } from "convex/values";
import { mutation, query } from "./_generated/server";
import { audit } from "./lib/audit";
import { requireAdmin } from "./lib/auth";
import { NOTIFICATION_LEASE_MS } from "./lib/constants";
import { fail } from "./lib/errors";
import { removeToolCascade } from "./lib/toolLifecycle";

export const overview = query({
  args: {},
  handler: async (ctx) => {
    await requireAdmin(ctx);

    const [users, tools, requests] = await Promise.all([
      ctx.db.query("users").take(500),
      ctx.db.query("tools").take(500),
      ctx.db.query("loanRequests").take(500),
    ]);

    const toolRows = await Promise.all(
      tools.map(async (tool) => {
        const owner = await ctx.db.get(tool.ownerId);
        return { ...tool, ownerName: owner?.name ?? "Neighbor" };
      }),
    );

    const requestRows = await Promise.all(
      requests.map(async (request) => {
        const tool = await ctx.db.get(request.toolId);
        const owner = await ctx.db.get(request.ownerId);
        const borrower = await ctx.db.get(request.borrowerId);
        return {
          ...request,
          toolName: tool?.name ?? "Removed tool",
          ownerName: owner?.name ?? "Neighbor",
          borrowerName: borrower?.name ?? "Neighbor",
        };
      }),
    );

    return {
      users: users.map((user) => ({
        _id: user._id,
        name: user.name,
        email: user.email,
        role: user.role,
        trustedLender: user.trustedLender,
        createdAt: user.createdAt,
      })),
      tools: toolRows,
      requests: requestRows,
      counts: {
        users: users.length,
        tools: tools.filter((tool) => !tool.isDeleted).length,
        pendingRequests: requests.filter((request) => request.status === "pending").length,
        approvedLoans: requests.filter((request) => request.status === "approved").length,
      },
    };
  },
});

export const setTrustedLender = mutation({
  args: { userId: v.id("users"), trusted: v.boolean() },
  handler: async (ctx, args) => {
    const admin = await requireAdmin(ctx);
    const target = await ctx.db.get(args.userId);
    if (!target) fail("NOT_FOUND", "User not found.");

    await ctx.db.patch(target._id, {
      trustedLender: args.trusted,
      updatedAt: Date.now(),
    });
    await audit(ctx, {
      actorId: admin._id,
      action: args.trusted ? "admin.trusted_lender_granted" : "admin.trusted_lender_revoked",
      entityType: "users",
      entityId: target._id,
    });
  },
});

export const removeTool = mutation({
  args: { toolId: v.id("tools") },
  handler: async (ctx, args) => {
    const admin = await requireAdmin(ctx);
    const tool = await ctx.db.get(args.toolId);
    if (!tool || tool.isDeleted) fail("NOT_FOUND", "This tool no longer exists.");

    await removeToolCascade(ctx, { actor: admin, tool, force: true });
  },
});

export const automationActivity = query({
  args: { limit: v.optional(v.number()) },
  handler: async (ctx, args) => {
    await requireAdmin(ctx);
    const limit = Math.min(Math.max(args.limit ?? 20, 1), 50);
    const [events, reminders] = await Promise.all([
      ctx.db.query("automationEvents").order("desc").take(limit),
      ctx.db.query("reminders").order("desc").take(limit),
    ]);
    return { events, reminders };
  },
});

export const automationHealth = query({
  args: {},
  handler: async (ctx) => {
    await requireAdmin(ctx);
    const now = Date.now();
    const [events, reminders] = await Promise.all([
      ctx.db.query("automationEvents").order("desc").take(200),
      ctx.db.query("reminders").order("desc").take(200),
    ]);

    const failedEvents = events.filter((event) => event.status === "failed");
    const staleEvents = events.filter(
      (event) =>
        event.status === "processing" &&
        (event.leaseUntil ?? event.updatedAt + NOTIFICATION_LEASE_MS) <= now,
    );
    const failedReminders = reminders.filter((reminder) => reminder.status === "failed");

    return {
      generatedAt: now,
      events: {
        total: events.length,
        failed: failedEvents.length,
        stale: staleEvents.length,
        processing: events.filter((event) => event.status === "processing").length,
        skipped: events.filter((event) => event.status === "skipped").length,
      },
      reminders: {
        total: reminders.length,
        failed: failedReminders.length,
        pending: reminders.filter((reminder) => reminder.status === "pending").length,
      },
      lastError:
        failedEvents.find((event) => event.lastError)?.lastError ??
        failedReminders.find((reminder) => reminder.error)?.error ??
        null,
      discordConfigured: Boolean(process.env.DISCORD_ALERT_WEBHOOK_URL),
    };
  },
});
