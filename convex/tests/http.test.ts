import { convexTest } from "convex-test";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { internal } from "../_generated/api";
import { signRequest } from "../lib/hmac";
import schema from "../schema";

const modules = import.meta.glob("../**/*.ts");
const SECRET = "test-n8n-to-convex-secret";

function dateOnly(offsetDays: number): string {
  return new Date(Date.now() + offsetDays * 86_400_000).toISOString().slice(0, 10);
}

async function signedHeaders(
  method: string,
  path: string,
  body = "",
  overrides: Record<string, string> = {},
  options: { secret?: string; timestamp?: string } = {},
): Promise<Record<string, string>> {
  const secret = options.secret ?? SECRET;
  const timestamp = options.timestamp ?? String(Math.floor(Date.now() / 1000));
  const signature = await signRequest({ secret, timestamp, method, path, body });
  return {
    "Content-Type": "application/json",
    "X-LendLoop-Timestamp": timestamp,
    "X-LendLoop-Signature": `sha256=${signature}`,
    "X-LendLoop-Key-Id": "v1",
    ...overrides,
  };
}

async function seedOverdueLoan(t: ReturnType<typeof convexTest>) {
  const ownerId = await t.run((ctx) =>
    ctx.db.insert("users", {
      tokenIdentifier: "test|owner",
      subject: "owner",
      name: "Owner",
      email: "owner@example.com",
      role: "user",
      trustedLender: false,
      createdAt: Date.now(),
      updatedAt: Date.now(),
    }),
  );
  const borrowerId = await t.run((ctx) =>
    ctx.db.insert("users", {
      tokenIdentifier: "test|borrower",
      subject: "borrower",
      name: "Borrower",
      email: "borrower@example.com",
      role: "user",
      trustedLender: false,
      createdAt: Date.now(),
      updatedAt: Date.now(),
    }),
  );
  const toolId = await t.run((ctx) =>
    ctx.db.insert("tools", {
      ownerId,
      name: "Overdue saw",
      category: "power-tools",
      condition: "good",
      description: "A circular saw used for the HTTP automation test.",
      isDeleted: false,
      createdAt: Date.now(),
      updatedAt: Date.now(),
    }),
  );
  const loanId = await t.run((ctx) =>
    ctx.db.insert("loanRequests", {
      toolId,
      ownerId,
      borrowerId,
      startDate: dateOnly(-5),
      endDate: dateOnly(-2),
      status: "approved",
      createdAt: Date.now(),
      updatedAt: Date.now(),
    }),
  );
  return { ownerId, borrowerId, toolId, loanId };
}

beforeEach(() => {
  process.env.N8N_TO_CONVEX_SECRET = SECRET;
  delete process.env.N8N_TO_CONVEX_SECRETS;
  delete process.env.N8N_WEBHOOK_URL;
});

afterEach(() => {
  process.env.N8N_TO_CONVEX_SECRET = "";
  delete process.env.N8N_TO_CONVEX_SECRETS;
  delete process.env.N8N_WEBHOOK_URL;
});

