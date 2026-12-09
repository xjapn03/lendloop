import { v } from "convex/values";
import { internalMutation } from "./_generated/server";
import { appTimeZone, todayInAppZone } from "./lib/dates";

/** Shift a YYYY-MM-DD date-only string by a number of days (UTC-safe). */
function shiftDate(dateOnly: string, days: number): string {
  const [year, month, day] = dateOnly.split("-").map(Number);
  const date = new Date(Date.UTC(year, month - 1, day));
  date.setUTCDate(date.getUTCDate() + days);
  return date.toISOString().slice(0, 10);
}

const DEMO_TOOLS = [
  {
    name: "DeWalt 20V drill",
    category: "power-tools" as const,
    condition: "good" as const,
    description: "Cordless drill with two batteries, charger, and a small bit set.",
  },
  {
    name: "Greenworks lawn mower",
    category: "garden" as const,
    condition: "fair" as const,
    description: "Electric push mower. Works well on small yards; bag included.",
  },
  {
    name: "Stand mixer",
    category: "kitchen" as const,
    condition: "good" as const,
    description: "Five-quart stand mixer with whisk, paddle, and dough hook.",
  },
  {
    name: "Two-person tent",
    category: "camping" as const,
    condition: "good" as const,
    description: "Three-season tent, footprint and stakes included. Sleeps two.",
  },
  {
    name: "Tire inflator",
    category: "automotive" as const,
    condition: "new" as const,
    description: "Portable 12V inflator with digital gauge and auto shutoff.",
  },
  {
    name: "Projector",
    category: "electronics" as const,
    condition: "fair" as const,
    description: "1080p projector with HDMI cable. Good for backyard movie nights.",
  },
];

/**
 * Local/demo seed. Run with:
 *   npx convex run seed:seed
 * Never run this against a production deployment.
 */
export const seed = internalMutation({
  args: {},
  handler: async (ctx) => {
    const existingTool = await ctx.db
      .query("tools")
      .withIndex("by_deleted", (q) => q.eq("isDeleted", false))
      .first();
    if (existingTool) {
      return { seeded: false, reason: "tools already exist" };
    }

    const now = Date.now();
    const email = "demo@lendloop.local";
    let owner = await ctx.db
      .query("users")
      .withIndex("by_email", (q) => q.eq("email", email))
      .unique();

    if (!owner) {
      const ownerId = await ctx.db.insert("users", {
        tokenIdentifier: "seed|demo",
        subject: "seed",
        name: "Demo Neighbor",
        email,
        role: "admin",
        trustedLender: true,
        createdAt: now,
        updatedAt: now,
      });
      owner = await ctx.db.get(ownerId);
    }

    if (!owner) {
      throw new Error("Could not create the demo owner.");
    }

    for (const tool of DEMO_TOOLS) {
      await ctx.db.insert("tools", {
        ownerId: owner._id,
        ...tool,
        isDeleted: false,
        createdAt: now,
        updatedAt: now,
      });
    }

    return { seeded: true, tools: DEMO_TOOLS.length };
  },
});

/**
 * One-off demo helper: transfer the seeded demo listings (and their requests)
 * to a real admin user after signing in with the production Clerk instance.
 *
 * Run with:
 *   npx convex run seed:assignDemoToolsToEmail '{"email":"you@example.com"}'
 *
 * The target must already be an admin. The operation is idempotent: after the
 * demo owner has no tools left, subsequent runs change nothing.
 */
export const assignDemoToolsToEmail = internalMutation({
  args: { email: v.string() },
  handler: async (ctx, args) => {
    const email = args.email.trim().toLowerCase();
    if (!email) throw new Error("An email address is required.");

    const demo = await ctx.db
      .query("users")
      .withIndex("by_token", (q) => q.eq("tokenIdentifier", "seed|demo"))
      .unique();
    if (!demo) {
      return { assigned: false, reason: "demo owner not found" };
    }

    const target = await ctx.db
      .query("users")
      .withIndex("by_email", (q) => q.eq("email", email))
      .first();
    if (!target) {
      return { assigned: false, reason: "target user not found; sign in first" };
    }
    if (target.role !== "admin") {
      throw new Error("The target user must be an admin.");
    }
    if (target._id === demo._id) {
      return { assigned: false, reason: "target is already the demo owner" };
    }

    const now = Date.now();
    const tools = await ctx.db
      .query("tools")
      .withIndex("by_owner", (q) => q.eq("ownerId", demo._id))
      .collect();
    for (const tool of tools) {
      await ctx.db.patch(tool._id, { ownerId: target._id, updatedAt: now });
    }

    const requests = await ctx.db
      .query("loanRequests")
      .withIndex("by_owner", (q) => q.eq("ownerId", demo._id))
      .collect();
    for (const request of requests) {
      await ctx.db.patch(request._id, { ownerId: target._id, updatedAt: now });
    }

    return { assigned: true, tools: tools.length, requests: requests.length };
  },
});

