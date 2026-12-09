import { v } from "convex/values";
import { internal } from "./_generated/api";
import type { Id } from "./_generated/dataModel";
import {
  internalAction,
  internalMutation,
  internalQuery,
  type MutationCtx,
} from "./_generated/server";
import { daysBetween, isValidDateOnly } from "./lib/dates";
import { MAX_NOTIFICATION_ATTEMPTS, NOTIFICATION_LEASE_MS } from "./lib/constants";
import { fail } from "./lib/errors";
import { signRequest } from "./lib/hmac";
import { automationStatusValidator } from "./lib/validators";

async function upsertAutomationEvent(
  ctx: MutationCtx,
  input: {
    idempotencyKey: string;
    kind: string;
    status: "pending" | "processing" | "sent" | "failed" | "skipped";
    attempts: number;
    requestId?: Id<"loanRequests">;
    loanId?: Id<"loanRequests">;
    lastError?: string;
  },
): Promise<void> {
  const existing = await ctx.db
    .query("automationEvents")
    .withIndex("by_key", (q) => q.eq("idempotencyKey", input.idempotencyKey))
    .unique();

  const now = Date.now();
  if (existing) {
    await ctx.db.patch(existing._id, {
      status: input.status,
      attempts: Math.max(existing.attempts, input.attempts),
      lastError: input.lastError,
      ...(input.status === "processing" ? {} : { leaseToken: undefined, leaseUntil: undefined }),
      updatedAt: now,
    });
    return;
  }

  await ctx.db.insert("automationEvents", {
    idempotencyKey: input.idempotencyKey,
    kind: input.kind,
    requestId: input.requestId,
    loanId: input.loanId,
    status: input.status,
    attempts: input.attempts,
    lastError: input.lastError,
    createdAt: now,
    updatedAt: now,
  });
}

export const buildNotificationPayload = internalQuery({
  args: { requestId: v.id("loanRequests"), eventType: v.string() },
  handler: async (ctx, args) => {
    const request = await ctx.db.get(args.requestId);
    if (!request) return null;
    const [tool, owner, borrower, returnedBy] = await Promise.all([
      ctx.db.get(request.toolId),
      ctx.db.get(request.ownerId),
      ctx.db.get(request.borrowerId),
      request.returnedBy ? ctx.db.get(request.returnedBy) : Promise.resolve(null),
    ]);
    if (!owner || !borrower) return null;

    const notifyOwner =
      args.eventType === "request.created" ||
      args.eventType === "request.cancelled" ||
      args.eventType === "request.returned";
    const recipient = notifyOwner ? owner : borrower;
    const actor = args.eventType === "request.created" ? borrower : (returnedBy ?? owner);

    return {
      eventId: `${args.eventType}:${request._id}`,
      eventType: args.eventType,
      occurredAt: new Date(request.updatedAt).toISOString(),
      request: {
        id: request._id,
        toolName: tool?.name ?? "Removed tool",
        category: tool?.category ?? "other",
        startDate: request.startDate,
        endDate: request.endDate,
        status: request.status,
      },
      recipient: {
        role: notifyOwner ? "owner" : "borrower",
        name: recipient.name,
        email: recipient.email,
      },
      actor: { name: actor.name },
    };
  },
});

export const recordEvent = internalMutation({
  args: {
    idempotencyKey: v.string(),
    kind: v.string(),
    status: automationStatusValidator,
    attempts: v.number(),
    requestId: v.optional(v.id("loanRequests")),
    loanId: v.optional(v.id("loanRequests")),
    lastError: v.optional(v.string()),
  },
  handler: async (ctx, args) => {
    await upsertAutomationEvent(ctx, args);
  },
});

export const beginNotification = internalMutation({
  args: {
    idempotencyKey: v.string(),
    kind: v.string(),
    requestId: v.id("loanRequests"),
    attempt: v.number(),
  },
  handler: async (ctx, args) => {
    const existing = await ctx.db
      .query("automationEvents")
      .withIndex("by_key", (q) => q.eq("idempotencyKey", args.idempotencyKey))
      .unique();
    const now = Date.now();

    if (existing) {
      if (existing.status === "sent") return { alreadySent: true, processing: false };
      if (existing.status === "processing" && (existing.leaseUntil ?? 0) > now) {
        return {
          alreadySent: false,
          processing: true,
          retryAfterMs: (existing.leaseUntil ?? now) - now,
        };
      }
      await ctx.db.patch(existing._id, {
        attempts: Math.max(existing.attempts, args.attempt),
        updatedAt: now,
      });
      return { alreadySent: false, processing: false };
    }

    await ctx.db.insert("automationEvents", {
      idempotencyKey: args.idempotencyKey,
      kind: args.kind,
      requestId: args.requestId,
      status: "pending",
      attempts: args.attempt,
      createdAt: now,
      updatedAt: now,
    });
    return { alreadySent: false, processing: false };
  },
});

