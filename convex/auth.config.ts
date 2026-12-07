import type { AuthConfig } from "convex/server";

/**
 * Clerk JWT template configuration.
 *
 * In Clerk create a JWT template named `convex` with audience `convex`, then set
 * CLERK_JWT_ISSUER_DOMAIN on this Convex deployment:
 *   npx convex env set CLERK_JWT_ISSUER_DOMAIN https://your-app.clerk.accounts.dev
 *
 * The placeholder keeps local type generation and anonymous Convex development
 * working without Clerk; it does not authenticate real users.
 */
export default {
  providers: [
    {
      domain: process.env.CLERK_JWT_ISSUER_DOMAIN ?? "https://clerk.invalid",
      applicationID: "convex",
    },
  ],
} satisfies AuthConfig;
