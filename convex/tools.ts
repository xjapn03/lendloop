import { v } from "convex/values";
import type { Doc, Id } from "./_generated/dataModel";
import { mutation, query } from "./_generated/server";
import { audit } from "./lib/audit";
import { assertToolOwner, getOrCreateUser, requireUser } from "./lib/auth";
import { fail } from "./lib/errors";
import { overlaps, todayInAppZone } from "./lib/dates";
import { toolInputSchema, type ToolInput } from "./lib/validation";
import { toolCategoryValidator, toolConditionValidator } from "./lib/validators";
import { removeToolCascade } from "./lib/toolLifecycle";

function parseToolInput(input: ToolInput): ToolInput {
  const parsed = toolInputSchema.safeParse(input);
  if (!parsed.success) {
    fail("VALIDATION", parsed.error.issues[0]?.message ?? "Invalid tool details.");
  }
  return parsed.data;
}

async function approvedForTool(
  ctx: Parameters<typeof requireUser>[0],
  toolId: Id<"tools">,
): Promise<Doc<"loanRequests">[]> {
  return await ctx.db
    .query("loanRequests")
    .withIndex("by_tool_status", (q) => q.eq("toolId", toolId).eq("status", "approved"))
    .collect();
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

export const listPublic = query({
  args: {},
  handler: async (ctx) => {
    const today = todayInAppZone();
    const tools = await ctx.db
      .query("tools")
      .withIndex("by_deleted", (q) => q.eq("isDeleted", false))
      .take(200);

    const available: Array<{ _id: Id<"tools">; name: string; category: string }> = [];
    for (const tool of tools) {
      const approved = await approvedForTool(ctx, tool._id);
      const onLoan = approved.some(
        (request) => request.startDate <= today && request.endDate >= today,
      );
      if (!onLoan) {
        available.push({ _id: tool._id, name: tool.name, category: tool.category });
      }
    }

    return available.sort((left, right) => left.name.localeCompare(right.name));
  },
});

export const list = query({
  args: {},
  handler: async (ctx) => {
    const user = await requireUser(ctx);
    const today = todayInAppZone();
    const tools = await ctx.db
      .query("tools")
      .withIndex("by_deleted", (q) => q.eq("isDeleted", false))
      .take(200);

    return await Promise.all(
      tools.map(async (tool) => {
        const owner = await ctx.db.get(tool.ownerId);
        const approved = await approvedForTool(ctx, tool._id);
        const pending = await pendingForTool(ctx, tool._id);
        const onLoan = approved.some(
          (request) => request.startDate <= today && request.endDate >= today,
        );
        return {
          ...tool,
          ownerName: owner?.name ?? "Neighbor",
          ownerTrusted: owner?.trustedLender ?? false,
          availableNow: !onLoan,
          pendingCount: pending.length,
          isOwner: tool.ownerId === user._id,
        };
      }),
    );
  },
});

export const get = query({
  args: { toolId: v.id("tools") },
  handler: async (ctx, args) => {
    const user = await requireUser(ctx);
    const tool = await ctx.db.get(args.toolId);
    if (!tool || tool.isDeleted) fail("NOT_FOUND", "This tool no longer exists.");
    const owner = await ctx.db.get(tool.ownerId);
    const approved = await approvedForTool(ctx, tool._id);
    const today = todayInAppZone();
    return {
      ...tool,
      ownerName: owner?.name ?? "Neighbor",
      ownerTrusted: owner?.trustedLender ?? false,
      availableNow: !approved.some(
        (request) => request.startDate <= today && request.endDate >= today,
      ),
      isOwner: tool.ownerId === user._id,
    };
  },
});

export const create = mutation({
  args: {
    name: v.string(),
    category: toolCategoryValidator,
    condition: toolConditionValidator,
    description: v.string(),
  },
  handler: async (ctx, args) => {
    const user = await getOrCreateUser(ctx);
    const input = parseToolInput(args);
    const now = Date.now();
    const id = await ctx.db.insert("tools", {
      ownerId: user._id,
      ...input,
      isDeleted: false,
      createdAt: now,
      updatedAt: now,
    });
    await audit(ctx, {
      actorId: user._id,
      action: "tool.created",
      entityType: "tools",
      entityId: id,
    });
    return id;
  },
});

export const update = mutation({
  args: {
    toolId: v.id("tools"),
    name: v.string(),
    category: toolCategoryValidator,
    condition: toolConditionValidator,
    description: v.string(),
  },
  handler: async (ctx, args) => {
    const user = await requireUser(ctx);
    const tool = await ctx.db.get(args.toolId);
    if (!tool || tool.isDeleted) fail("NOT_FOUND", "This tool no longer exists.");
    assertToolOwner(user._id, tool.ownerId);
    const input = parseToolInput(args);
    await ctx.db.patch(tool._id, { ...input, updatedAt: Date.now() });
    await audit(ctx, {
      actorId: user._id,
      action: "tool.updated",
      entityType: "tools",
      entityId: tool._id,
    });
  },
});

export const remove = mutation({
  args: { toolId: v.id("tools") },
  handler: async (ctx, args) => {
    const user = await requireUser(ctx);
    const tool = await ctx.db.get(args.toolId);
    if (!tool || tool.isDeleted) fail("NOT_FOUND", "This tool no longer exists.");
    if (user.role !== "admin") assertToolOwner(user._id, tool.ownerId);

    await removeToolCascade(ctx, {
      actor: user,
      tool,
      force: user.role === "admin",
    });
  },
});

export const myListings = query({
  args: {},
  handler: async (ctx) => {
    const user = await requireUser(ctx);
    const tools = await ctx.db
      .query("tools")
      .withIndex("by_owner", (q) => q.eq("ownerId", user._id))
      .take(200);

    const today = todayInAppZone();
    return await Promise.all(
      tools
        .filter((tool) => !tool.isDeleted)
        .map(async (tool) => {
          const approved = await approvedForTool(ctx, tool._id);
          const pending = await pendingForTool(ctx, tool._id);
          return {
            ...tool,
            availableNow: !approved.some(
              (request) => request.startDate <= today && request.endDate >= today,
            ),
            pendingCount: pending.length,
          };
        }),
    );
  },
});

export const availability = query({
  args: { toolId: v.id("tools"), startDate: v.string(), endDate: v.string() },
  handler: async (ctx, args) => {
    await requireUser(ctx);
    const approved = await approvedForTool(ctx, args.toolId);
    return !approved.some((request) =>
      overlaps(args.startDate, args.endDate, request.startDate, request.endDate),
    );
  },
});
