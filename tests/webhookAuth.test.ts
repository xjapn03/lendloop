import { afterEach, describe, expect, it } from "vitest";
import { signRequest, verifyRequestSignature } from "../convex/lib/hmac";
import { inboundSecrets } from "../convex/lib/webhookAuth";

afterEach(() => {
  delete process.env.N8N_TO_CONVEX_SECRETS;
  delete process.env.N8N_TO_CONVEX_SECRET;
});

describe("webhook authentication helpers", () => {
  it("reads a keyed secret map or falls back to the single secret", () => {
    process.env.N8N_TO_CONVEX_SECRETS = JSON.stringify({ v2: "new", v1: "old" });
    expect(inboundSecrets()).toEqual({ v2: "new", v1: "old" });

    delete process.env.N8N_TO_CONVEX_SECRETS;
    process.env.N8N_TO_CONVEX_SECRET = "single";
    expect(inboundSecrets()).toEqual({ default: "single", v1: "single" });
  });

  it("verifies an HMAC signature with the secret selected by key id", async () => {
    process.env.N8N_TO_CONVEX_SECRETS = JSON.stringify({ v2: "new", v1: "old" });
    const secrets = inboundSecrets();
    const timestamp = "1800000000";
    const method = "POST";
    const path = "/automation/overdue";
    const body = JSON.stringify({ date: "2026-12-09" });
    const signature = await signRequest({ secret: secrets.v2!, timestamp, method, path, body });

    await expect(
      verifyRequestSignature({
        secret: secrets.v2!,
        timestamp,
        signature,
        method,
        path,
        body,
        nowSeconds: Number(timestamp),
      }),
    ).resolves.toEqual({ ok: true });

    await expect(
      verifyRequestSignature({
        secret: secrets.v1!,
        timestamp,
        signature,
        method,
        path,
        body,
        nowSeconds: Number(timestamp),
      }),
    ).resolves.toMatchObject({ ok: false, reason: "invalid_signature" });
  });
});
