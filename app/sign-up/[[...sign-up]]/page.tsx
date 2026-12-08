import { SignUp } from "@clerk/nextjs";
import { isClerkServerConfigured } from "@/lib/env";
import { AuthShell } from "@/components/auth-shell";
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
    <AuthShell mode="sign-up">
      <SignUp
        path="/sign-up"
        routing="path"
        signInUrl="/sign-in"
        fallbackRedirectUrl="/dashboard"
        appearance={{
          variables: { colorPrimary: "#0f766e", borderRadius: "0.75rem" },
          elements: {
            rootBox: "w-full",
            card: "shadow-lg ring-1 ring-stone-200/70",
            socialButtonsBlockButton: "border-stone-300 hover:bg-stone-50",
            formButtonPrimary: "bg-teal-700 hover:bg-teal-800",
            footerActionLink: "text-teal-700 hover:text-teal-800",
          },
        }}
      />
    </AuthShell>
  );
}
