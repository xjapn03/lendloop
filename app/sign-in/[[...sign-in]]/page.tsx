import { SignIn } from "@clerk/nextjs";
import { isClerkServerConfigured } from "@/lib/env";
import { SetupNotice } from "@/components/ui/setup-notice";

export default function SignInPage() {
  if (!isClerkServerConfigured) {
    return (
      <main className="container-page py-10">
        <SetupNotice />
      </main>
    );
  }

  return (
    <main className="flex min-h-screen items-center justify-center px-4 py-12">
      <SignIn
        path="/sign-in"
        routing="path"
        signUpUrl="/sign-up"
        fallbackRedirectUrl="/dashboard"
      />
    </main>
  );
}