export const claimNotification = internalMutation({
  args: { eventKey: v.string(), deliveryId: v.string() },
  handler: async (ctx, args) => {
    const event = await ctx.db
      .query("automationEvents")
      .withIndex("by_key", (q) => q.eq("idempotencyKey", args.eventKey))
      .unique();

    if (!event) return { proceed: true, status: "untracked" as const };
    if (event.status === "sent") return { proceed: false, status: "sent" as const };

    const now = Date.now();

    // The same worker may retry the claim node after a lost response; refresh its
    // lease instead of treating the retry as a competing delivery.
    if (event.status === "processing" && event.leaseToken === args.deliveryId) {
      const leaseUntil = now + NOTIFICATION_LEASE_MS;
      await ctx.db.patch(event._id, { leaseUntil, updatedAt: now });
      return { proceed: true, status: "claimed" as const, leaseUntil };
    }

    const leaseActive = event.status === "processing" && (event.leaseUntil ?? 0) > now;
    if (leaseActive) {
      return {
        proceed: false,
        status: "processing" as const,
        retryAfterMs: (event.leaseUntil ?? now) - now,
      };
    }

    if (event.attempts >= MAX_NOTIFICATION_ATTEMPTS) {
      await ctx.db.patch(event._id, {
        status: "failed",
        lastError: "lease_exhausted",
        leaseToken: undefined,
        leaseUntil: undefined,
        updatedAt: now,
      });
      await ctx.scheduler.runAfter(0, internal.alerts.notifyOperator, {
        title: "LendLoop notification exhausted",
        message: `${event.kind} reached ${event.attempts} delivery attempts; manual review is required.`,
        eventKey: event.idempotencyKey,
      });
      return { proceed: false, status: "failed" as const };
    }

    const leaseUntil = now + NOTIFICATION_LEASE_MS;
    await ctx.db.patch(event._id, {
      status: "processing",
      attempts: event.attempts + 1,
      leaseToken: args.deliveryId,
      leaseUntil,
      lastError: undefined,
      updatedAt: now,
    });
    return { proceed: true, status: "claimed" as const, leaseUntil };
  },
});

