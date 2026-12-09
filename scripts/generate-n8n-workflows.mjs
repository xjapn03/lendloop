#!/usr/bin/env node
/**
 * Generates importable n8n workflow JSON. The output deliberately contains no
 * secret values: secrets are read from n8n environment variables and the SMTP
 * credential is a named placeholder created in the n8n UI.
 *
 * Run: npm run workflows:generate
 */
import { mkdirSync, writeFileSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const root = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const outDir = resolve(root, process.env.N8N_WORKFLOWS_DIR ?? "n8n/workflows");
mkdirSync(outDir, { recursive: true });

const smtpCredential = {
  smtp: {
    id: "REPLACE_WITH_N8N_SMTP_CREDENTIAL_ID",
    name: "LendLoop SMTP",
  },
};

const discordCredential = {
  discordWebhookApi: {
    id: "REPLACE_WITH_N8N_DISCORD_WEBHOOK_CREDENTIAL_ID",
    name: "LendLoop Discord alerts",
  },
};

const convexSiteUrl = (
  process.env.CONVEX_SITE_URL ?? "https://colorless-cat-417.convex.site"
).replace(/\/$/, "");
const appUrl = process.env.LENDLOOP_APP_URL ?? "https://lendloop.juanperaza.dev";
const fromEmail = process.env.LENDLOOP_FROM_EMAIL ?? "LendLoop <notifications@juanperaza.dev>";
const alertEmail = process.env.LENDLOOP_ALERT_EMAIL ?? "juan.perazap03@gmail.com";
const timezone = process.env.LENDLOOP_TIMEZONE ?? "America/Bogota";
const outboundKeyId = process.env.LENDLOOP_OUTBOUND_KEY_ID ?? "v1";

const outboundHeaders = [
  { name: "Content-Type", value: "application/json" },
  { name: "X-LendLoop-Timestamp", value: "={{ $json.timestamp }}" },
  { name: "X-LendLoop-Signature", value: "=sha256={{ $json.signature }}" },
  { name: "X-LendLoop-Key-Id", value: outboundKeyId },
];

const verifyInboundCode = `
const crypto = require('crypto');
const headers = $json.headers ?? {};
const getHeader = (name) => {
  const found = Object.entries(headers).find(([key]) => key.toLowerCase() === name);
  return found ? found[1] : '';
};
const raw = typeof $json.body === 'string' ? $json.body : JSON.stringify($json.body ?? {});
const timestamp = String(getHeader('x-lendloop-timestamp'));
const signature = String(getHeader('x-lendloop-signature')).replace(/^sha256=/i, '');
const keyId = String(getHeader('x-lendloop-key-id')) || 'v1';
const secrets = {};
const mapRaw = $env.LENDLOOP_INBOUND_SECRETS;
if (mapRaw) {
  try {
    const parsed = JSON.parse(mapRaw);
    for (const [key, value] of Object.entries(parsed)) {
      if (typeof value === 'string' && value) secrets[key] = value;
    }
  } catch {}
}
if (Object.keys(secrets).length === 0) {
  const single = $env.LENDLOOP_INBOUND_SECRET;
  if (single) {
    secrets.v1 = single;
    secrets.default = single;
  }
}
const secret = secrets[keyId] || secrets.default;
if (!secret) return [{ json: { valid: false, reason: 'missing_secret' } }];
if (!timestamp || Math.abs(Math.floor(Date.now() / 1000) - Number(timestamp)) > 300) {
  return [{ json: { valid: false, reason: 'timestamp_out_of_window' } }];
}
const digest = crypto.createHash('sha256').update(raw).digest('hex');
const canonical = timestamp + '.POST./webhook/lendloop/request-event.' + digest;
const expected = crypto.createHmac('sha256', secret).update(canonical).digest('hex');
const left = Buffer.from(expected, 'hex');
const right = Buffer.from(signature, 'hex');
const valid = left.length === right.length && left.length > 0 && crypto.timingSafeEqual(left, right);
if (!valid) return [{ json: { valid: false, reason: 'invalid_signature' } }];
let payload;
try {
  payload = JSON.parse(raw);
} catch {
  return [{ json: { valid: false, reason: 'invalid_json' } }];
}
if (!payload?.recipient?.email || !payload?.eventId) {
  return [{ json: { valid: false, reason: 'missing_required_fields' } }];
}
return [{ json: { valid: true, payload } }];
`.trim();

const prepareNotificationClaimCode = `
const crypto = require('crypto');
const base = '${convexSiteUrl}';
const secret = $env.LENDLOOP_OUTBOUND_SECRET;
const eventKey = $json.payload?.eventId;
const deliveryId = String($execution.id || '');
if (!eventKey || !deliveryId || !secret) return [{ json: { error: 'missing_configuration' } }];
const body = JSON.stringify({ eventKey, deliveryId });
const timestamp = String(Math.floor(Date.now() / 1000));
const path = '/automation/notification-claim';
const digest = crypto.createHash('sha256').update(body).digest('hex');
const canonical = timestamp + '.POST.' + path + '.' + digest;
const signature = crypto.createHmac('sha256', secret).update(canonical).digest('hex');
return [{ json: { url: base + path, body, timestamp, signature, eventKey, deliveryId } }];
`.trim();

const prepareNotificationResultCode = `
const crypto = require('crypto');
const base = '${convexSiteUrl}';
const secret = $env.LENDLOOP_OUTBOUND_SECRET;
const eventKey = $('Verify request').first().json.payload?.eventId;
const leaseToken = String($execution.id || '');
if (!eventKey || !leaseToken || !secret) return [{ json: { error: 'missing_configuration' } }];
const body = JSON.stringify({ eventKey, status: 'sent', leaseToken });
const timestamp = String(Math.floor(Date.now() / 1000));
const path = '/automation/notification-result';
const digest = crypto.createHash('sha256').update(body).digest('hex');
const canonical = timestamp + '.POST.' + path + '.' + digest;
const signature = crypto.createHmac('sha256', secret).update(canonical).digest('hex');
return [{ json: { url: base + path, body, timestamp, signature, eventKey, leaseToken } }];
`.trim();

const prepareNotificationFailureCode = `
const crypto = require('crypto');
const base = '${convexSiteUrl}';
const secret = $env.LENDLOOP_OUTBOUND_SECRET;
const eventKey = $('Verify request').first().json.payload?.eventId;
const leaseToken = String($execution.id || '');
if (!eventKey || !leaseToken || !secret) return [{ json: { error: 'missing_configuration' } }];
const errorMessage = String($json.error?.message ?? $json.error ?? 'notification_failed').slice(0, 500);
const body = JSON.stringify({ eventKey, status: 'failed', error: errorMessage, leaseToken });
const timestamp = String(Math.floor(Date.now() / 1000));
const path = '/automation/notification-result';
const digest = crypto.createHash('sha256').update(body).digest('hex');
const canonical = timestamp + '.POST.' + path + '.' + digest;
const signature = crypto.createHmac('sha256', secret).update(canonical).digest('hex');
return [{ json: { url: base + path, body, timestamp, signature, eventKey, leaseToken } }];
`.trim();

const requestWorkflow = {
  name: "LendLoop — request notification",
  active: false,
  nodes: [
    {
      parameters: {
        httpMethod: "POST",
        path: "lendloop/request-event",
        responseMode: "responseNode",
        options: { rawBody: true },
      },
      id: "lendloop-request-webhook",
      name: "Webhook — request event",
      type: "n8n-nodes-base.webhook",
      typeVersion: 2,
      position: [-620, 0],
      webhookId: "lendloop-request-event",
    },
    {
      parameters: { jsCode: verifyInboundCode },
      id: "lendloop-request-verify",
      name: "Verify request",
      type: "n8n-nodes-base.code",
      typeVersion: 2,
      position: [-400, 0],
    },
    {
      parameters: {
        conditions: {
          options: { caseSensitive: true, leftValue: "", typeValidation: "strict" },
          conditions: [
            {
              id: "is-valid",
              leftValue: "={{ $json.valid }}",
              rightValue: true,
              operator: { type: "boolean", operation: "true" },
            },
          ],
          combinator: "and",
        },
        options: {},
      },
      id: "lendloop-request-if",
      name: "Request valid?",
      type: "n8n-nodes-base.if",
      typeVersion: 2.2,
      position: [-180, 0],
    },
    {
      parameters: {
        respondWith: "json",
        responseBody: '={{ JSON.stringify({ error: $json.reason ?? "invalid_signature" }) }}',
        options: {
          responseCode: 401,
          responseHeaders: {
            entries: [{ name: "Content-Type", value: "application/json" }],
          },
        },
      },
      id: "lendloop-request-401",
      name: "Respond 401",
      type: "n8n-nodes-base.respondToWebhook",
      typeVersion: 1.1,
      position: [80, 160],
    },
    {
      parameters: { jsCode: prepareNotificationClaimCode },
      id: "lendloop-request-sign-claim",
      name: "Prepare claim",
      type: "n8n-nodes-base.code",
      typeVersion: 2,
      position: [0, -40],
    },
    {
      parameters: {
        method: "POST",
        url: "={{ $json.url }}",
        sendHeaders: true,
        headerParameters: {
          parameters: outboundHeaders,
        },
        sendBody: true,
        contentType: "raw",
        rawContentType: "application/json",
        body: "={{ $json.body }}",
        options: { timeout: 15000 },
      },
      id: "lendloop-request-claim",
      name: "Claim notification",
      type: "n8n-nodes-base.httpRequest",
      typeVersion: 4.2,
      position: [200, -40],
      retryOnFail: true,
      maxTries: 2,
      waitBetweenTries: 1000,
    },
    {
      parameters: {
        conditions: {
          options: { caseSensitive: true, leftValue: "", typeValidation: "strict" },
          conditions: [
            {
              id: "proceed",
              leftValue: "={{ $json.proceed }}",
              rightValue: true,
              operator: { type: "boolean", operation: "true" },
            },
          ],
          combinator: "and",
        },
        options: {},
      },
      id: "lendloop-request-proceed",
      name: "Proceed?",
      type: "n8n-nodes-base.if",
      typeVersion: 2.2,
      position: [400, -40],
    },
    {
      parameters: {
        fromEmail: fromEmail,
        toEmail: "={{ $('Verify request').first().json.payload.recipient.email }}",
        subject: `={{ $('Verify request').first().json.payload.eventType === "request.created" ? "New LendLoop request: " + $('Verify request').first().json.payload.request.toolName : "LendLoop update: " + $('Verify request').first().json.payload.request.status }}`,
        emailFormat: "text",
        text: `=Hello {{ $('Verify request').first().json.payload.recipient.name }},

{{ $('Verify request').first().json.payload.actor.name }} triggered "{{ $('Verify request').first().json.payload.eventType }}" for {{ $('Verify request').first().json.payload.request.toolName }} ({{ $('Verify request').first().json.payload.request.category }}).

Dates: {{ $('Verify request').first().json.payload.request.startDate }} to {{ $('Verify request').first().json.payload.request.endDate }}
Status: {{ $('Verify request').first().json.payload.request.status }}

Open LendLoop: ${appUrl}/dashboard

This message was sent by an automated LendLoop workflow.`,
        options: {},
      },
      id: "lendloop-request-email",
      name: "Send notification email",
      type: "n8n-nodes-base.emailSend",
      typeVersion: 2.1,
      position: [600, -40],
      credentials: smtpCredential,
      retryOnFail: true,
      maxTries: 3,
      waitBetweenTries: 2000,
      onError: "continueErrorOutput",
    },
    {
      parameters: { jsCode: prepareNotificationResultCode },
      id: "lendloop-request-sign-sent",
      name: "Prepare sent result",
      type: "n8n-nodes-base.code",
      typeVersion: 2,
      position: [800, -40],
    },
    {
      parameters: { jsCode: prepareNotificationFailureCode },
      id: "lendloop-request-sign-failed",
      name: "Prepare failed result",
      type: "n8n-nodes-base.code",
      typeVersion: 2,
      position: [800, 180],
    },
    {
      parameters: {
        method: "POST",
        url: "={{ $json.url }}",
        sendHeaders: true,
        headerParameters: {
          parameters: outboundHeaders,
        },
        sendBody: true,
        contentType: "raw",
        rawContentType: "application/json",
        body: "={{ $json.body }}",
        options: { timeout: 15000 },
      },
      id: "lendloop-request-result-sent",
      name: "Write sent result",
      type: "n8n-nodes-base.httpRequest",
      typeVersion: 4.2,
      position: [1000, -40],
      retryOnFail: true,
      maxTries: 3,
      waitBetweenTries: 2000,
    },
    {
      parameters: {
        method: "POST",
        url: "={{ $json.url }}",
        sendHeaders: true,
        headerParameters: {
          parameters: outboundHeaders,
        },
        sendBody: true,
        contentType: "raw",
        rawContentType: "application/json",
        body: "={{ $json.body }}",
        options: { timeout: 15000 },
      },
      id: "lendloop-request-result-failed",
      name: "Write failed result",
      type: "n8n-nodes-base.httpRequest",
      typeVersion: 4.2,
      position: [1000, 180],
      retryOnFail: true,
      maxTries: 3,
      waitBetweenTries: 2000,
    },
    {
      parameters: {
        respondWith: "json",
        responseBody: '={{ JSON.stringify({ ok: false, status: "failed" }) }}',
        options: {
          responseCode: 500,
          responseHeaders: {
            entries: [{ name: "Content-Type", value: "application/json" }],
          },
        },
      },
      id: "lendloop-request-500",
      name: "Respond 500",
      type: "n8n-nodes-base.respondToWebhook",
      typeVersion: 1.1,
      position: [1200, 180],
    },
    {
      parameters: {
        respondWith: "json",
        responseBody: `={{ JSON.stringify($("Claim notification").first().json.proceed === false ? { ok: true, status: $("Claim notification").first().json.status, retryAfterMs: $("Claim notification").first().json.retryAfterMs ?? null } : { ok: true, status: "sent" }) }}`,
        options: {
          responseCode: 200,
          responseHeaders: {
            entries: [{ name: "Content-Type", value: "application/json" }],
          },
        },
      },
      id: "lendloop-request-200",
      name: "Respond 200",
      type: "n8n-nodes-base.respondToWebhook",
      typeVersion: 1.1,
      position: [1200, -40],
    },
  ],
  connections: {
    "Webhook — request event": {
      main: [[{ node: "Verify request", type: "main", index: 0 }]],
    },
    "Verify request": {
      main: [[{ node: "Request valid?", type: "main", index: 0 }]],
    },
    "Request valid?": {
      main: [
        [{ node: "Prepare claim", type: "main", index: 0 }],
        [{ node: "Respond 401", type: "main", index: 0 }],
      ],
    },
    "Prepare claim": {
      main: [[{ node: "Claim notification", type: "main", index: 0 }]],
    },
    "Claim notification": {
      main: [[{ node: "Proceed?", type: "main", index: 0 }]],
    },
    "Proceed?": {
      main: [
        [{ node: "Send notification email", type: "main", index: 0 }],
        [{ node: "Respond 200", type: "main", index: 0 }],
      ],
    },
    "Send notification email": {
      main: [
        [{ node: "Prepare sent result", type: "main", index: 0 }],
        [{ node: "Prepare failed result", type: "main", index: 0 }],
      ],
    },
    "Prepare sent result": {
      main: [[{ node: "Write sent result", type: "main", index: 0 }]],
    },
    "Prepare failed result": {
      main: [[{ node: "Write failed result", type: "main", index: 0 }]],
    },
    "Write sent result": {
      main: [[{ node: "Respond 200", type: "main", index: 0 }]],
    },
    "Write failed result": {
      main: [[{ node: "Respond 500", type: "main", index: 0 }]],
    },
  },
  settings: { executionOrder: "v1", saveManualExecutions: true },
  tags: [],
};

const prepareOverdueCode = `
const crypto = require('crypto');
const base = '${convexSiteUrl}';
const secret = $env.LENDLOOP_OUTBOUND_SECRET;
if (!secret) return [{ json: { error: 'missing_configuration' } }];
const tz = '${timezone}';
const date = new Intl.DateTimeFormat('en-CA', { timeZone: tz, year: 'numeric', month: '2-digit', day: '2-digit' }).format(new Date());
const body = JSON.stringify({ date });
const timestamp = String(Math.floor(Date.now() / 1000));
const path = '/automation/overdue';
const digest = crypto.createHash('sha256').update(body).digest('hex');
const canonical = timestamp + '.POST.' + path + '.' + digest;
const signature = crypto.createHmac('sha256', secret).update(canonical).digest('hex');
return [{ json: { date, url: base + path, body, timestamp, signature } }];
`.trim();

const prepareReminderResultCode = `
const crypto = require('crypto');
const base = '${convexSiteUrl}';
const secret = $env.LENDLOOP_OUTBOUND_SECRET;
const reminder = $('Split reminders').item.json;
if (!secret) return [{ json: { error: 'missing_configuration' } }];
const body = JSON.stringify({
  reminderKey: reminder.reminderKey,
  status: 'sent',
});
const timestamp = String(Math.floor(Date.now() / 1000));
const path = '/automation/reminder-result';
const digest = crypto.createHash('sha256').update(body).digest('hex');
const canonical = timestamp + '.POST.' + path + '.' + digest;
const signature = crypto.createHmac('sha256', secret).update(canonical).digest('hex');
return [{ json: { url: base + path, body, timestamp, signature, reminderKey: reminder.reminderKey } }];
`.trim();

const prepareFailedReminderResultCode = `
const crypto = require('crypto');
const base = '${convexSiteUrl}';
const secret = $env.LENDLOOP_OUTBOUND_SECRET;
const reminder = $('Split reminders').item.json;
if (!secret) return [{ json: { error: 'missing_configuration' } }];
const errorMessage = String($json.error?.message ?? $json.error ?? 'email_failed').slice(0, 500);
const body = JSON.stringify({
  reminderKey: reminder.reminderKey,
  status: 'failed',
  error: errorMessage,
});
const timestamp = String(Math.floor(Date.now() / 1000));
const path = '/automation/reminder-result';
const digest = crypto.createHash('sha256').update(body).digest('hex');
const canonical = timestamp + '.POST.' + path + '.' + digest;
const signature = crypto.createHmac('sha256', secret).update(canonical).digest('hex');
return [{ json: { url: base + path, body, timestamp, signature, reminderKey: reminder.reminderKey } }];
`.trim();

const overdueWorkflow = {
  name: "LendLoop — overdue reminders",
  active: false,
  nodes: [
    {
      parameters: {
        rule: { interval: [{ field: "cronExpression", expression: "0 8 * * *" }] },
      },
      id: "lendloop-overdue-schedule",
      name: "Daily 08:00 America/Bogota",
      type: "n8n-nodes-base.scheduleTrigger",
      typeVersion: 1.2,
      position: [-620, 0],
    },
    {
      parameters: {},
      id: "lendloop-overdue-manual",
      name: "Manual trigger",
      type: "n8n-nodes-base.manualTrigger",
      typeVersion: 1,
      position: [-620, 160],
    },
    {
      parameters: { jsCode: prepareOverdueCode },
      id: "lendloop-overdue-sign-get",
      name: "Prepare overdue request",
      type: "n8n-nodes-base.code",
      typeVersion: 2,
      position: [-400, 0],
    },
    {
      parameters: {
        method: "POST",
        url: "={{ $json.url }}",
        sendHeaders: true,
        headerParameters: {
          parameters: outboundHeaders,
        },
        sendBody: true,
        contentType: "raw",
        rawContentType: "application/json",
        body: "={{ $json.body }}",
        options: { timeout: 15000 },
      },
      id: "lendloop-overdue-fetch",
      name: "Fetch overdue loans",
      type: "n8n-nodes-base.httpRequest",
      typeVersion: 4.2,
      position: [-180, 0],
      retryOnFail: true,
      maxTries: 3,
      waitBetweenTries: 2000,
    },
    {
      parameters: { fieldToSplitOut: "reminders", include: "noOtherFields" },
      id: "lendloop-overdue-split",
      name: "Split reminders",
      type: "n8n-nodes-base.splitOut",
      typeVersion: 1,
      position: [40, 0],
    },
    {
      parameters: {
        fromEmail: fromEmail,
        toEmail: "={{ $json.borrowerEmail }}",
        subject: "=LendLoop: {{ $json.toolName }} is overdue",
        emailFormat: "text",
        text: `=Hello {{ $json.borrowerName }},

The loan for "{{ $json.toolName }}" was due on {{ $json.endDate }} and is {{ $json.daysOverdue }} day(s) overdue.

Please coordinate the return with the owner, or open LendLoop: ${appUrl}/dashboard/requests

This is an automated reminder.`,
        options: {},
      },
      id: "lendloop-overdue-email",
      name: "Send reminder email",
      type: "n8n-nodes-base.emailSend",
      typeVersion: 2.1,
      position: [260, 0],
      credentials: smtpCredential,
      retryOnFail: true,
      maxTries: 3,
      waitBetweenTries: 2000,
      onError: "continueErrorOutput",
    },
    {
      parameters: { jsCode: prepareReminderResultCode },
      id: "lendloop-overdue-sign-result",
      name: "Prepare sent result",
      type: "n8n-nodes-base.code",
      typeVersion: 2,
      position: [480, -40],
    },
    {
      parameters: { jsCode: prepareFailedReminderResultCode },
      id: "lendloop-overdue-sign-failed",
      name: "Prepare failed result",
      type: "n8n-nodes-base.code",
      typeVersion: 2,
      position: [480, 180],
    },
    {
      parameters: {
        method: "POST",
        url: "={{ $json.url }}",
        sendHeaders: true,
        headerParameters: {
          parameters: outboundHeaders,
        },
        sendBody: true,
        contentType: "raw",
        rawContentType: "application/json",
        body: "={{ $json.body }}",
        options: { timeout: 15000 },
      },
      id: "lendloop-overdue-writeback",
      name: "Write reminder result",
      type: "n8n-nodes-base.httpRequest",
      typeVersion: 4.2,
      position: [700, -40],
      retryOnFail: true,
      maxTries: 3,
      waitBetweenTries: 2000,
    },
    {
      parameters: {
        method: "POST",
        url: "={{ $json.url }}",
        sendHeaders: true,
        headerParameters: {
          parameters: outboundHeaders,
        },
        sendBody: true,
        contentType: "raw",
        rawContentType: "application/json",
        body: "={{ $json.body }}",
        options: { timeout: 15000 },
      },
      id: "lendloop-overdue-writeback-failed",
      name: "Write failed result",
      type: "n8n-nodes-base.httpRequest",
      typeVersion: 4.2,
      position: [700, 180],
      retryOnFail: true,
      maxTries: 3,
      waitBetweenTries: 2000,
    },
    {
      parameters: {
        fromEmail: fromEmail,
        toEmail: alertEmail,
        subject: "=LendLoop overdue workflow failed",
        emailFormat: "text",
        text: "=An overdue reminder failed. Check the n8n execution and Convex logs.",
        options: {},
      },
      id: "lendloop-overdue-alert",
      name: "Alert on failure",
      type: "n8n-nodes-base.emailSend",
      typeVersion: 2.1,
      position: [900, 180],
      credentials: smtpCredential,
      retryOnFail: true,
      maxTries: 2,
      waitBetweenTries: 2000,
    },
  ],
  connections: {
    "Daily 08:00 America/Bogota": {
      main: [[{ node: "Prepare overdue request", type: "main", index: 0 }]],
    },
    "Manual trigger": {
      main: [[{ node: "Prepare overdue request", type: "main", index: 0 }]],
    },
    "Prepare overdue request": {
      main: [[{ node: "Fetch overdue loans", type: "main", index: 0 }]],
    },
    "Fetch overdue loans": {
      main: [[{ node: "Split reminders", type: "main", index: 0 }]],
    },
    "Split reminders": {
      main: [[{ node: "Send reminder email", type: "main", index: 0 }]],
    },
    "Send reminder email": {
      main: [
        [{ node: "Prepare sent result", type: "main", index: 0 }],
        [{ node: "Prepare failed result", type: "main", index: 0 }],
      ],
    },
    "Prepare sent result": {
      main: [[{ node: "Write reminder result", type: "main", index: 0 }]],
    },
    "Prepare failed result": {
      main: [[{ node: "Write failed result", type: "main", index: 0 }]],
    },
    "Write failed result": {
      main: [[{ node: "Alert on failure", type: "main", index: 0 }]],
    },
  },
  settings: { executionOrder: "v1", saveManualExecutions: true },
  tags: [],
};

const errorHandlerCode = `
const execution = $json.execution ?? {};
const workflow = $json.workflow ?? {};
return [{
  json: {
    subject: 'LendLoop automation failed: ' + (workflow.name ?? 'unknown workflow'),
    text: [
      'Workflow: ' + (workflow.name ?? 'unknown'),
      'Execution: ' + (execution.id ?? 'unknown'),
      'URL: ' + (execution.url ?? 'n/a'),
      'Last node: ' + (execution.lastNodeExecuted ?? 'unknown'),
      'Error: ' + (execution.error?.message ?? 'unknown error'),
    ].join('\\n'),
  },
}];
`.trim();

const errorWorkflow = {
  name: "LendLoop — automation error handler",
  active: false,
  nodes: [
    {
      parameters: {},
      id: "lendloop-error-trigger",
      name: "Error Trigger",
      type: "n8n-nodes-base.errorTrigger",
      typeVersion: 1,
      position: [-400, 0],
    },
    {
      parameters: { jsCode: errorHandlerCode },
      id: "lendloop-error-format",
      name: "Format error",
      type: "n8n-nodes-base.code",
      typeVersion: 2,
      position: [-180, 0],
    },
    {
      parameters: {
        fromEmail: fromEmail,
        toEmail: alertEmail,
        subject: "={{ $json.subject }}",
        emailFormat: "text",
        text: "={{ $json.text }}",
        options: {},
      },
      id: "lendloop-error-email",
      name: "Email the alert",
      type: "n8n-nodes-base.emailSend",
      typeVersion: 2.1,
      position: [40, 0],
      credentials: smtpCredential,
      retryOnFail: true,
      maxTries: 3,
      waitBetweenTries: 2000,
      onError: "continueRegularOutput",
    },
    {
      parameters: {
        authentication: "webhook",
        operation: "sendLegacy",
        content: "={{ $json.subject }}\n{{ $json.text }}",
        options: {},
      },
      id: "lendloop-error-discord",
      name: "Discord alert",
      type: "n8n-nodes-base.discord",
      typeVersion: 2,
      position: [40, 180],
      credentials: discordCredential,
      onError: "continueRegularOutput",
    },
  ],
  connections: {
    "Error Trigger": {
      main: [[{ node: "Format error", type: "main", index: 0 }]],
    },
    "Format error": {
      main: [
        [
          { node: "Email the alert", type: "main", index: 0 },
          { node: "Discord alert", type: "main", index: 0 },
        ],
      ],
    },
  },
  settings: { executionOrder: "v1", saveManualExecutions: true },
  tags: [],
};

const workflows = [
  ["request-notification.json", requestWorkflow],
  ["overdue-reminders.json", overdueWorkflow],
  ["error-handler.json", errorWorkflow],
];

for (const [file, workflow] of workflows) {
  writeFileSync(resolve(outDir, file), `${JSON.stringify(workflow, null, 2)}\n`);
  console.log(`wrote n8n/workflows/${file}`);
}
