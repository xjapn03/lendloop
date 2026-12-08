const encoder = new TextEncoder();

function toHex(buffer: ArrayBuffer): string {
  return Array.from(new Uint8Array(buffer))
    .map((byte) => byte.toString(16).padStart(2, "0"))
    .join("");
}

export async function sha256Hex(value: string): Promise<string> {
  const digest = await crypto.subtle.digest("SHA-256", encoder.encode(value));
  return toHex(digest);
}

export function timingSafeEqualString(left: string, right: string): boolean {
  const a = left.trim();
  const b = right.trim();
  if (a.length !== b.length) return false;
  let diff = 0;
  for (let i = 0; i < a.length; i += 1) {
    diff |= a.charCodeAt(i) ^ b.charCodeAt(i);
  }
  return diff === 0;
}

export function isFreshTimestamp(
  value: string,
  nowSeconds = Math.floor(Date.now() / 1000),
  toleranceSeconds = 300,
): boolean {
  const timestamp = Number(value);
  if (!Number.isFinite(timestamp)) return false;
  return Math.abs(nowSeconds - timestamp) <= toleranceSeconds;
}

/**
 * Header Auth credentials can be rotated by key id. `N8N_TO_CONVEX_SECRETS`
 * is a JSON object like {"v2":"...","v1":"..."}; a single
 * `N8N_TO_CONVEX_SECRET` is accepted as the `default` and `v1` key for local
 * setups and tests.
 */
export function inboundSecrets(): Record<string, string> {
  const raw = process.env.N8N_TO_CONVEX_SECRETS;
  if (raw) {
    try {
      const parsed = JSON.parse(raw) as Record<string, unknown>;
      const secrets: Record<string, string> = {};
      for (const [key, value] of Object.entries(parsed)) {
        if (typeof value === "string" && value.length > 0) secrets[key] = value;
      }
      if (Object.keys(secrets).length > 0) return secrets;
    } catch {
      // Fall through to the single-secret variable.
    }
  }

  const single = process.env.N8N_TO_CONVEX_SECRET;
  return single ? { default: single, v1: single } : {};
}
