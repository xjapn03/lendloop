import type { Id } from "../_generated/dataModel";
import type { MutationCtx } from "../_generated/server";

export async function audit(
  ctx: MutationCtx,
  input: {
    actorId: Id<"users"> | null;
    action: string;
    entityType: string;
    entityId: string;
    metadata?: Record<string, string>;
  },
): Promise<void> {
  await ctx.db.insert("auditLogs", {
    actorId: input.actorId ?? undefined,
    action: input.action,
    entityType: input.entityType,
    entityId: input.entityId,
    metadata: input.metadata,
    createdAt: Date.now(),
  });
}
