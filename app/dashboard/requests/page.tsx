"use client";

import { useMutation, useQuery } from "convex/react";
import { CalendarDays, ChevronDown, ChevronUp, RotateCcw, XCircle } from "lucide-react";
import Link from "next/link";
import { useState } from "react";
import { toast } from "sonner";
import { api } from "@/convex/_generated/api";
import type { Id } from "@/convex/_generated/dataModel";
import { formatDateOnly } from "@/lib/format";
import { errorMessage } from "@/lib/errors";
import type { MyRequest } from "@/lib/types";
import { ActivityTimeline } from "@/components/dashboard/activity-timeline";
import { StatusBadge } from "@/components/dashboard/status-badge";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { EmptyState } from "@/components/ui/empty-state";
import { PageHeader } from "@/components/ui/page-header";
import { LoadingBlock } from "@/components/ui/spinner";

export default function MyRequestsPage() {
  const requests = useQuery(api.requests.listMine);
  const cancelRequest = useMutation(api.requests.cancel);
  const markReturned = useMutation(api.requests.markReturned);
  const [expanded, setExpanded] = useState<Id<"loanRequests"> | null>(null);
  const [busyId, setBusyId] = useState<Id<"loanRequests"> | null>(null);

  async function run(action: () => Promise<unknown>, request: MyRequest, success: string) {
    setBusyId(request._id);
    try {
      await action();
      toast.success(success);
    } catch (caught) {
      toast.error(errorMessage(caught));
    } finally {
      setBusyId(null);
    }
  }

  return (
    <div className="space-y-6">
      <PageHeader
        title="My requests"
        description="Requests you sent to other neighbors, with automation activity for each loan."
      />

      {requests === undefined ? (
        <LoadingBlock label="Loading your requests…" />
      ) : requests.length === 0 ? (
        <EmptyState
          icon={<CalendarDays className="h-6 w-6" />}
          title="No requests yet"
          description="Browse the neighborhood and request a tool for the dates you need."
          action={
            <Link href="/dashboard">
              <Button>Browse tools</Button>
            </Link>
          }
        />
      ) : (
        <div className="space-y-4">
          {requests
            .slice()
            .sort((left, right) => right.createdAt - left.createdAt)
            .map((request) => {
              const isExpanded = expanded === request._id;
              return (
                <Card key={request._id} className="p-5">
                  <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
                    <div>
                      <div className="flex flex-wrap items-center gap-2">
                        <StatusBadge status={request.status} />
                        <Badge tone="neutral">{request.toolName}</Badge>
                      </div>
                      <h2 className="mt-2 text-base font-semibold text-stone-900">
                        {formatDateOnly(request.startDate)} → {formatDateOnly(request.endDate)}
                      </h2>
                      <p className="mt-1 text-sm text-stone-500">
                        Owner: {request.ownerName}
                        {request.message ? ` · “${request.message}”` : ""}
                      </p>
                    </div>
                    <div className="flex flex-wrap gap-2">
                      {request.status === "pending" ? (
                        <Button
                          variant="outline"
                          size="sm"
                          disabled={busyId === request._id}
                          onClick={() =>
                            void run(
                              () => cancelRequest({ requestId: request._id }),
                              request,
                              "Request cancelled",
                            )
                          }
                        >
                          <XCircle className="h-3.5 w-3.5" />
                          Cancel
                        </Button>
                      ) : null}
                      {request.status === "approved" ? (
                        <Button
                          variant="outline"
                          size="sm"
                          disabled={busyId === request._id}
                          onClick={() =>
                            void run(
                              () => markReturned({ requestId: request._id }),
                              request,
                              "Loan marked as returned",
                            )
                          }
                        >
                          <RotateCcw className="h-3.5 w-3.5" />
                          Mark returned
                        </Button>
                      ) : null}
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => setExpanded(isExpanded ? null : request._id)}
                      >
                        Activity
                        {isExpanded ? (
                          <ChevronUp className="h-3.5 w-3.5" />
                        ) : (
                          <ChevronDown className="h-3.5 w-3.5" />
                        )}
                      </Button>
                    </div>
                  </div>
                  {isExpanded ? (
                    <div className="mt-4 border-t border-stone-100 pt-4">
                      <ActivityTimeline requestId={request._id} />
                    </div>
                  ) : null}
                </Card>
              );
            })}
        </div>
      )}
    </div>
  );
}
