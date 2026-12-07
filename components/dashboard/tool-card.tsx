"use client";

import { CalendarPlus, ShieldCheck, Wrench } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import {
  CATEGORY_LABELS,
  CONDITION_LABELS,
  type ToolCategory,
  type ToolCondition,
} from "@/convex/lib/constants";
import type { ToolListItem } from "@/lib/types";

export function ToolCard({
  tool,
  onRequest,
}: {
  tool: ToolListItem;
  onRequest: (tool: ToolListItem) => void;
}) {
  return (
    <Card className="flex flex-col p-5">
      <div className="flex items-start justify-between gap-3">
        <div>
          <Badge tone="neutral">
            {CATEGORY_LABELS[tool.category as ToolCategory] ?? tool.category}
          </Badge>
          <h3 className="mt-3 text-base font-semibold text-stone-900">{tool.name}</h3>
        </div>
        <span className="rounded-xl bg-stone-100 p-2 text-stone-500">
          <Wrench className="h-4 w-4" />
        </span>
      </div>

      <p className="mt-2 line-clamp-3 min-h-[3.75rem] text-sm leading-6 text-stone-500">
        {tool.description}
      </p>

      <div className="mt-4 flex flex-wrap items-center gap-2 text-xs">
        <Badge tone={tool.availableNow ? "success" : "warning"}>
          {tool.availableNow ? "Available now" : "On loan"}
        </Badge>
        <Badge tone="neutral">
          {CONDITION_LABELS[tool.condition as ToolCondition] ?? tool.condition}
        </Badge>
        {tool.ownerTrusted ? (
          <Badge tone="trusted">
            <ShieldCheck className="h-3 w-3" />
            Trusted lender
          </Badge>
        ) : null}
        {tool.pendingCount > 0 ? (
          <span className="text-stone-500">{tool.pendingCount} pending</span>
        ) : null}
      </div>

      <div className="mt-5 flex items-center justify-between gap-3 border-t border-stone-100 pt-4">
        <p className="text-xs text-stone-500">
          Listed by <span className="font-medium text-stone-700">{tool.ownerName}</span>
        </p>
        {tool.isOwner ? (
          <Badge tone="info">Your listing</Badge>
        ) : (
          <Button size="sm" onClick={() => onRequest(tool)}>
            <CalendarPlus className="h-3.5 w-3.5" />
            Request
          </Button>
        )}
      </div>
    </Card>
  );
}
