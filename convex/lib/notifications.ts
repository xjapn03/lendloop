import { internal } from "../_generated/api";
import type { Id } from "../_generated/dataModel";
import type { MutationCtx } from "../_generated/server";

export type RequestEventType =
  | "request.created"
  | "request.approved"
  | "request.declined"
  | "request.cancelled"
  | "request.returned"
  | "request.tool_removed";

export async function scheduleRequestNotification(
  ctx: MutationCtx,
  requestId: Id<"loanRequests">,
  eventType: RequestEventType,
): Promise<void> {
  if (!process.env.N8N_WEBHOOK_URL) return;
  await ctx.scheduler.runAfter(0, internal.automation.notifyRequestEvent, {
    requestId,
    eventType,
    attempt: 1,
  });
}
