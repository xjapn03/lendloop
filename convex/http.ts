import { httpRouter } from "convex/server";
import { httpAction } from "./_generated/server";
import { internal } from "./_generated/api";
import { verifyRequestSignature } from "./lib/hmac";
import { inboundSecrets } from "./lib/webhookAuth";
import {
  claimNotificationSchema,
  notificationResultSchema,
  overdueQuerySchema,
  reminderResultSchema,
} from "./lib/validation";

const http = httpRouter();

const MAX_BODY_BYTES = 32_768;

function json(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: {
      "Content-Type": "application/json",
      "Cache-Control": "no-store",
    },
  });
}

async function verifyInbound(
  request: Request,
): Promise<{ ok: true; rawBody: string } | { ok: false; response: Response }> {
  const secrets = inboundSecrets();
  if (Object.keys(secrets).length === 0) {
    return { ok: false, response: json({ error: "automation_not_configured" }, 500) };
  }

  const keyId = request.headers.get("x-lendloop-key-id") ?? "v1";
  const secret = secrets[keyId] ?? secrets.default;
  if (!secret) {
    return { ok: false, response: json({ error: "unknown_key" }, 401) };
  }

  const timestamp = request.headers.get("x-lendloop-timestamp") ?? "";
  const signature = request.headers.get("x-lendloop-signature") ?? "";
  if (!timestamp || !signature) {
    return { ok: false, response: json({ error: "missing_signature" }, 401) };
  }

  const rawBody = await request.text();
  if (rawBody.length > MAX_BODY_BYTES) {
    return { ok: false, response: json({ error: "body_too_large" }, 413) };
  }

  const url = new URL(request.url);
  const result = await verifyRequestSignature({
    secret,
    timestamp,
    signature,
    method: request.method,
    path: `${url.pathname}${url.search}`,
    body: rawBody,
  });
  if (!result.ok) {
    return { ok: false, response: json({ error: result.reason }, 401) };
  }

  return { ok: true, rawBody };
}

http.route({
  path: "/automation/health",
  method: "GET",
  handler: httpAction(async () => {
    return json({ status: "ok", service: "lendloop-automation" });
  }),
});

http.route({
  path: "/automation/overdue",
  method: "POST",
  handler: httpAction(async (ctx, request) => {
    const verified = await verifyInbound(request);
    if (!verified.ok) return verified.response;

    let body: unknown;
    try {
      body = JSON.parse(verified.rawBody);
    } catch {
      return json({ error: "invalid_json" }, 400);
    }

    const parsed = overdueQuerySchema.safeParse(body);
    if (!parsed.success) {
      return json({ error: "invalid_date" }, 400);
    }

    const reminders = await ctx.runMutation(internal.automation.prepareOverdue, {
      date: parsed.data.date,
      limit: 100,
    });
    return json({ date: parsed.data.date, reminders });
  }),
});

http.route({
  path: "/automation/reminder-result",
  method: "POST",
  handler: httpAction(async (ctx, request) => {
    const verified = await verifyInbound(request);
    if (!verified.ok) return verified.response;

    let body: unknown;
    try {
      body = JSON.parse(verified.rawBody);
    } catch {
      return json({ error: "invalid_json" }, 400);
    }

    const parsed = reminderResultSchema.safeParse(body);
    if (!parsed.success) {
      return json({ error: "invalid_payload" }, 400);
    }

    const reminder = await ctx.runMutation(internal.automation.completeReminder, parsed.data);
    return json({ ok: true, reminder });
  }),
});

http.route({
  path: "/automation/notification-claim",
  method: "POST",
  handler: httpAction(async (ctx, request) => {
    const verified = await verifyInbound(request);
    if (!verified.ok) return verified.response;

    let body: unknown;
    try {
      body = JSON.parse(verified.rawBody);
    } catch {
      return json({ error: "invalid_json" }, 400);
    }

    const parsed = claimNotificationSchema.safeParse(body);
    if (!parsed.success) {
      return json({ error: "invalid_payload" }, 400);
    }

    const claim = await ctx.runMutation(internal.automation.claimNotification, parsed.data);
    return json({ ok: true, ...claim });
  }),
});

http.route({
  path: "/automation/notification-result",
  method: "POST",
  handler: httpAction(async (ctx, request) => {
    const verified = await verifyInbound(request);
    if (!verified.ok) return verified.response;

    let body: unknown;
    try {
      body = JSON.parse(verified.rawBody);
    } catch {
      return json({ error: "invalid_json" }, 400);
    }

    const parsed = notificationResultSchema.safeParse(body);
    if (!parsed.success) {
      return json({ error: "invalid_payload" }, 400);
    }

    const result = await ctx.runMutation(internal.automation.recordNotificationResult, parsed.data);
    return json({ ok: true, ...result });
  }),
});

export default http;
