import { v } from "convex/values";
import { mutation, query } from "./_generated/server";
import { audit } from "./lib/audit";
import { requireAdmin } from "./lib/auth";
import { fail } from "./lib/errors";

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

    const now = Date.now();
    await ctx.db.patch(tool._id, { isDeleted: true, deletedAt: now, updatedAt: now });

    const pending = await ctx.db
      .query("loanRequests")
      .withIndex("by_tool_status", (q) => q.eq("toolId", tool._id).eq("status", "pending"))
      .collect();
    for (const request of pending) {
      await ctx.db.patch(request._id, { status: "cancelled", updatedAt: now });
    }

    await audit(ctx, {
      actorId: admin._id,
      action: "admin.tool_removed",
      entityType: "tools",
      entityId: tool._id,
      metadata: { cancelledRequests: String(pending.length) },
    });
  },
});
