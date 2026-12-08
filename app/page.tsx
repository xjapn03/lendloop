import Link from "next/link";
import { ConvexHttpClient } from "convex/browser";
import { ArrowRight, BellRing, CalendarCheck, Repeat2, ShieldCheck, Wrench } from "lucide-react";
import { api } from "@/convex/_generated/api";
import { CATEGORY_LABELS, TOOL_CATEGORIES, type ToolCategory } from "@/convex/lib/constants";
import { AuthActions } from "@/components/auth-actions";
import { Badge } from "@/components/ui/badge";
import { Card } from "@/components/ui/card";
import { EmptyState } from "@/components/ui/empty-state";
import type { PublicTool } from "@/lib/types";

export const dynamic = "force-dynamic";

async function getPublicTools(): Promise<PublicTool[]> {
  const url = process.env.NEXT_PUBLIC_CONVEX_URL;
  if (!url) return [];
  try {
    const client = new ConvexHttpClient(url);
    return await client.query(api.tools.listPublic, {});
  } catch {
    return [];
  }
}

export default async function HomePage() {
  const tools = await getPublicTools();

  return (
    <div className="min-h-screen">
      <header className="border-b border-stone-200/80 bg-[#faf9f7]/90 backdrop-blur">
        <div className="container-page flex h-16 items-center justify-between">
          <Link href="/" className="flex items-center gap-2">
            <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-teal-700 text-white shadow-sm">
              <Repeat2 className="h-5 w-5" />
            </span>
            <span className="text-lg font-semibold tracking-tight">LendLoop</span>
          </Link>
          <AuthActions />
        </div>
      </header>

      <main>
        <section className="grid-noise border-b border-stone-200/80">
          <div className="container-page grid gap-10 py-16 md:grid-cols-[1.15fr_0.85fr] md:items-center md:py-24">
            <div>
              <Badge tone="trusted" className="mb-5">
                <ShieldCheck className="h-3.5 w-3.5" />A neighborhood tool library
              </Badge>
              <h1 className="max-w-2xl text-4xl font-semibold leading-[1.05] tracking-tight text-stone-950 sm:text-5xl md:text-6xl">
                Borrow what you need.
                <span className="block text-teal-700">Lend what you don’t.</span>
              </h1>
              <p className="mt-5 max-w-xl text-base leading-7 text-stone-600 sm:text-lg">
                LendLoop helps neighbors share the tools that mostly sit in garages. Request a date
                range, get an answer, and let automated reminders handle the follow-up.
              </p>
              <div className="mt-8 flex flex-wrap items-center gap-3">
                <AuthActions />
                <Link
                  href="#available"
                  className="inline-flex items-center gap-1 text-sm font-medium text-stone-600 hover:text-stone-900"
                >
                  Browse available tools <ArrowRight className="h-4 w-4" />
                </Link>
              </div>
              <p className="mt-4 text-xs text-stone-500">
                No fees. No owner details on the public board. Just tools and dates.
              </p>
            </div>

            <Card className="overflow-hidden p-0">
              <div className="border-b border-stone-200 bg-stone-900 px-6 py-5 text-white">
                <p className="text-xs font-medium uppercase tracking-[0.18em] text-stone-400">
                  Today on the board
                </p>
                <p className="mt-1 text-2xl font-semibold">
                  {tools.length} {tools.length === 1 ? "tool" : "tools"} available
                </p>
              </div>
              <div className="space-y-4 p-6">
                {[
                  {
                    icon: CalendarCheck,
                    title: "Request a date range",
                    copy: "Pick the days you need. Owners approve or decline from their dashboard.",
                  },
                  {
                    icon: BellRing,
                    title: "Automated notifications",
                    copy: "Signed webhooks call n8n when a request changes status.",
                  },
                  {
                    icon: ShieldCheck,
                    title: "Rules enforced in the backend",
                    copy: "Convex checks ownership and roles on every mutation, not just in the UI.",
                  },
                ].map((item) => (
                  <div key={item.title} className="flex gap-3">
                    <span className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-teal-50 text-teal-700 ring-1 ring-teal-100">
                      <item.icon className="h-4 w-4" />
                    </span>
                    <div>
                      <p className="text-sm font-medium text-stone-900">{item.title}</p>
                      <p className="mt-0.5 text-sm leading-6 text-stone-500">{item.copy}</p>
                    </div>
                  </div>
                ))}
              </div>
            </Card>
          </div>
        </section>

        <section className="border-b border-stone-200/80 bg-white">
          <div className="container-page grid grid-cols-2 gap-6 py-8 sm:grid-cols-4">
            {[
              { value: String(tools.length), label: "Tools available now" },
              { value: String(TOOL_CATEGORIES.length), label: "Categories" },
              { value: "3", label: "Automation workflows" },
              { value: "0", label: "Listing fees" },
            ].map((stat) => (
              <div key={stat.label}>
                <p className="text-2xl font-semibold tracking-tight text-stone-900">{stat.value}</p>
                <p className="mt-1 text-xs font-medium uppercase tracking-wide text-stone-500">
                  {stat.label}
                </p>
              </div>
            ))}
          </div>
        </section>

        <section id="available" className="container-page py-16 md:py-20">
          <div className="flex flex-col gap-2 sm:flex-row sm:items-end sm:justify-between">
            <div>
              <p className="text-xs font-semibold uppercase tracking-[0.18em] text-teal-700">
                Available now
              </p>
              <h2 className="mt-2 text-2xl font-semibold tracking-tight text-stone-900">
                Tools your neighbors are willing to lend
              </h2>
            </div>
            <p className="max-w-sm text-sm text-stone-500">
              Public board: name and category only. Sign in to see availability, request dates, and
              manage loans.
            </p>
          </div>

          {tools.length > 0 ? (
            <div className="mt-6 flex flex-wrap gap-2">
              {Object.entries(
                tools.reduce<Record<string, number>>((acc, tool) => {
                  acc[tool.category] = (acc[tool.category] ?? 0) + 1;
                  return acc;
                }, {}),
              ).map(([category, count]) => (
                <Badge key={category} tone="neutral">
                  {CATEGORY_LABELS[category as ToolCategory] ?? category} · {count}
                </Badge>
              ))}
            </div>
          ) : null}

          {tools.length === 0 ? (
            <EmptyState
              className="mt-8"
              icon={<Wrench className="h-6 w-6" />}
              title="No tools on the board yet"
              description="Sign in and list the first tool. The public board updates from Convex."
              action={
                <Link href="/sign-in">
                  <Badge tone="trusted">Sign in to list a tool</Badge>
                </Link>
              }
            />
          ) : (
            <div className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {tools.map((tool) => (
                <Card key={tool._id} className="flex flex-col justify-between p-5">
                  <div>
                    <Badge tone="neutral">
                      {CATEGORY_LABELS[tool.category as ToolCategory] ?? tool.category}
                    </Badge>
                    <h3 className="mt-3 text-base font-semibold text-stone-900">{tool.name}</h3>
                  </div>
                  <p className="mt-4 flex items-center gap-1.5 text-xs font-medium text-emerald-700">
                    <span className="h-1.5 w-1.5 rounded-full bg-emerald-500" />
                    Available for a loan
                  </p>
                </Card>
              ))}
            </div>
          )}
        </section>

        <section className="border-y border-stone-200/80 bg-white">
          <div className="container-page grid gap-6 py-14 md:grid-cols-3">
            {[
              {
                step: "01",
                title: "List a tool",
                copy: "Name, category, condition, and a short description. Edit or remove it later.",
              },
              {
                step: "02",
                title: "Request dates",
                copy: "Pick a range. The owner sees it in their incoming requests view.",
              },
              {
                step: "03",
                title: "Return and close the loop",
                copy: "Approve, decline, and mark returned. The activity log records each step.",
              },
            ].map((item) => (
              <div key={item.step}>
                <p className="font-mono text-xs font-semibold text-teal-700">{item.step}</p>
                <h3 className="mt-2 text-base font-semibold text-stone-900">{item.title}</h3>
                <p className="mt-1 text-sm leading-6 text-stone-500">{item.copy}</p>
              </div>
            ))}
          </div>
        </section>

        <section className="container-page grid gap-6 py-14 md:grid-cols-3">
          {[
            {
              icon: ShieldCheck,
              title: "Authorization in Convex",
              copy: "Every mutation checks the signed-in user, the object, and the role. The UI is defense in depth.",
            },
            {
              icon: BellRing,
              title: "Signed automation",
              copy: "HMAC-SHA256 in both directions, a 300-second replay window, and idempotent write-backs.",
            },
            {
              icon: Repeat2,
              title: "Data minimization",
              copy: "The public board exposes only name, category, and availability. No owner details.",
            },
          ].map((item) => (
            <div key={item.title} className="flex gap-3">
              <span className="mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-stone-900 text-white">
                <item.icon className="h-4 w-4" aria-hidden />
              </span>
              <div>
                <h3 className="text-sm font-semibold text-stone-900">{item.title}</h3>
                <p className="mt-1 text-sm leading-6 text-stone-500">{item.copy}</p>
              </div>
            </div>
          ))}
        </section>

        <section className="border-t border-stone-200/80 bg-stone-900 text-white">
          <div className="container-page flex flex-col items-start justify-between gap-6 py-12 md:flex-row md:items-center">
            <div>
              <p className="text-xs font-semibold uppercase tracking-[0.18em] text-teal-300">
                Ready to lend or borrow?
              </p>
              <h2 className="mt-2 text-2xl font-semibold tracking-tight">
                Start with the tools already on your street.
              </h2>
              <p className="mt-2 max-w-xl text-sm leading-6 text-stone-300">
                Sign in with Google or email, list a tool, and request a date range. The owner
                confirms the return.
              </p>
            </div>
            <Link
              href="/sign-in"
              className="inline-flex shrink-0 items-center gap-2 rounded-xl bg-white px-5 py-3 text-sm font-semibold text-stone-900 transition-colors hover:bg-stone-100"
            >
              Sign in to lend or borrow <ArrowRight className="h-4 w-4" aria-hidden />
            </Link>
          </div>
        </section>
      </main>

      <footer className="container-page flex flex-col gap-2 py-10 text-xs text-stone-500 sm:flex-row sm:items-center sm:justify-between">
        <p>LendLoop — a take-home build for Fluence International.</p>
        <p className="flex flex-wrap items-center gap-x-2 gap-y-1">
          <Link href="/privacy" className="font-medium hover:text-stone-900">
            Privacy
          </Link>
          <span aria-hidden>·</span>
          <Link href="/terms" className="font-medium hover:text-stone-900">
            Terms
          </Link>
          <span aria-hidden>·</span>
          <a
            href="https://github.com/xjapn03/lendloop"
            target="_blank"
            rel="noreferrer"
            className="font-medium hover:text-stone-900"
          >
            Source on GitHub
          </a>
          <span aria-hidden>·</span>
          <span>Next.js · Clerk · Convex · n8n · AWS</span>
        </p>
      </footer>
    </div>
  );
}
