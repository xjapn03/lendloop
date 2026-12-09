/**
 * Select the inbound HMAC secret by `X-LendLoop-Key-Id`.
 * `N8N_TO_CONVEX_SECRETS` is a JSON object like {"v2":"...","v1":"..."}; a
 * single `N8N_TO_CONVEX_SECRET` is accepted as the `default` and `v1` key for
 * local setups and tests.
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
