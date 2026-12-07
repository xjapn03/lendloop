import { describe, expect, it } from "vitest";
import {
  canonicalString,
  signRequest,
  timingSafeEqualHex,
  verifyRequestSignature,
} from "../convex/lib/hmac";

const secret = "test-secret-with-enough-entropy";
const timestamp = "1770000000";

describe("HMAC request signing", () => {
  it("builds the documented canonical string", async () => {
    const canonical = await canonicalString(timestamp, "post", "/webhook/x?y=1", "{}");
    expect(canonical).toMatch(/^1770000000\.POST\.\/webhook\/x\?y=1\.[a-f0-9]{64}$/);
  });

  it("accepts a valid signature inside the replay window", async () => {
    const body = JSON.stringify({ hello: "world" });
    const signature = await signRequest({
      secret,
      timestamp,
      method: "POST",
      path: "/automation/reminder-result",
      body,
    });
    const result = await verifyRequestSignature({
      secret,
      timestamp,
      signature: `sha256=${signature}`,
      method: "POST",
      path: "/automation/reminder-result",
      body,
      nowSeconds: Number(timestamp),
    });
    expect(result).toEqual({ ok: true });
  });

  it("rejects a wrong secret, tampered body, and stale timestamp", async () => {
    const body = "{}";
    const signature = await signRequest({
      secret,
      timestamp,
      method: "POST",
      path: "/x",
      body,
    });

    await expect(
      verifyRequestSignature({
        secret: "different",
        timestamp,
        signature,
        method: "POST",
        path: "/x",
        body,
        nowSeconds: Number(timestamp),
      }),
    ).resolves.toMatchObject({ ok: false, reason: "invalid_signature" });

    await expect(
      verifyRequestSignature({
        secret,
        timestamp,
        signature,
        method: "POST",
        path: "/x",
        body: '{"tampered":true}',
        nowSeconds: Number(timestamp),
      }),
    ).resolves.toMatchObject({ ok: false, reason: "invalid_signature" });

    await expect(
      verifyRequestSignature({
        secret,
        timestamp,
        signature,
        method: "POST",
        path: "/x",
        body,
        nowSeconds: Number(timestamp) + 301,
      }),
    ).resolves.toMatchObject({ ok: false, reason: "timestamp_out_of_window" });
  });

  it("compares hex strings without early exit semantics", () => {
    expect(timingSafeEqualHex("aabb", "aabb")).toBe(true);
    expect(timingSafeEqualHex("aabb", "aabc")).toBe(false);
    expect(timingSafeEqualHex("aabb", "aabb00")).toBe(false);
  });
});
