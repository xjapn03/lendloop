import type { Doc, Id } from "../_generated/dataModel";
import type { MutationCtx, QueryCtx } from "../_generated/server";
import { fail } from "./errors";

function normalizeEmail(email: string | undefined): string {
  return (email ?? "").trim().toLowerCase();
}

function adminEmails(): Set<string> {
  return new Set(
    (process.env.ADMIN_EMAILS ?? "")
      .split(",")
      .map((value) => normalizeEmail(value))
      .filter(Boolean),
  );
}

function displayName(identityName: string | undefined, email: string): string {
  const trimmed = (identityName ?? "").trim();
  if (trimmed) return trimmed.slice(0, 80);
  const localPart = email.split("@")[0] ?? "Neighbor";
  return localPart.slice(0, 80) || "Neighbor";
}

async function findUserByToken(
  ctx: QueryCtx | MutationCtx,
  tokenIdentifier: string,
): Promise<Doc<"users"> | null> {
  return await ctx.db
    .query("users")
    .withIndex("by_token", (q) => q.eq("tokenIdentifier", tokenIdentifier))
    .unique();
}

export async function getCurrentUser(ctx: QueryCtx | MutationCtx): Promise<Doc<"users"> | null> {
  const identity = await ctx.auth.getUserIdentity();
  if (!identity) return null;
  return await findUserByToken(ctx, identity.tokenIdentifier);
}

export async function requireUser(ctx: QueryCtx | MutationCtx): Promise<Doc<"users">> {
  const user = await getCurrentUser(ctx);
  if (!user) fail("UNAUTHENTICATED", "Sign in to continue.");
  return user;
}

export async function requireAdmin(ctx: QueryCtx | MutationCtx): Promise<Doc<"users">> {
  const user = await requireUser(ctx);
  if (user.role !== "admin") fail("FORBIDDEN", "Administrator access is required.");
  return user;
}

/**
 * Provision the local profile from the verified Clerk identity. The client never
 * supplies role, email, or trusted-lender state.
 */
export async function getOrCreateUser(ctx: MutationCtx): Promise<Doc<"users">> {
  const identity = await ctx.auth.getUserIdentity();
  if (!identity) fail("UNAUTHENTICATED", "Sign in to continue.");

  const email = normalizeEmail(identity.email);
  const name = displayName(identity.name, email);
  const isConfiguredAdmin = email.length > 0 && adminEmails().has(email);
  const existing = await findUserByToken(ctx, identity.tokenIdentifier);

  if (!existing) {
    const now = Date.now();
    const id = await ctx.db.insert("users", {
      tokenIdentifier: identity.tokenIdentifier,
      subject: identity.subject,
      name,
      email,
      role: isConfiguredAdmin ? "admin" : "user",
      trustedLender: false,
      createdAt: now,
      updatedAt: now,
    });
    const created = await ctx.db.get(id);
    if (!created) fail("INTERNAL", "Could not create the user profile.");
    return created;
  }

  const patch: Partial<Doc<"users">> = {};
  if (existing.name !== name) patch.name = name;
  if (existing.email !== email) patch.email = email;
  if (existing.role === "user" && isConfiguredAdmin) patch.role = "admin";
  if (Object.keys(patch).length > 0) {
    patch.updatedAt = Date.now();
    await ctx.db.patch(existing._id, patch);
  }

  return (await ctx.db.get(existing._id)) ?? existing;
}

export function assertToolOwner(userId: Id<"users">, ownerId: Id<"users">): void {
  if (userId !== ownerId) fail("FORBIDDEN", "You can only change your own listings.");
}

export function assertParticipant(
  userId: Id<"users">,
  ownerId: Id<"users">,
  borrowerId: Id<"users">,
): void {
  if (userId !== ownerId && userId !== borrowerId) {
    fail("FORBIDDEN", "You are not part of this request.");
  }
}
