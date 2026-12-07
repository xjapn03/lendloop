"use client";

import { SignInButton, SignedIn, SignedOut, UserButton } from "@clerk/nextjs";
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
      <SignedOut>
        <SignInButton mode="modal" fallbackRedirectUrl="/dashboard">
          <Button variant="primary">
            Sign in to lend or borrow
            <ArrowRight className="h-4 w-4" />
          </Button>
        </SignInButton>
      </SignedOut>
      <SignedIn>
        <Link href="/dashboard" className="text-sm font-medium text-stone-600 hover:text-stone-900">
          Dashboard
        </Link>
        <UserButton />
      </SignedIn>
    </div>
  );
}
