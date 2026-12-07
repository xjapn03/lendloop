"use client";

import { useQuery } from "convex/react";
import { Plus, Wrench } from "lucide-react";
import { useMemo, useState } from "react";
import { api } from "@/convex/_generated/api";
import type { ToolCategory } from "@/convex/lib/constants";
import type { ToolListItem } from "@/lib/types";
import { CategoryFilter } from "@/components/dashboard/category-filter";
import { RequestDialog } from "@/components/dashboard/request-dialog";
import { ToolCard } from "@/components/dashboard/tool-card";
import { ToolFormDialog } from "@/components/dashboard/tool-form-dialog";
import { Button } from "@/components/ui/button";
import { EmptyState } from "@/components/ui/empty-state";
import { PageHeader } from "@/components/ui/page-header";
import { LoadingBlock } from "@/components/ui/spinner";

export default function BrowsePage() {
  const tools = useQuery(api.tools.list);
  const [category, setCategory] = useState<ToolCategory | "all">("all");
  const [selectedTool, setSelectedTool] = useState<ToolListItem | null>(null);
  const [requestOpen, setRequestOpen] = useState(false);
  const [createOpen, setCreateOpen] = useState(false);

  const filtered = useMemo(() => {
    if (!tools) return [];
    return category === "all" ? tools : tools.filter((tool) => tool.category === category);
  }, [tools, category]);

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
            <Plus className="h-4 w-4" />
            List a tool
          </Button>
        }
      />

      <CategoryFilter value={category} onChange={setCategory} />

      {tools === undefined ? (
        <LoadingBlock label="Loading tools from Convex…" />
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
              <Plus className="h-4 w-4" />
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