describe("signed automation HTTP endpoints", () => {
  it("serves health without a signature", async () => {
    const t = convexTest(schema, modules);
    const response = await t.fetch("/automation/health", { method: "GET" });
    expect(response.status).toBe(200);
    await expect(response.json()).resolves.toMatchObject({ status: "ok" });
  });

  it("rejects a request without a signature", async () => {
    const t = convexTest(schema, modules);
    const response = await t.fetch("/automation/overdue", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ date: dateOnly(0) }),
    });
    expect(response.status).toBe(401);
  });

  it("rejects a wrong secret, tampered body, and stale timestamp", async () => {
    const t = convexTest(schema, modules);
    const path = "/automation/overdue";
    const body = JSON.stringify({ date: dateOnly(0) });
    const headers = await signedHeaders("POST", path, body);

    const wrongSecret = await t.fetch(path, {
      method: "POST",
      headers: await signedHeaders("POST", path, body, {}, { secret: "wrong-secret" }),
      body,
    });
    expect(wrongSecret.status).toBe(401);

    const tampered = await t.fetch(path, {
      method: "POST",
      headers,
      body: `${body} `,
    });
    expect(tampered.status).toBe(401);

    const stale = await t.fetch(path, {
      method: "POST",
      headers: await signedHeaders("POST", path, body, {}, {
        timestamp: String(Math.floor(Date.now() / 1000) - 1_000),
      }),
      body,
    });
    expect(stale.status).toBe(401);

    const valid = await t.fetch(path, { method: "POST", headers, body });
    expect(valid.status).toBe(200);
  });

  it("accepts a rotated key from the secret map and rejects an unknown key", async () => {
    const t = convexTest(schema, modules);
    process.env.N8N_TO_CONVEX_SECRETS = JSON.stringify({ v2: "new-secret", v1: "old-secret" });
    const path = "/automation/overdue";
    const body = JSON.stringify({ date: dateOnly(0) });

    const rotated = await t.fetch(path, {
      method: "POST",
      headers: await signedHeaders(
        "POST",
        path,
        body,
        { "X-LendLoop-Key-Id": "v2" },
        { secret: "new-secret" },
      ),
      body,
    });
    expect(rotated.status).toBe(200);

    const unknown = await t.fetch(path, {
      method: "POST",
      headers: await signedHeaders("POST", path, body, { "X-LendLoop-Key-Id": "v9" }),
      body,
    });
    expect(unknown.status).toBe(401);
  });

  it("returns reminders for a signed POST and is not a GET", async () => {
    const t = convexTest(schema, modules);
    const { loanId } = await seedOverdueLoan(t);
    const path = "/automation/overdue";
    const body = JSON.stringify({ date: dateOnly(0) });
    const headers = await signedHeaders("POST", path, body);

    const response = await t.fetch(path, { method: "POST", headers, body });
    expect(response.status).toBe(200);
    const payload = await response.json();
    expect(payload.reminders).toHaveLength(1);
    expect(payload.reminders[0].reminderKey).toBe(`${loanId}:${dateOnly(0)}`);

    const getResponse = await t.fetch(path, { method: "GET", headers });
    expect([404, 405]).toContain(getResponse.status);
  });

  it("leases a notification, tolerates the same delivery, and reclaims after expiry", async () => {
    const t = convexTest(schema, modules);
    const { loanId } = await seedOverdueLoan(t);
    const eventKey = `request.created:${loanId}`;
    await t.mutation(internal.automation.beginNotification, {
      idempotencyKey: eventKey,
      kind: "request.created",
      requestId: loanId,
      attempt: 1,
    });

    const path = "/automation/notification-claim";
    const claim = async (deliveryId: string) => {
      const body = JSON.stringify({ eventKey, deliveryId });
      const response = await t.fetch(path, {
        method: "POST",
        headers: await signedHeaders("POST", path, body),
        body,
      });
      expect(response.status).toBe(200);
      return response.json();
    };

    await expect(claim("delivery-a")).resolves.toMatchObject({
      ok: true,
      proceed: true,
      status: "claimed",
    });

    // The same worker retrying the claim node must not be mistaken for a rival.
    await expect(claim("delivery-a")).resolves.toMatchObject({
      ok: true,
      proceed: true,
      status: "claimed",
    });

    await expect(claim("delivery-b")).resolves.toMatchObject({
      ok: true,
      proceed: false,
      status: "processing",
    });

    await t.run(async (ctx) => {
      const event = await ctx.db
        .query("automationEvents")
        .withIndex("by_key", (q) => q.eq("idempotencyKey", eventKey))
        .unique();
      await ctx.db.patch(event!._id, { leaseUntil: Date.now() - 1 });
    });

    await expect(claim("delivery-b")).resolves.toMatchObject({
      ok: true,
      proceed: true,
      status: "claimed",
    });
  });

  it("ignores a result from a stale lease", async () => {
    const t = convexTest(schema, modules);
    const { loanId } = await seedOverdueLoan(t);
    const eventKey = `request.approved:${loanId}`;
    await t.mutation(internal.automation.beginNotification, {
      idempotencyKey: eventKey,
      kind: "request.approved",
      requestId: loanId,
      attempt: 1,
    });
    await t.mutation(internal.automation.claimNotification, {
      eventKey,
      deliveryId: "delivery-current",
    });

    const path = "/automation/notification-result";
    const staleBody = JSON.stringify({
      eventKey,
      status: "sent",
      leaseToken: "delivery-stale",
    });
    const stale = await t.fetch(path, {
      method: "POST",
      headers: await signedHeaders("POST", path, staleBody),
      body: staleBody,
    });
    expect(stale.status).toBe(200);
    await expect(stale.json()).resolves.toMatchObject({ ok: true, ignored: true });

    const currentBody = JSON.stringify({
      eventKey,
      status: "sent",
      leaseToken: "delivery-current",
    });
    const current = await t.fetch(path, {
      method: "POST",
      headers: await signedHeaders("POST", path, currentBody),
      body: currentBody,
    });
    expect(current.status).toBe(200);

    const event = await t.run((ctx) =>
      ctx.db
        .query("automationEvents")
        .withIndex("by_key", (q) => q.eq("idempotencyKey", eventKey))
        .unique(),
    );
    expect(event?.status).toBe("sent");
    expect(event?.leaseToken).toBeUndefined();
  });

  it("records sent and failed notification results", async () => {
    const t = convexTest(schema, modules);
    const { loanId } = await seedOverdueLoan(t);
    const eventKey = `request.approved:${loanId}`;
    await t.mutation(internal.automation.beginNotification, {
      idempotencyKey: eventKey,
      kind: "request.approved",
      requestId: loanId,
      attempt: 1,
    });

    const path = "/automation/notification-result";
    const failedBody = JSON.stringify({ eventKey, status: "failed", error: "smtp down" });
    const failed = await t.fetch(path, {
      method: "POST",
      headers: await signedHeaders("POST", path, failedBody),
      body: failedBody,
    });
    expect(failed.status).toBe(200);

    const event = await t.run((ctx) =>
      ctx.db
        .query("automationEvents")
        .withIndex("by_key", (q) => q.eq("idempotencyKey", eventKey))
        .unique(),
    );
    expect(event?.status).toBe("failed");
    expect(event?.lastError).toContain("smtp down");
  });

  it("records a failed reminder result", async () => {
    const t = convexTest(schema, modules);
    const { loanId } = await seedOverdueLoan(t);
    const date = dateOnly(0);
    const [prepared] = await t.mutation(internal.automation.prepareOverdue, {
      date,
      limit: 10,
    });

    const path = "/automation/reminder-result";
    const body = JSON.stringify({
      reminderKey: prepared!.reminderKey,
      status: "failed",
      error: "smtp down",
    });
    const response = await t.fetch(path, {
      method: "POST",
      headers: await signedHeaders("POST", path, body),
      body,
    });
    expect(response.status).toBe(200);

    const reminder = await t.run((ctx) =>
      ctx.db
        .query("reminders")
        .withIndex("by_key", (q) => q.eq("reminderKey", prepared!.reminderKey))
        .unique(),
    );
    expect(reminder?.status).toBe("failed");
    expect(reminder?.error).toContain("smtp down");
    expect(reminder?.loanId).toBe(loanId);
  });
});
