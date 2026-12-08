"use client";

import { useQuery } from "convex/react";
import { AlertTriangle, Plus, Wrench } from "lucide-react";
import Link from "next/link";
import { useMemo, useState } from "react";
import { api } from "@/convex/_generated/api";
import { isOverdue } from "@/convex/lib/dates";
import type { ToolCategory } from "@/convex/lib/constants";
import type { ToolListItem } from "@/lib/types";
import { CategoryFilter } from "@/components/dashboard/category-filter";
import { RequestDialog } from "@/components/dashboard/request-dialog";
import { ToolCard } from "@/components/dashboard/tool-card";
import { ToolFormDialog } from "@/components/dashboard/tool-form-dialog";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { EmptyState } from "@/components/ui/empty-state";
import { PageHeader } from "@/components/ui/page-header";
import { Skeleton } from "@/components/ui/skeleton";

export default function BrowsePage() {
  const tools = useQuery(api.tools.list);
  const incoming = useQuery(api.requests.listIncoming);
  const mine = useQuery(api.requests.listMine);
  const [category, setCategory] = useState<ToolCategory | "all">("all");
  const [selectedTool, setSelectedTool] = useState<ToolListItem | null>(null);
  const [requestOpen, setRequestOpen] = useState(false);
  const [createOpen, setCreateOpen] = useState(false);

  const filtered = useMemo(() => {
    if (!tools) return [];
    return category === "all" ? tools : tools.filter((tool) => tool.category === category);
  }, [tools, category]);

  const approvedCount =
    (incoming?.filter((request) => request.status === "approved").length ?? 0) +
    (mine?.filter((request) => request.status === "approved").length ?? 0);
  const overdueCount = [...(incoming ?? []), ...(mine ?? [])].filter(
    (request) => request.status === "approved" && isOverdue(request.endDate),
  ).length;

  function requestTool(tool: ToolListItem) {
    setSelectedTool(tool);
    setRequestOpen(true);
  }

  return (
    <div className="space-y-6">
      <PageHeader
        title="Browse the neighborhood"
        description="Every listed tool, with availability, condition, and owner reputation."
        action={
          <Button onClick={() => setCreateOpen(true)}>
            <Plus className="h-4 w-4" aria-hidden />
            List a tool
          </Button>
        }
      />

      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        {[
          { label: "Tools on the board", value: tools?.length },
          { label: "Available now", value: tools?.filter((tool) => tool.availableNow).length },
          {
            label: "Pending incoming",
            value: incoming?.filter((request) => request.status === "pending").length,
          },
          { label: "Approved loans", value: approvedCount },
        ].map((stat) => (
          <Card key={stat.label} className="p-4">
            <p className="text-xs font-semibold uppercase tracking-wide text-stone-500">
              {stat.label}
            </p>
            <p className="mt-1 text-2xl font-semibold tracking-tight text-stone-900">
              {stat.value === undefined ? "—" : stat.value}
            </p>
          </Card>
        ))}
      </div>

      {overdueCount > 0 ? (
        <div className="flex items-start gap-3 rounded-2xl bg-amber-50 px-4 py-3 text-sm text-amber-900 ring-1 ring-amber-200">
          <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden />
          <p>
            You have {overdueCount} overdue {overdueCount === 1 ? "loan" : "loans"}. Open{" "}
            <Link
              href="/dashboard/requests"
              className="font-semibold underline underline-offset-2"
            >
              My requests
            </Link>{" "}
            or{" "}
            <Link
              href="/dashboard/incoming"
              className="font-semibold underline underline-offset-2"
            >
              Incoming
            </Link>{" "}
            to coordinate the return.
          </p>
        </div>
      ) : null}

      <CategoryFilter value={category} onChange={setCategory} />

      {tools === undefined ? (
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
          {Array.from({ length: 6 }).map((_, index) => (
            <Skeleton key={index} className="h-56" />
          ))}
        </div>
      ) : filtered.length === 0 ? (
        <EmptyState
          icon={<Wrench className="h-6 w-6" />}
          title={tools.length === 0 ? "No tools yet" : "No tools in this category"}
          description={
            tools.length === 0
              ? "Be the first neighbor to list a tool. It will appear on the public board when available."
              : "Try another category or list a tool yourself."
          }
          action={
            <Button onClick={() => setCreateOpen(true)}>
              <Plus className="h-4 w-4" aria-hidden />
              List a tool
            </Button>
          }
        />
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
          {filtered.map((tool) => (
            <ToolCard key={tool._id} tool={tool} onRequest={requestTool} />
          ))}
        </div>
      )}

      <RequestDialog
        key={`${selectedTool?._id ?? "none"}-${requestOpen}`}
        tool={selectedTool}
        open={requestOpen}
        onOpenChange={setRequestOpen}
        onCreated={() => setSelectedTool(null)}
      />
      <ToolFormDialog key={`new-${createOpen}`} open={createOpen} onOpenChange={setCreateOpen} />
    </div>
  );
}
