"use client";

import { Show, SignInButton, UserButton } from "@clerk/nextjs";
import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { isClerkConfigured } from "@/lib/env";
import { Button } from "./ui/button";

export function AuthActions() {
  if (!isClerkConfigured) {
    return (
      <Link href="/sign-in">
        <Button variant="primary">
          Sign in to lend or borrow
          <ArrowRight className="h-4 w-4" />
        </Button>
      </Link>
    );
  }

  return (
    <div className="flex items-center gap-3">
      <Show when="signed-out">
        <SignInButton mode="modal" fallbackRedirectUrl="/dashboard">
          <Button variant="primary">
            Sign in to lend or borrow
            <ArrowRight className="h-4 w-4" />
          </Button>
        </SignInButton>
      </Show>
      <Show when="signed-in">
        <Link href="/dashboard" className="text-sm font-medium text-stone-600 hover:text-stone-900">
          Dashboard
        </Link>
        <UserButton />
      </Show>
    </div>
  );
}
