import Link from "next/link";
import { BellRing, CalendarCheck, Repeat2, ShieldCheck } from "lucide-react";
import type { ReactNode } from "react";

export function AuthShell({
  children,
  mode,
}: {
  children: ReactNode;
  mode: "sign-in" | "sign-up";
}) {
  return (
    <main className="min-h-screen bg-[#faf9f7]">
      <div className="container-page grid min-h-screen gap-10 py-8 lg:grid-cols-[1fr_minmax(0,420px)] lg:items-center lg:py-12">
        <section className="order-2 lg:order-1">
          <Link href="/" className="inline-flex items-center gap-2">
            <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-teal-700 text-white shadow-sm">
              <Repeat2 className="h-5 w-5" aria-hidden />
            </span>
            <span className="text-xl font-semibold tracking-tight">LendLoop</span>
          </Link>
          <h1 className="mt-8 max-w-xl text-3xl font-semibold leading-tight tracking-tight text-stone-950 sm:text-4xl">
            {mode === "sign-in"
              ? "Welcome back to the neighborhood."
              : "Join the neighborhood tool library."}
          </h1>
          <p className="mt-4 max-w-lg text-base leading-7 text-stone-600">
            Borrow what you need, lend what you don’t, and let automated reminders handle the
            follow-up. Your dashboard only shows the loans you own or borrow.
          </p>
          <ul className="mt-8 space-y-4">
            {[
              {
                icon: CalendarCheck,
                title: "Request a date range",
                copy: "Owners approve or decline from their dashboard.",
              },
              {
                icon: BellRing,
                title: "Automated follow-up",
                copy: "Signed n8n workflows send request updates and overdue reminders.",
              },
              {
                icon: ShieldCheck,
                title: "Rules enforced in Convex",
                copy: "Object-level authorization, not just UI guards.",
              },
            ].map((item) => (
              <li key={item.title} className="flex gap-3">
                <span className="mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-teal-50 text-teal-700 ring-1 ring-teal-100">
                  <item.icon className="h-4 w-4" aria-hidden />
                </span>
                <div>
                  <p className="text-sm font-medium text-stone-900">{item.title}</p>
                  <p className="mt-0.5 text-sm leading-6 text-stone-500">{item.copy}</p>
                </div>
              </li>
            ))}
          </ul>
          <p className="mt-8 text-xs text-stone-500">
            No fees. The public board shows tool name and category only. Sign in with Google or
            email.
          </p>
        </section>
        <section className="order-1 flex justify-center lg:order-2 lg:justify-end">
          <div className="w-full max-w-[420px]">
            {children}
            <p className="mt-4 text-center text-xs leading-5 text-stone-500">
              By continuing, you agree to our{" "}
              <Link href="/terms" className="font-medium text-teal-700 hover:text-teal-800">
                Terms of Service
              </Link>{" "}
              and{" "}
              <Link href="/privacy" className="font-medium text-teal-700 hover:text-teal-800">
                Privacy Policy
              </Link>
              .
            </p>
          </div>
        </section>
      </div>
    </main>
  );
}
