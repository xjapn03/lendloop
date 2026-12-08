import type { Doc } from "../_generated/dataModel";
import type { MutationCtx } from "../_generated/server";
import { audit } from "./audit";
import { fail } from "./errors";
import { scheduleRequestNotification } from "./notifications";

export interface RemovalResult {
  cancelledPending: number;
  cancelledApproved: number;
}

/**
 * A single removal path for owner and admin deletions.
 *
 * Owners cannot delete a tool with approved loans; they must return or cancel
 * them first. Admins can force the removal, which cancels approved loans,
 * notifies their borrowers, and stops overdue reminders because the loans are
 * no longer `approved`.
 */
export async function removeToolCascade(
  ctx: MutationCtx,
  input: { actor: Doc<"users">; tool: Doc<"tools">; force: boolean },
): Promise<RemovalResult> {
  const { actor, tool, force } = input;

  const [approved, pending] = await Promise.all([
    ctx.db
      .query("loanRequests")
      .withIndex("by_tool_status", (q) => q.eq("toolId", tool._id).eq("status", "approved"))
      .collect(),
    ctx.db
      .query("loanRequests")
      .withIndex("by_tool_status", (q) => q.eq("toolId", tool._id).eq("status", "pending"))
      .collect(),
  ]);

  if (approved.length > 0 && !force) {
    fail(
      "CONFLICT",
      "This tool has approved loans. Return or cancel them before removing the listing.",
    );
  }

  const now = Date.now();
  await ctx.db.patch(tool._id, { isDeleted: true, deletedAt: now, updatedAt: now });

  for (const request of pending) {
    await ctx.db.patch(request._id, { status: "cancelled", updatedAt: now });
  }

  for (const request of approved) {
    await ctx.db.patch(request._id, { status: "cancelled", updatedAt: now });
    await scheduleRequestNotification(ctx, request._id, "request.tool_removed");
  }

  const action =
    approved.length > 0
      ? "admin.tool_removed_forced"
      : actor.role === "admin"
        ? "admin.tool_removed"
        : "tool.removed";

  await audit(ctx, {
    actorId: actor._id,
    action,
    entityType: "tools",
    entityId: tool._id,
    metadata: {
      cancelledPending: String(pending.length),
      cancelledApproved: String(approved.length),
      forced: String(force && approved.length > 0),
    },
  });

  return { cancelledPending: pending.length, cancelledApproved: approved.length };
}
