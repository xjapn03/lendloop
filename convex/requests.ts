import { v } from "convex/values";
import type { Doc, Id } from "./_generated/dataModel";
import { mutation, query } from "./_generated/server";
import { audit } from "./lib/audit";
import { getOrCreateUser, requireAdmin, requireUser } from "./lib/auth";
import { fail } from "./lib/errors";
import { overlaps } from "./lib/dates";
import { scheduleRequestNotification } from "./lib/notifications";
import { requestInputSchema } from "./lib/validation";

function parseRequestInput(input: {
  toolId: string;
  startDate: string;
  endDate: string;
  message?: string;
}) {
  const parsed = requestInputSchema.safeParse(input);
  if (!parsed.success) {
    fail("VALIDATION", parsed.error.issues[0]?.message ?? "Invalid request.");
  }
  return parsed.data;
}

async function approvedForTool(
  ctx: Parameters<typeof requireUser>[0],
  toolId: Id<"tools">,
  excludeId?: Id<"loanRequests">,
): Promise<Doc<"loanRequests">[]> {
  const rows = await ctx.db
    .query("loanRequests")
    .withIndex("by_tool_status", (q) => q.eq("toolId", toolId).eq("status", "approved"))
    .collect();
  return rows.filter((row) => row._id !== excludeId);
}

async function pendingForTool(
  ctx: Parameters<typeof requireUser>[0],
  toolId: Id<"tools">,
): Promise<Doc<"loanRequests">[]> {
  return await ctx.db
    .query("loanRequests")
    .withIndex("by_tool_status", (q) => q.eq("toolId", toolId).eq("status", "pending"))
    .collect();
}

export const create = mutation({
  args: {
    toolId: v.id("tools"),
    startDate: v.string(),
    endDate: v.string(),
    message: v.optional(v.string()),
  },
  handler: async (ctx, args) => {
    const user = await getOrCreateUser(ctx);
    const input = parseRequestInput({ ...args, toolId: args.toolId });
    const tool = await ctx.db.get(args.toolId);
    if (!tool || tool.isDeleted) fail("NOT_FOUND", "This tool is no longer available.");
    if (tool.ownerId === user._id) fail("VALIDATION", "You cannot request your own tool.");

    const approved = await approvedForTool(ctx, tool._id);
    if (
      approved.some((request) =>
        overlaps(input.startDate, input.endDate, request.startDate, request.endDate),
      )
    ) {
      fail("CONFLICT", "Those dates are already booked for this tool.");
    }

    const pending = await pendingForTool(ctx, tool._id);
    if (
      pending.some(
        (request) =>
          request.borrowerId === user._id &&
          overlaps(input.startDate, input.endDate, request.startDate, request.endDate),
      )
    ) {
      fail("CONFLICT", "You already have a pending request for those dates.");
    }

    const now = Date.now();
    const id = await ctx.db.insert("loanRequests", {
      toolId: tool._id,
      ownerId: tool.ownerId,
      borrowerId: user._id,
      startDate: input.startDate,
      endDate: input.endDate,
      status: "pending",
      message: input.message?.trim() || undefined,
      createdAt: now,
      updatedAt: now,
    });

    await audit(ctx, {
      actorId: user._id,
      action: "request.created",
      entityType: "loanRequests",
      entityId: id,
    });
    await scheduleRequestNotification(ctx, id, "request.created");
    return id;
  },
});

export const approve = mutation({
  args: { requestId: v.id("loanRequests") },
  handler: async (ctx, args) => {
    const user = await requireUser(ctx);
    const request = await ctx.db.get(args.requestId);
    if (!request) fail("NOT_FOUND", "This request no longer exists.");
    if (request.ownerId !== user._id) {
      fail("FORBIDDEN", "Only the tool owner can approve this request.");
    }
    if (request.status !== "pending") fail("CONFLICT", "This request is no longer pending.");

    const tool = await ctx.db.get(request.toolId);
    if (!tool || tool.isDeleted) fail("CONFLICT", "This tool is no longer listed.");

    const approved = await approvedForTool(ctx, request.toolId, request._id);
    if (
      approved.some((other) =>
        overlaps(request.startDate, request.endDate, other.startDate, other.endDate),
      )
    ) {
      fail("CONFLICT", "Those dates overlap another approved loan.");
    }

    const now = Date.now();
    await ctx.db.patch(request._id, {
      status: "approved",
      decidedAt: now,
      updatedAt: now,
    });
    await audit(ctx, {
      actorId: user._id,
      action: "request.approved",
      entityType: "loanRequests",
      entityId: request._id,
    });
    await scheduleRequestNotification(ctx, request._id, "request.approved");
  },
});

export const decline = mutation({
  args: { requestId: v.id("loanRequests") },
  handler: async (ctx, args) => {
    const user = await requireUser(ctx);
    const request = await ctx.db.get(args.requestId);
    if (!request) fail("NOT_FOUND", "This request no longer exists.");
    if (request.ownerId !== user._id) {
      fail("FORBIDDEN", "Only the tool owner can decline this request.");
    }
    if (request.status !== "pending") fail("CONFLICT", "This request is no longer pending.");

    await ctx.db.patch(request._id, {
      status: "declined",
      decidedAt: Date.now(),
      updatedAt: Date.now(),
    });
    await audit(ctx, {
      actorId: user._id,
      action: "request.declined",
      entityType: "loanRequests",
      entityId: request._id,
    });
    await scheduleRequestNotification(ctx, request._id, "request.declined");
  },
});

