#!/usr/bin/env node
/**
 * Sends an HMAC-signed test webhook to a local or remote n8n workflow.
 *
 * Usage:
 *   LENDLOOP_SECRET=... WEBHOOK_URL=http://localhost:5678/webhook/lendloop/request-event \
 *     node scripts/sign-webhook.mjs
 *
 * Use LENDLOOP_SECRET=wrong to verify that the receiver returns 401.
 * Use LENDLOOP_TIMESTAMP=<unix seconds> to test the replay window.
 */
import { createHash, createHmac, randomUUID } from "node:crypto";

const secret = process.env.LENDLOOP_SECRET;
const webhookUrl =
  process.env.WEBHOOK_URL ?? "http://localhost:5678/webhook/lendloop/request-event";
const appUrl = process.env.LENDLOOP_APP_URL ?? "http://localhost:3000";
const recipientEmail = process.env.TEST_RECIPIENT ?? "demo@example.com";
const keyId = process.env.LENDLOOP_KEY_ID ?? "v1";

if (!secret) {
  console.error("Set LENDLOOP_SECRET to the same value as LENDLOOP_INBOUND_SECRET.");
  process.exit(1);
}

const eventId = `evt_${randomUUID()}`;
const payload = {
  eventId,
  eventType: "request.created",
  occurredAt: new Date().toISOString(),
  request: {
    id: "test-request",
    toolName: "DeWalt 20V drill",
    category: "power-tools",
    startDate: "2026-12-12",
    endDate: "2026-12-14",
    status: "pending",
  },
  recipient: {
    role: "owner",
    name: "Demo Neighbor",
    email: recipientEmail,
  },
  actor: { name: "Test Borrower" },
};

const rawBody = JSON.stringify(payload);
const timestamp = process.env.LENDLOOP_TIMESTAMP
  ? String(process.env.LENDLOOP_TIMESTAMP)
  : String(Math.floor(Date.now() / 1000));
const url = new URL(webhookUrl);
const path = `${url.pathname}${url.search}`;
const digest = createHash("sha256").update(rawBody).digest("hex");
const canonical = `${timestamp}.POST.${path}.${digest}`;
const signature = createHmac("sha256", secret).update(canonical).digest("hex");

const response = await fetch(webhookUrl, {
  method: "POST",
  headers: {
    "Content-Type": "application/json",
    "X-LendLoop-Timestamp": timestamp,
    "X-LendLoop-Signature": `sha256=${signature}`,
    "X-LendLoop-Key-Id": keyId,
    "X-LendLoop-Idempotency-Key": eventId,
  },
  body: rawBody,
});

const text = await response.text();
console.log(`POST ${webhookUrl}`);
console.log(`status: ${response.status}`);
console.log(text || "(empty body)");
console.log(`app: ${appUrl}`);
process.exit(response.status === 200 ? 0 : 2);
