import { afterEach, describe, expect, it } from "vitest";
import {
  inboundSecrets,
  isFreshTimestamp,
  sha256Hex,
  timingSafeEqualString,
} from "../convex/lib/webhookAuth";

afterEach(() => {
  delete process.env.N8N_TO_CONVEX_SECRETS;
  delete process.env.N8N_TO_CONVEX_SECRET;
});

describe("webhook authentication helpers", () => {
  it("hashes the exact raw body", async () => {
    await expect(sha256Hex("abc")).resolves.toBe(
      "ba7816bf8f01cfea414140de5dae2223b00361a396177a9cb410ff61f20015ad",
    );
  });

  it("compares secrets without short-circuiting on the first byte", () => {
    expect(timingSafeEqualString("same-secret", "same-secret")).toBe(true);
    expect(timingSafeEqualString("same-secret", "same-secreu")).toBe(false);
    expect(timingSafeEqualString("short", "longer-secret")).toBe(false);
  });

  it("accepts only a fresh timestamp", () => {
    const now = 1_800_000_000;
    expect(isFreshTimestamp(String(now), now)).toBe(true);
    expect(isFreshTimestamp(String(now - 299), now)).toBe(true);
    expect(isFreshTimestamp(String(now - 301), now)).toBe(false);
    expect(isFreshTimestamp("not-a-number", now)).toBe(false);
  });

  it("reads a keyed secret map or falls back to the single secret", () => {
    process.env.N8N_TO_CONVEX_SECRETS = JSON.stringify({ v2: "new", v1: "old" });
    expect(inboundSecrets()).toEqual({ v2: "new", v1: "old" });

    delete process.env.N8N_TO_CONVEX_SECRETS;
    process.env.N8N_TO_CONVEX_SECRET = "single";
    expect(inboundSecrets()).toEqual({ default: "single", v1: "single" });
  });
});
