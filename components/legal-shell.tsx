import Link from "next/link";
import { Repeat2 } from "lucide-react";
import type { ReactNode } from "react";

export function LegalShell({
  title,
  updated,
  children,
}: {
  title: string;
  updated: string;
  children: ReactNode;
}) {
  return (
    <div className="min-h-screen">
      <header className="border-b border-stone-200/80 bg-[#faf9f7]/90 backdrop-blur">
        <div className="container-page flex h-16 items-center justify-between">
          <Link href="/" className="flex items-center gap-2">
            <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-teal-700 text-white shadow-sm">
              <Repeat2 className="h-5 w-5" aria-hidden />
            </span>
            <span className="text-lg font-semibold tracking-tight">LendLoop</span>
          </Link>
          <Link
            href="/"
            className="text-sm font-medium text-stone-600 transition hover:text-stone-900"
          >
            Back to the board
          </Link>
        </div>
      </header>

      <main className="container-page py-12 md:py-16">
        <div className="mx-auto max-w-3xl">
          <p className="text-xs font-medium uppercase tracking-[0.18em] text-teal-700">Legal</p>
          <h1 className="mt-2 text-3xl font-semibold tracking-tight text-stone-950 sm:text-4xl">
            {title}
          </h1>
          <p className="mt-3 text-sm text-stone-500">Last updated: {updated}</p>
          <div className="mt-10 space-y-8 text-sm leading-7 text-stone-600 [&_a]:font-medium [&_a]:text-teal-700 [&_a:hover]:text-teal-800 [&_h2]:text-base [&_h2]:font-semibold [&_h2]:text-stone-900 [&_li]:pl-1 [&_ul]:list-disc [&_ul]:space-y-1.5 [&_ul]:pl-5">
            {children}
          </div>
        </div>
      </main>

      <footer className="border-t border-stone-200/80">
        <div className="container-page py-8">
          <div className="mx-auto flex max-w-3xl flex-wrap items-center gap-x-3 gap-y-1 text-xs text-stone-500">
            <Link href="/privacy" className="font-medium hover:text-stone-900">
              Privacy Policy
            </Link>
            <span aria-hidden>·</span>
            <Link href="/terms" className="font-medium hover:text-stone-900">
              Terms of Service
            </Link>
            <span aria-hidden>·</span>
            <a href="mailto:juan.perazap03@gmail.com" className="font-medium hover:text-stone-900">
              Contact
            </a>
          </div>
          <p className="mx-auto mt-2 max-w-3xl text-xs text-stone-500">
            LendLoop — a neighborhood tool-lending board.
          </p>
        </div>
      </footer>
    </div>
  );
}
