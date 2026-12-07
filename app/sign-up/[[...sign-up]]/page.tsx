import { SignUp } from "@clerk/nextjs";
import { isClerkServerConfigured } from "@/lib/env";
import { SetupNotice } from "@/components/ui/setup-notice";

export default function SignUpPage() {
  if (!isClerkServerConfigured) {
    return (
      <main className="container-page py-10">
        <SetupNotice />
      </main>
    );
  }

  return (
    <main className="flex min-h-screen items-center justify-center px-4 py-12">
      <SignUp
        path="/sign-up"
        routing="path"
        signInUrl="/sign-in"
        fallbackRedirectUrl="/dashboard"
      />
    </main>
  );
}
