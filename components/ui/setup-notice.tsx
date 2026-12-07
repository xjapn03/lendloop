import { KeyRound } from "lucide-react";
import { Card } from "./card";

export function SetupNotice() {
  return (
    <Card className="mx-auto mt-16 max-w-2xl p-8">
      <div className="mb-4 inline-flex h-10 w-10 items-center justify-center rounded-xl bg-amber-50 text-amber-700 ring-1 ring-amber-200">
        <KeyRound className="h-5 w-5" />
      </div>
      <h1 className="text-xl font-semibold tracking-tight text-stone-900">
        Finish the local setup
      </h1>
      <p className="mt-2 text-sm leading-6 text-stone-600">
        LendLoop needs Clerk and Convex credentials before the authenticated experience can start.
        The public page and the backend tests work without them.
      </p>
      <ol className="mt-5 space-y-3 text-sm text-stone-700">
        <li>
          1. Run <code className="rounded bg-stone-100 px-1.5 py-0.5">npx convex dev</code> and keep
          it running.
        </li>
        <li>
          2. Create a Clerk application, copy the publishable and secret keys into{" "}
          <code className="rounded bg-stone-100 px-1.5 py-0.5">.env.local</code>.
        </li>
        <li>
          3. Create a Clerk JWT template named <strong>convex</strong> with audience{" "}
          <strong>convex</strong>.
        </li>
        <li>
          4. Run{" "}
          <code className="rounded bg-stone-100 px-1.5 py-0.5">
            npx convex env set CLERK_JWT_ISSUER_DOMAIN https://your-app.clerk.accounts.dev
          </code>
          .
        </li>
        <li>
          5. Restart <code className="rounded bg-stone-100 px-1.5 py-0.5">npm run dev</code>.
        </li>
      </ol>
      <p className="mt-5 text-xs text-stone-500">
        See <code>README.md</code> and <code>docs/LOCAL-SETUP.md</code> for the full checklist.
      </p>
    </Card>
  );
}
