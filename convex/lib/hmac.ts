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

export async function hmacSha256Hex(secret: string, message: string): Promise<string> {
  const key = await crypto.subtle.importKey(
    "raw",
    encoder.encode(secret),
    { name: "HMAC", hash: "SHA-256" },
    false,
    ["sign"],
  );
  const signature = await crypto.subtle.sign("HMAC", key, encoder.encode(message));
  return toHex(signature);
}

/**
 * Both directions sign the exact HTTP shape:
 *   timestamp.method.path.sha256(rawBody)
 * `path` includes the query string, e.g. /automation/overdue?date=2026-12-07.
 */
export async function canonicalString(
  timestamp: string,
  method: string,
  path: string,
  rawBody: string,
): Promise<string> {
  const bodyDigest = await sha256Hex(rawBody);
  return `${timestamp}.${method.toUpperCase()}.${path}.${bodyDigest}`;
}

export async function signRequest(input: {
  secret: string;
  timestamp: string;
  method: string;
  path: string;
  body: string;
}): Promise<string> {
  const canonical = await canonicalString(input.timestamp, input.method, input.path, input.body);
  return hmacSha256Hex(input.secret, canonical);
}

export function timingSafeEqualHex(left: string, right: string): boolean {
  const a = left.trim().toLowerCase();
  const b = right.trim().toLowerCase();
  if (a.length !== b.length) return false;
  let diff = 0;
  for (let i = 0; i < a.length; i += 1) {
    diff |= a.charCodeAt(i) ^ b.charCodeAt(i);
  }
  return diff === 0;
}

export async function verifyRequestSignature(input: {
  secret: string;
  timestamp: string;
  signature: string;
  method: string;
  path: string;
  body: string;
  nowSeconds?: number;
  toleranceSeconds?: number;
}): Promise<{ ok: true } | { ok: false; reason: string }> {
  const timestamp = Number(input.timestamp);
  if (!Number.isFinite(timestamp)) return { ok: false, reason: "invalid_timestamp" };
  const now = input.nowSeconds ?? Math.floor(Date.now() / 1000);
  const tolerance = input.toleranceSeconds ?? 300;
  if (Math.abs(now - timestamp) > tolerance) {
    return { ok: false, reason: "timestamp_out_of_window" };
  }

  const expected = await signRequest({
    secret: input.secret,
    timestamp: input.timestamp,
    method: input.method,
    path: input.path,
    body: input.body,
  });

  const provided = input.signature.replace(/^sha256=/i, "");
  if (!timingSafeEqualHex(expected, provided)) {
    return { ok: false, reason: "invalid_signature" };
  }
  return { ok: true };
}
