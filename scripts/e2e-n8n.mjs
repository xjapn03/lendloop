#!/usr/bin/env node
/**
 * End-to-end test for the generated n8n workflows.
 *
 * It starts n8n + Postgres + Mailpit with Docker Compose, imports the workflows
 * and Header Auth/SMTP credentials, runs them against a small fake Convex HTTP
 * server, and asserts the claim/result contract and the delivered email.
 *
 * Run: npm run test:e2e:n8n
 */
import { spawn } from "node:child_process";
import { createHash, randomUUID } from "node:crypto";
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import http from "node:http";
import { tmpdir } from "node:os";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const root = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const composeFile = join(root, "n8n/compose.yaml");
const runId = randomUUID();
const inboundSecret = `e2e-inbound-${runId}`;
const outboundSecret = `e2e-outbound-${runId}`;
const convexPort = 3211;
const n8nUrl = "http://127.0.0.1:5678";
const mailpitUrl = "http://127.0.0.1:8025";

const state = { claims: [], results: [], overdueRequests: [], reminderResults: [] };

function isN8nContainer(name) {
  return name.endsWith("_n8n_1") || name.endsWith("-n8n-1");
}

function sha256(value) {
  return createHash("sha256").update(value).digest("hex");
}

function json(response, body, status = 200) {
  response.writeHead(status, { "Content-Type": "application/json" });
  response.end(JSON.stringify(body));
}

function readBody(request) {
  return new Promise((resolveBody, reject) => {
    const chunks = [];
    request.on("data", (chunk) => chunks.push(chunk));
    request.on("end", () => resolveBody(Buffer.concat(chunks).toString("utf8")));
    request.on("error", reject);
  });
}

function verify(request, rawBody) {
  const secret = request.headers["x-lendloop-secret"] ?? "";
  if (secret !== outboundSecret) return "invalid_secret";
  const timestamp = Number(request.headers["x-lendloop-timestamp"] ?? NaN);
  if (!Number.isFinite(timestamp) || Math.abs(Date.now() / 1000 - timestamp) > 300) {
    return "timestamp_out_of_window";
  }
  const bodyHash = String(request.headers["x-lendloop-body-sha256"] ?? "").toLowerCase();
  if (bodyHash !== sha256(rawBody).toLowerCase()) return "invalid_body_hash";
  return null;
}

const server = http.createServer(async (request, response) => {
  const url = new URL(request.url, `http://127.0.0.1:${convexPort}`);
  if (request.method === "GET" && url.pathname === "/health") {
    json(response, { ok: true });
    return;
  }

  const rawBody = await readBody(request);
  const authError = verify(request, rawBody);
  if (authError) {
    json(response, { error: authError }, 401);
    return;
  }

  let body = {};
  try {
    body = rawBody ? JSON.parse(rawBody) : {};
  } catch {
    json(response, { error: "invalid_json" }, 400);
    return;
  }

  if (url.pathname === "/automation/notification-claim") {
    state.claims.push(body);
    json(response, { ok: true, proceed: true, status: "claimed" });
    return;
  }
  if (url.pathname === "/automation/notification-result") {
    state.results.push(body);
    json(response, { ok: true, ignored: false });
    return;
  }
  if (url.pathname === "/automation/overdue") {
    state.overdueRequests.push(body);
    json(response, {
      date: body.date,
      reminders: [
        {
          reminderKey: `e2e-loan:${body.date}`,
          loanId: "e2e-loan",
          toolName: "E2E overdue saw",
          borrowerName: "E2E Borrower",
          borrowerEmail: "borrower@example.com",
          endDate: "2026-01-01",
          daysOverdue: 7,
        },
      ],
    });
    return;
  }
  if (url.pathname === "/automation/reminder-result") {
    state.reminderResults.push(body);
    json(response, { ok: true });
    return;
  }

  json(response, { error: "not_found" }, 404);
});

function compose(args) {
  return ["compose", "-f", composeFile, ...args];
}

function run(command, args, { env = {}, capture = false } = {}) {
  return new Promise((resolveRun, reject) => {
    const child = spawn(command, args, {
      cwd: root,
      env: { ...process.env, ...env },
      stdio: capture ? ["ignore", "pipe", "pipe"] : "inherit",
    });
    let stdout = "";
    let stderr = "";
    if (capture) {
      child.stdout.on("data", (chunk) => (stdout += chunk));
      child.stderr.on("data", (chunk) => (stderr += chunk));
    }
    child.on("error", reject);
    child.on("exit", (code) => {
      if (code === 0) resolveRun({ stdout, stderr });
      else reject(new Error(`${command} ${args.join(" ")} exited ${code}\n${stdout}\n${stderr}`));
    });
  });
}

