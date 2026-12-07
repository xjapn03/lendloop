"use client";

import { useQuery } from "convex/react";
import { BellRing, CheckCircle2, History, XCircle } from "lucide-react";
import { api } from "@/convex/_generated/api";
import type { Id } from "@/convex/_generated/dataModel";
import { formatDateTime, relativeTime } from "@/lib/format";
import { Spinner } from "@/components/ui/spinner";

const kindLabels: Record<string, string> = {
  "request.created": "Request created",
  "request.approved": "Request approved",
  "request.declined": "Request declined",
  "request.cancelled": "Request cancelled",
  "request.returned": "Loan marked returned",
  "overdue.reminder": "Overdue reminder",
};

export function ActivityTimeline({ requestId }: { requestId: Id<"loanRequests"> }) {
  const events = useQuery(api.requests.activity, { requestId });

  if (events === undefined) {
    return (
      <div className="flex items-center gap-2 text-xs text-stone-500">
        <Spinner /> Loading activity…
      </div>
    );
  }

  if (events.length === 0) {
    return (
      <p className="flex items-center gap-2 text-xs text-stone-500">
        <History className="h-3.5 w-3.5" /> No automation activity yet.
      </p>
    );
  }

  return (
    <ol className="space-y-3">
      {events.slice(0, 8).map((event) => {
        const failed = event.status === "failed";
        const sent = event.status === "sent" || event.status === "recorded";
        return (
          <li key={event.id} className="flex gap-2.5">
            <span
              className={
                failed
                  ? "mt-0.5 text-red-600"
                  : sent
                    ? "mt-0.5 text-emerald-600"
                    : "mt-0.5 text-amber-600"
              }
            >
              {failed ? (
                <XCircle className="h-4 w-4" />
              ) : sent ? (
                <CheckCircle2 className="h-4 w-4" />
              ) : (
                <BellRing className="h-4 w-4" />
              )}
            </span>
            <div>
              <p className="text-xs font-medium text-stone-800">
                {kindLabels[event.kind] ?? event.kind}
                <span className="ml-1.5 font-normal text-stone-400">
                  {event.status !== "recorded" ? `· ${event.status}` : ""}
                </span>
              </p>
              <p className="text-[11px] text-stone-500" title={formatDateTime(event.createdAt)}>
                {relativeTime(event.createdAt)}
                {event.message ? ` · ${event.message}` : ""}
              </p>
            </div>
          </li>
        );
      })}
    </ol>
  );
}