export const notifyRequestEvent = internalAction({
  args: {
    requestId: v.id("loanRequests"),
    eventType: v.string(),
    attempt: v.optional(v.number()),
  },
  handler: async (ctx, args) => {
    const attempt = args.attempt ?? 1;
    const payload = await ctx.runQuery(internal.automation.buildNotificationPayload, {
      requestId: args.requestId,
      eventType: args.eventType,
    });
    if (!payload) return;

    const webhookUrl = process.env.N8N_WEBHOOK_URL;
    const secret = process.env.CONVEX_TO_N8N_SECRET;
    const idempotencyKey = payload.eventId;

    const begin = await ctx.runMutation(internal.automation.beginNotification, {
      idempotencyKey,
      kind: args.eventType,
      requestId: args.requestId,
      attempt,
    });
    if (begin.alreadySent) return;
    if (begin.processing && begin.retryAfterMs) {
      await ctx.scheduler.runAfter(
        begin.retryAfterMs + 1_000,
        internal.automation.notifyRequestEvent,
        {
          ...args,
          attempt,
        },
      );
      return;
    }

    if (!webhookUrl || !secret) {
      await ctx.runMutation(internal.automation.recordEvent, {
        idempotencyKey,
        kind: args.eventType,
        requestId: args.requestId,
        status: "skipped",
        attempts: attempt,
        lastError: "N8N_WEBHOOK_URL or CONVEX_TO_N8N_SECRET is not configured.",
      });
      await ctx.scheduler.runAfter(0, internal.alerts.notifyOperator, {
        title: "LendLoop automation is not configured",
        message: "N8N_WEBHOOK_URL or CONVEX_TO_N8N_SECRET is missing; a notification was skipped.",
        eventKey: idempotencyKey,
      });
      return;
    }

    try {
      const body = JSON.stringify(payload);
      const url = new URL(webhookUrl);
      const path = `${url.pathname}${url.search}`;
      const timestamp = String(Math.floor(Date.now() / 1000));
      const signature = await signRequest({
        secret,
        timestamp,
        method: "POST",
        path,
        body,
      });

      const response = await fetch(url.toString(), {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "X-LendLoop-Timestamp": timestamp,
          "X-LendLoop-Signature": `sha256=${signature}`,
          "X-LendLoop-Key-Id": process.env.CONVEX_TO_N8N_KEY_ID ?? "v1",
          "X-LendLoop-Idempotency-Key": idempotencyKey,
        },
        body,
        signal: AbortSignal.timeout(10_000),
      });

      const responseBody = await response.text();
      let result: { status?: string; retryAfterMs?: number } | null = null;
      try {
        result = JSON.parse(responseBody);
      } catch {
        result = null;
      }

      if (!response.ok) {
        throw new Error(`n8n webhook returned HTTP ${response.status}.`);
      }

      if (result?.status === "sent") {
        await ctx.runMutation(internal.automation.recordEvent, {
          idempotencyKey,
          kind: args.eventType,
          requestId: args.requestId,
          status: "sent",
          attempts: attempt,
        });
        return;
      }

      if (result?.status === "processing") {
        const delay = Math.max(1_000, result.retryAfterMs ?? NOTIFICATION_LEASE_MS) + 1_000;
        if (attempt < MAX_NOTIFICATION_ATTEMPTS) {
          await ctx.scheduler.runAfter(delay, internal.automation.notifyRequestEvent, {
            ...args,
            attempt: attempt + 1,
          });
        }
        return;
      }

      if (result?.status === "failed") {
        throw new Error("n8n reported notification_failed.");
      }

      // A 200 without an explicit outcome is not proof of delivery. Retry after
      // the lease window so the event cannot be silently marked as sent.
      if (attempt < MAX_NOTIFICATION_ATTEMPTS) {
        await ctx.scheduler.runAfter(
          NOTIFICATION_LEASE_MS + 1_000,
          internal.automation.notifyRequestEvent,
          { ...args, attempt: attempt + 1 },
        );
      }
    } catch (error) {
      const message = error instanceof Error ? error.message : "Unknown automation error.";
      await ctx.runMutation(internal.automation.recordEvent, {
        idempotencyKey,
        kind: args.eventType,
        requestId: args.requestId,
        status: "failed",
        attempts: attempt,
        lastError: message.slice(0, 500),
      });

      if (attempt < MAX_NOTIFICATION_ATTEMPTS) {
        await ctx.scheduler.runAfter(attempt * 30_000, internal.automation.notifyRequestEvent, {
          ...args,
          attempt: attempt + 1,
        });
      } else {
        await ctx.scheduler.runAfter(0, internal.alerts.notifyOperator, {
          title: "LendLoop notification failed",
          message:
            `${args.eventType} for request ${args.requestId} failed after ${attempt} attempts: ${message}`.slice(
              0,
              1_500,
            ),
          eventKey: idempotencyKey,
        });
      }
    }
  },
});

export const prepareOverdue = internalMutation({
  args: { date: v.string(), limit: v.optional(v.number()) },
  handler: async (ctx, args) => {
    if (!isValidDateOnly(args.date)) fail("VALIDATION", "Invalid reminder date.");
    const limit = Math.min(Math.max(args.limit ?? 100, 1), 200);
    const reminders: Array<{
      reminderKey: string;
      loanId: Id<"loanRequests">;
      toolName: string;
      borrowerName: string;
      borrowerEmail: string;
      endDate: string;
      daysOverdue: number;
    }> = [];

    // Page through overdue loans until we collect `limit` reminders that still
    // need sending. Taking the first N loans and then skipping already-sent
    // reminders would starve later loans once more than N are overdue.
    let cursor: string | null = null;
    let scanned = 0;
    const maxScan = 2_000;

    while (reminders.length < limit && scanned < maxScan) {
      const page = await ctx.db
        .query("loanRequests")
        .withIndex("by_status_end", (q) => q.eq("status", "approved").lt("endDate", args.date))
        .paginate({ numItems: 100, cursor });
      scanned += page.page.length;

      for (const loan of page.page) {
        if (reminders.length >= limit) break;

        const reminderKey = `${loan._id}:${args.date}`;
        const existing = await ctx.db
          .query("reminders")
          .withIndex("by_key", (q) => q.eq("reminderKey", reminderKey))
          .unique();
        if (existing?.status === "sent") continue;

        const [tool, borrower] = await Promise.all([
          ctx.db.get(loan.toolId),
          ctx.db.get(loan.borrowerId),
        ]);
        if (!tool || tool.isDeleted) continue;
        if (!borrower?.email) continue;

        if (!existing) {
          const now = Date.now();
          await ctx.db.insert("reminders", {
            loanId: loan._id,
            borrowerId: loan.borrowerId,
            reminderKey,
            reminderDate: args.date,
            status: "pending",
            createdAt: now,
            updatedAt: now,
          });
        }

        reminders.push({
          reminderKey,
          loanId: loan._id,
          toolName: tool.name,
          borrowerName: borrower.name,
          borrowerEmail: borrower.email,
          endDate: loan.endDate,
          daysOverdue: Math.max(1, daysBetween(loan.endDate, args.date)),
        });
      }

      if (page.isDone) break;
      cursor = page.continueCursor;
    }

    return reminders;
  },
});