async function waitFor(label, predicate, timeoutMs = 60_000) {
  const started = Date.now();
  while (Date.now() - started < timeoutMs) {
    if (await predicate()) return;
    await new Promise((resolveWait) => setTimeout(resolveWait, 1_000));
  }
  throw new Error(`Timed out waiting for ${label}.`);
}

async function waitForN8nReady(container) {
  await waitFor(
    "n8n startup logs",
    async () => {
      const logs = await run("docker", ["logs", container], { capture: true });
      const text = `${logs.stdout}\n${logs.stderr}`;
      return text.includes("Editor is now accessible") || text.includes("n8n ready");
    },
    180_000,
  );
  // Give the publication/migration workers a moment to settle after the log line.
  await new Promise((resolveWait) => setTimeout(resolveWait, 3_000));
}

async function httpStatus(url) {
  try {
    const response = await fetch(url);
    return response.status;
  } catch {
    return 0;
  }
}

const composeEnv = {
  POSTGRES_PASSWORD: `e2e-postgres-${runId}`,
  N8N_ENCRYPTION_KEY: `e2e-encryption-${runId}`,
  LENDLOOP_TIMEZONE: "America/Bogota",
  N8N_IMAGE: process.env.N8N_IMAGE ?? "docker.io/n8nio/n8n:2.21.0",
};

function replaceCredentialIds(workflow) {
  for (const node of workflow.nodes ?? []) {
    for (const credential of Object.values(node.credentials ?? {})) {
      if (!credential || typeof credential !== "object") continue;
      if (credential.id === "REPLACE_WITH_N8N_INBOUND_HEADER_CREDENTIAL_ID") {
        credential.id = "e2e-inbound";
        credential.name = "LendLoop inbound secret";
      }
      if (credential.id === "REPLACE_WITH_N8N_OUTBOUND_HEADER_CREDENTIAL_ID") {
        credential.id = "e2e-outbound";
        credential.name = "LendLoop outbound secret";
      }
      if (credential.id === "REPLACE_WITH_N8N_SMTP_CREDENTIAL_ID") {
        credential.id = "e2e-smtp";
        credential.name = "LendLoop SMTP";
      }
    }
  }
}

