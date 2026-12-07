export const clerkPublishableKey = process.env.NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY ?? "";
export const clerkSecretKey = process.env.CLERK_SECRET_KEY ?? "";
export const convexUrl = process.env.NEXT_PUBLIC_CONVEX_URL ?? "";
export const convexSiteUrl = process.env.NEXT_PUBLIC_CONVEX_SITE_URL ?? "";
export const appUrl = process.env.NEXT_PUBLIC_APP_URL ?? "http://localhost:3000";

/** Client-safe check: the publishable key is the only Clerk value exposed to the browser. */
export const isClerkConfigured = clerkPublishableKey.length > 0;
/** Server-only check for middleware and auth pages. */
export const isClerkServerConfigured = isClerkConfigured && clerkSecretKey.length > 0;
export const isConvexConfigured = convexUrl.length > 0;