export const completeReminder = internalMutation({
  args: {
    reminderKey: v.string(),
    status: v.union(v.literal("sent"), v.literal("failed")),
    providerMessageId: v.optional(v.string()),
    error: v.optional(v.string()),
  },
  handler: async (ctx, args) => {
    const reminder = await ctx.db
      .query("reminders")
      .withIndex("by_key", (q) => q.eq("reminderKey", args.reminderKey))
      .unique();
    if (!reminder) fail("NOT_FOUND", "Reminder not found.");
    if (reminder.status === "sent") return reminder;

    const now = Date.now();
    await ctx.db.patch(reminder._id, {
      status: args.status,
      sentAt: args.status === "sent" ? now : reminder.sentAt,
      providerMessageId: args.providerMessageId,
      error: args.status === "failed" ? args.error?.slice(0, 500) : undefined,
      updatedAt: now,
    });

    await upsertAutomationEvent(ctx, {
      idempotencyKey: `reminder:${args.reminderKey}`,
      kind: "overdue.reminder",
      loanId: reminder.loanId,
      status: args.status,
      attempts: 1,
      lastError: args.status === "failed" ? args.error?.slice(0, 500) : undefined,
    });

    return await ctx.db.get(reminder._id);
  },
});

export const recordNotificationResult = internalMutation({
  args: {
    eventKey: v.string(),
    status: v.union(v.literal("sent"), v.literal("failed")),
    error: v.optional(v.string()),
    leaseToken: v.optional(v.string()),
  },
  handler: async (ctx, args) => {
    const event = await ctx.db
      .query("automationEvents")
      .withIndex("by_key", (q) => q.eq("idempotencyKey", args.eventKey))
      .unique();
    if (!event) return { ignored: false, event: null };
    if (event.status === "sent") return { ignored: false, event };

    if (args.leaseToken && event.leaseToken && args.leaseToken !== event.leaseToken) {
      return { ignored: true, event: null };
    }

    const now = Date.now();
    await ctx.db.patch(event._id, {
      status: args.status,
      lastError: args.status === "failed" ? args.error?.slice(0, 500) : undefined,
      leaseToken: undefined,
      leaseUntil: undefined,
      updatedAt: now,
    });
    return { ignored: false, event: await ctx.db.get(event._id) };
  },
});

/**
 * Recovers notifications whose worker claimed a lease and then disappeared
 * without writing a result. The event becomes failed with a visible reason and
 * is retried while attempts remain, so a lost webhook cannot look successful.
 */
export const reapStaleNotifications = internalMutation({
  args: {},
  handler: async (ctx) => {
    const now = Date.now();
    const candidates = await ctx.db
      .query("automationEvents")
      .withIndex("by_status", (q) => q.eq("status", "processing"))
      .take(200);

    let reaped = 0;
    for (const event of candidates) {
      const leaseUntil = event.leaseUntil ?? event.updatedAt + NOTIFICATION_LEASE_MS;
      if (leaseUntil > now) continue;

      await ctx.db.patch(event._id, {
        status: "failed",
        lastError: "lease_expired",
        leaseToken: undefined,
        leaseUntil: undefined,
        updatedAt: now,
      });
      reaped += 1;

      await ctx.scheduler.runAfter(0, internal.alerts.notifyOperator, {
        title: "LendLoop notification lease expired",
        message: `${event.kind} was stuck in processing; the lease expired and the event was marked failed.`,
        eventKey: event.idempotencyKey,
      });

      if (event.requestId && event.attempts < MAX_NOTIFICATION_ATTEMPTS) {
        await ctx.scheduler.runAfter(0, internal.automation.notifyRequestEvent, {
          requestId: event.requestId,
          eventType: event.kind,
          attempt: event.attempts + 1,
        });
      }
    }

    return { reaped };
  },
});