async function main() {
  await new Promise((resolveListen) => server.listen(convexPort, "0.0.0.0", resolveListen));
  console.log(`fake Convex listening on http://0.0.0.0:${convexPort}`);

  const workDir = mkdtempSync(join(tmpdir(), "lendloop-e2e-"));
  let container = "";

  try {
    console.log("starting n8n, Postgres, and Mailpit…");
    await run("docker", compose(["up", "-d"]), { env: composeEnv });

    await waitFor("n8n health", async () => (await httpStatus(`${n8nUrl}/healthz`)) === 200);
    await waitFor("Mailpit", async () => (await httpStatus(`${mailpitUrl}/api/v1/info`)) === 200);

    const containerNames = (
      await run("docker", ["ps", "--format", "{{.Names}}"], { capture: true })
    ).stdout
      .split("\n")
      .map((name) => name.trim())
      .filter(Boolean);
    container = containerNames.find(isN8nContainer) ?? "";
    if (!container) throw new Error("Could not find the n8n container.");
    await waitForN8nReady(container);

    console.log("generating workflows for the fake Convex server…");
    await run(process.execPath, ["scripts/generate-n8n-workflows.mjs"], {
      env: {
        N8N_WORKFLOWS_DIR: workDir,
        CONVEX_SITE_URL: `http://host.docker.internal:${convexPort}`,
        LENDLOOP_APP_URL: "http://127.0.0.1:3000",
        LENDLOOP_FROM_EMAIL: "LendLoop <e2e@example.com>",
        LENDLOOP_ALERT_EMAIL: "owner@example.com",
        LENDLOOP_TIMEZONE: "America/Bogota",
      },
    });

    const credentials = [
      {
        id: "e2e-inbound",
        name: "LendLoop inbound secret",
        type: "httpHeaderAuth",
        data: { name: "X-LendLoop-Secret", value: inboundSecret },
      },
      {
        id: "e2e-outbound",
        name: "LendLoop outbound secret",
        type: "httpHeaderAuth",
        data: { name: "X-LendLoop-Secret", value: outboundSecret },
      },
      {
        id: "e2e-smtp",
        name: "LendLoop SMTP",
        type: "smtp",
        data: {
          user: "",
          password: "",
          host: "mailpit",
          port: 1025,
          secure: false,
          disableStartTls: false,
          hostName: "",
        },
      },
    ];
    const credentialsFile = join(workDir, "credentials.json");
    writeFileSync(credentialsFile, JSON.stringify(credentials));

    async function copyToContainer(localPath, remotePath) {
      await run("docker", ["cp", localPath, `${container}:${remotePath}`]);
    }

    await copyToContainer(credentialsFile, "/tmp/e2e-credentials.json");
    await run("docker", [
      "exec",
      "-u",
      "node",
      container,
      "n8n",
      "import:credentials",
      "--input=/tmp/e2e-credentials.json",
    ]);

    const workflows = [
      ["request-notification.json", "e2e-request"],
      ["overdue-reminders.json", "e2e-overdue"],
      ["error-handler.json", "e2e-error"],
    ];

    for (const [file, id] of workflows) {
      const workflow = JSON.parse(readFileSync(join(workDir, file), "utf8"));
      workflow.id = id;
      workflow.name = `E2E ${workflow.name}`;
      replaceCredentialIds(workflow);
      const localPath = join(workDir, `${id}.json`);
      writeFileSync(localPath, JSON.stringify(workflow));
      await copyToContainer(localPath, `/tmp/${id}.json`);
      await run("docker", [
        "exec",
        "-u",
        "node",
        container,
        "n8n",
        "import:workflow",
        `--input=/tmp/${id}.json`,
      ]);
    }

    for (const id of ["e2e-request", "e2e-overdue"]) {
      await run("docker", [
        "exec",
        "-u",
        "node",
        container,
        "n8n",
        "publish:workflow",
        `--id=${id}`,
      ]);
    }

    // The running instance applies CLI publication changes on its own, but a
    // restart makes the webhook visible immediately and deterministically.
    await run("docker", compose(["restart", "n8n"]), { env: composeEnv });
    await waitFor(
      "n8n health after restart",
      async () => (await httpStatus(`${n8nUrl}/healthz`)) === 200,
    );
    container =
      (await run("docker", ["ps", "--format", "{{.Names}}"], { capture: true })).stdout
        .split("\n")
        .map((name) => name.trim())
        .find(isN8nContainer) ?? container;
    await waitForN8nReady(container);

    console.log("triggering the request notification workflow…");
    const payload = {
      eventId: "e2e-request-1",
      eventType: "request.created",
      occurredAt: new Date().toISOString(),
      request: {
        id: "e2e-request",
        toolName: "E2E drill",
        category: "power-tools",
        startDate: "2026-12-20",
        endDate: "2026-12-22",
        status: "pending",
      },
      recipient: { role: "owner", name: "E2E Owner", email: "owner@example.com" },
      actor: { name: "E2E Borrower" },
    };
    const rawBody = JSON.stringify(payload);
    const response = await fetch(`${n8nUrl}/webhook/lendloop/request-event`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "X-LendLoop-Secret": inboundSecret,
        "X-LendLoop-Key-Id": "v1",
        "X-LendLoop-Timestamp": String(Math.floor(Date.now() / 1000)),
        "X-LendLoop-Body-SHA256": sha256(rawBody),
        "X-LendLoop-Idempotency-Key": payload.eventId,
      },
      body: rawBody,
    });
    const responseBody = await response.json();
    if (!response.ok || responseBody.status !== "sent") {
      throw new Error(`request webhook failed: ${response.status} ${JSON.stringify(responseBody)}`);
    }
    await waitFor("notification claim/result", () => {
      return (
        state.claims.some((claim) => claim.eventKey === payload.eventId) &&
        state.results.some(
          (result) => result.eventKey === payload.eventId && result.status === "sent",
        )
      );
    });
    await waitFor("notification email", async () => {
      const text = await (await fetch(`${mailpitUrl}/api/v1/messages?limit=50`)).text();
      return text.includes("owner@example.com");
    });

    console.log("triggering the overdue reminder workflow…");
    // The CLI execute command starts a task broker on 5679, which the running
    // n8n already owns. Stop the service and run a one-off container instead.
    await run("docker", ["stop", container]);
    await run(
      "docker",
      compose(["run", "--rm", "-T", "--entrypoint", "n8n", "n8n", "execute", "--id=e2e-overdue"]),
      { env: composeEnv },
    );
    await waitFor("overdue request/result", () => {
      return (
        state.overdueRequests.length > 0 &&
        state.reminderResults.some((result) => result.status === "sent")
      );
    });
    await waitFor("overdue email", async () => {
      const text = await (await fetch(`${mailpitUrl}/api/v1/messages?limit=50`)).text();
      return text.includes("borrower@example.com");
    });

    console.log("n8n end-to-end flow passed.");
  } finally {
    await run("docker", compose(["down", "-v"]), { env: composeEnv }).catch(() => {});
    server.close();
    rmSync(workDir, { recursive: true, force: true });
  }
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
