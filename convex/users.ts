import { query, mutation } from "./_generated/server";
import { getCurrentUser, getOrCreateUser } from "./lib/auth";

export const current = query({
  args: {},
  handler: async (ctx) => {
    return await getCurrentUser(ctx);
  },
});

/**
 * Called by the dashboard shell after Clerk finishes loading. Provisioning is
 * idempotent; the client cannot set its own role or trusted-lender flag.
 */
export const sync = mutation({
  args: {},
  handler: async (ctx) => {
    return await getOrCreateUser(ctx);
  },
});