/**
 * Demo helper for the overdue-reminder workflow. Creates (idempotently) an
 * `approved` loan whose `endDate` is already two days in the past, so the next
 * overdue run picks it up. Safe to run on a demo/staging deployment.
 *
 * Run with:
 *   npx convex run seed:seedOverdue '{"borrowerEmail":"you@example.com"}'
 *
 * Passing a real deliverable address makes the reminder email arrive for a live
 * screenshot. With no argument it uses `demo-borrower@lendloop.local`, which
 * records the reminder but cannot deliver to a `.local` domain.
 */
export const seedOverdue = internalMutation({
  args: { borrowerEmail: v.optional(v.string()) },
  handler: async (ctx, args) => {
    const now = Date.now();

    let owner = await ctx.db
      .query("users")
      .withIndex("by_token", (q) => q.eq("tokenIdentifier", "seed|demo"))
      .unique();
    if (!owner) {
      const ownerId = await ctx.db.insert("users", {
        tokenIdentifier: "seed|demo",
        subject: "seed",
        name: "Demo Neighbor",
        email: "demo@lendloop.local",
        role: "admin",
        trustedLender: true,
        createdAt: now,
        updatedAt: now,
      });
      owner = await ctx.db.get(ownerId);
    }
    if (!owner) throw new Error("Could not create the demo owner.");

    let tool = await ctx.db
      .query("tools")
      .withIndex("by_owner", (q) => q.eq("ownerId", owner!._id))
      .first();
    if (!tool || tool.isDeleted) {
      const toolId = await ctx.db.insert("tools", {
        ownerId: owner._id,
        name: "DeWalt 20V drill",
        category: "power-tools",
        condition: "good",
        description: "Demo tool used to exercise the overdue reminder workflow.",
        isDeleted: false,
        createdAt: now,
        updatedAt: now,
      });
      tool = await ctx.db.get(toolId);
    }
    if (!tool) throw new Error("Could not create the demo tool.");

    const email = (args.borrowerEmail ?? "demo-borrower@lendloop.local")
      .trim()
      .toLowerCase();
    let borrower = await ctx.db
      .query("users")
      .withIndex("by_email", (q) => q.eq("email", email))
      .first();
    if (!borrower) {
      const borrowerId = await ctx.db.insert("users", {
        tokenIdentifier: `seed|borrower|${email}`,
        subject: "seed",
        name: "Demo Borrower",
        email,
        role: "user",
        trustedLender: false,
        createdAt: now,
        updatedAt: now,
      });
      borrower = await ctx.db.get(borrowerId);
    }
    if (!borrower) throw new Error("Could not create the demo borrower.");

    const today = todayInAppZone();
    const endDate = shiftDate(today, -2);
    const startDate = shiftDate(endDate, -3);

    const approvedForTool = await ctx.db
      .query("loanRequests")
      .withIndex("by_tool_status", (q) =>
        q.eq("toolId", tool!._id).eq("status", "approved"),
      )
      .collect();
    const existing = approvedForTool.find(
      (request) => request.borrowerId === borrower._id && request.endDate < today,
    );
    const hint = `Run the "LendLoop — overdue reminders" workflow (manual trigger) or wait for 08:00 ${appTimeZone()}.`;
    if (existing) {
      return {
        created: false,
        reason: "an overdue demo loan already exists",
        loanId: existing._id,
        startDate: existing.startDate,
        endDate: existing.endDate,
        borrowerEmail: email,
        toolName: tool.name,
        today,
        hint,
      };
    }

    const loanId = await ctx.db.insert("loanRequests", {
      toolId: tool._id,
      ownerId: owner._id,
      borrowerId: borrower._id,
      startDate,
      endDate,
      status: "approved",
      decidedAt: now,
      createdAt: now,
      updatedAt: now,
    });

    return {
      created: true,
      loanId,
      startDate,
      endDate,
      borrowerEmail: email,
      toolName: tool.name,
      today,
      hint,
    };
  },
});
