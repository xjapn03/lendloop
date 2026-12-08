"use client";

import { UserButton } from "@clerk/nextjs";
import { useConvexAuth, useMutation, useQuery } from "convex/react";
import { ArrowLeftRight, Boxes, Home, Inbox, LayoutDashboard, Repeat2, Shield } from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, type ReactNode } from "react";
import { api } from "@/convex/_generated/api";
import { cn } from "@/lib/utils";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { LoadingBlock } from "@/components/ui/spinner";

const baseNav = [
  { href: "/dashboard", label: "Browse", icon: LayoutDashboard, exact: true },
  { href: "/dashboard/listings", label: "My listings", icon: Boxes },
  { href: "/dashboard/requests", label: "My requests", icon: ArrowLeftRight },
  { href: "/dashboard/incoming", label: "Incoming", icon: Inbox },
];

export function DashboardShell({ children }: { children: ReactNode }) {
  const pathname = usePathname();
  const { isLoading, isAuthenticated } = useConvexAuth();
  const sync = useMutation(api.users.sync);
  const me = useQuery(api.users.current, isAuthenticated ? {} : "skip");

  useEffect(() => {
    if (!isAuthenticated) return;
    void sync().catch(() => {
      // The UI shows the provisioning state below; errors are visible in Convex logs.
    });
  }, [isAuthenticated, sync]);

  if (isLoading) {
    return (
      <div className="container-page py-16">
        <LoadingBlock label="Checking your session…" />
      </div>
    );
  }

  if (!isAuthenticated) {
    return (
      <div className="container-page py-16">
        <Card className="mx-auto max-w-lg p-8 text-center">
          <h1 className="text-xl font-semibold text-stone-900">Sign in to continue</h1>
          <p className="mt-2 text-sm text-stone-500">
            LendLoop uses Clerk for authentication. Your dashboard is only available to signed-in
            neighbors.
          </p>
          <Link href="/sign-in" className="mt-5 inline-block">
            <Button>Sign in</Button>
          </Link>
        </Card>
      </div>
    );
  }

  if (me === undefined || me === null) {
    return (
      <div className="container-page py-16">
        <LoadingBlock label="Preparing your profile…" />
      </div>
    );
  }

  const nav = [
    ...baseNav,
    ...(me.role === "admin" ? [{ href: "/dashboard/admin", label: "Admin", icon: Shield }] : []),
  ];

  return (
    <div className="min-h-screen">
      <header className="sticky top-0 z-30 border-b border-stone-200/80 bg-[#faf9f7]/95 backdrop-blur">
        <div className="container-page flex h-16 items-center justify-between gap-4">
          <Link href="/dashboard" className="flex items-center gap-2">
            <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-teal-700 text-white shadow-sm">
              <Repeat2 className="h-5 w-5" />
            </span>
            <span className="text-lg font-semibold tracking-tight">LendLoop</span>
          </Link>
          <div className="flex items-center gap-3">
            <Link
              href="/"
              className="hidden text-sm font-medium text-stone-500 hover:text-stone-900 sm:block"
            >
              Public board
            </Link>
            <div className="hidden text-right sm:block">
              <p className="text-xs font-medium text-stone-800">{me.name}</p>
              <p className="text-[11px] text-stone-500">
                {me.trustedLender
                  ? "Trusted lender"
                  : me.role === "admin"
                    ? "Administrator"
                    : "Neighbor"}
              </p>
            </div>
            <UserButton />
          </div>
        </div>
        <nav className="container-page -mb-px flex gap-1 overflow-x-auto pb-0">
          {nav.map((item) => {
            const active = item.exact
              ? pathname === item.href
              : pathname === item.href || pathname.startsWith(`${item.href}/`);
            return (
              <Link
                key={item.href}
                href={item.href}
                className={cn(
                  "flex shrink-0 items-center gap-2 border-b-2 px-3 py-3 text-sm font-medium transition-colors",
                  active
                    ? "border-teal-700 text-teal-800"
                    : "border-transparent text-stone-500 hover:text-stone-900",
                )}
              >
                <item.icon className="h-4 w-4" />
                {item.label}
                {item.href === "/dashboard/admin" ? <Badge tone="warning">Admin</Badge> : null}
              </Link>
            );
          })}
        </nav>
      </header>

      <main className="container-page py-8 md:py-10">{children}</main>

      <footer className="container-page flex flex-wrap items-center gap-x-2 gap-y-1 py-8 text-xs text-stone-400">
        <Home className="h-3.5 w-3.5" aria-hidden />
        <span>LendLoop · authorization enforced in Convex</span>
        <span aria-hidden>·</span>
        <Link href="/privacy" className="hover:text-stone-600">
          Privacy
        </Link>
        <span aria-hidden>·</span>
        <Link href="/terms" className="hover:text-stone-600">
          Terms
        </Link>
      </footer>
    </div>
  );
}