export const cancel = mutation({
  args: { requestId: v.id("loanRequests") },
  handler: async (ctx, args) => {
    const user = await requireUser(ctx);
    const request = await ctx.db.get(args.requestId);
    if (!request) fail("NOT_FOUND", "This request no longer exists.");
    if (request.borrowerId !== user._id) {
      fail("FORBIDDEN", "Only the borrower can cancel this request.");
    }
    if (request.status !== "pending") fail("CONFLICT", "Only pending requests can be cancelled.");

    await ctx.db.patch(request._id, {
      status: "cancelled",
      updatedAt: Date.now(),
    });
    await audit(ctx, {
      actorId: user._id,
      action: "request.cancelled",
      entityType: "loanRequests",
      entityId: request._id,
    });
    await scheduleRequestNotification(ctx, request._id, "request.cancelled");
  },
});

export const markReturned = mutation({
  args: { requestId: v.id("loanRequests") },
  handler: async (ctx, args) => {
    const user = await requireUser(ctx);
    const request = await ctx.db.get(args.requestId);
    if (!request) fail("NOT_FOUND", "This request no longer exists.");
    if (user.role !== "admin" && request.ownerId !== user._id) {
      fail("FORBIDDEN", "Only the tool owner or an admin can mark this loan as returned.");
    }
    if (request.status === "returned") return;
    if (request.status !== "approved") {
      fail("CONFLICT", "Only approved loans can be marked as returned.");
    }

    const now = Date.now();
    await ctx.db.patch(request._id, {
      status: "returned",
      returnedAt: now,
      returnedBy: user._id,
      updatedAt: now,
    });
    await audit(ctx, {
      actorId: user._id,
      action: "request.returned",
      entityType: "loanRequests",
      entityId: request._id,
    });
    await scheduleRequestNotification(ctx, request._id, "request.returned");
  },
});

export const listMine = query({
  args: {},
  handler: async (ctx) => {
    const user = await requireUser(ctx);
    const rows = await ctx.db
      .query("loanRequests")
      .withIndex("by_borrower", (q) => q.eq("borrowerId", user._id))
      .take(200);

    return await Promise.all(
      rows.map(async (request) => {
        const tool = await ctx.db.get(request.toolId);
        const owner = await ctx.db.get(request.ownerId);
        return {
          ...request,
          toolName: tool?.name ?? "Removed tool",
          category: tool?.category ?? "other",
          ownerName: owner?.name ?? "Neighbor",
        };
      }),
    );
  },
});

export const listIncoming = query({
  args: {},
  handler: async (ctx) => {
    const user = await requireUser(ctx);
    const rows = await ctx.db
      .query("loanRequests")
      .withIndex("by_owner", (q) => q.eq("ownerId", user._id))
      .take(200);

    return await Promise.all(
      rows.map(async (request) => {
        const tool = await ctx.db.get(request.toolId);
        const borrower = await ctx.db.get(request.borrowerId);
        return {
          ...request,
          toolName: tool?.name ?? "Removed tool",
          category: tool?.category ?? "other",
          borrowerName: borrower?.name ?? "Neighbor",
        };
      }),
    );
  },
});

export const listAllAdmin = query({
  args: {},
  handler: async (ctx) => {
    await requireAdmin(ctx);
    const rows = await ctx.db.query("loanRequests").take(500);
    return await Promise.all(
      rows.map(async (request) => {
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
  },
});

export const activity = query({
  args: { requestId: v.id("loanRequests") },
  handler: async (ctx, args) => {
    const user = await requireUser(ctx);
    const request = await ctx.db.get(args.requestId);
    if (!request) fail("NOT_FOUND", "This request no longer exists.");
    if (user.role !== "admin" && request.ownerId !== user._id && request.borrowerId !== user._id) {
      fail("FORBIDDEN", "You are not part of this request.");
    }

    const [automation, audits] = await Promise.all([
      ctx.db
        .query("automationEvents")
        .withIndex("by_request", (q) => q.eq("requestId", request._id))
        .take(50),
      ctx.db
        .query("auditLogs")
        .withIndex("by_entity", (q) =>
          q.eq("entityType", "loanRequests").eq("entityId", request._id),
        )
        .take(50),
    ]);

    const events = [
      ...automation.map((event) => ({
        id: `automation:${event._id}`,
        kind: event.kind,
        status: event.status,
        message: event.lastError ?? null,
        createdAt: event.updatedAt,
      })),
      ...audits.map((entry) => ({
        id: `audit:${entry._id}`,
        kind: entry.action,
        status: "recorded",
        message: null,
        createdAt: entry.createdAt,
      })),
    ];

    return events.sort((left, right) => right.createdAt - left.createdAt);
  },
});
