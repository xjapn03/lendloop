"use client";

import { useMutation, useQuery } from "convex/react";
import { Edit3, Inbox, Plus, Trash2, Wrench } from "lucide-react";
import Link from "next/link";
import { useState } from "react";
import { toast } from "sonner";
import { api } from "@/convex/_generated/api";
import { CATEGORY_LABELS, CONDITION_LABELS, type ToolCategory } from "@/convex/lib/constants";
import { errorMessage } from "@/lib/errors";
import type { MyTool } from "@/lib/types";
import { ToolFormDialog } from "@/components/dashboard/tool-form-dialog";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { ConfirmDialog } from "@/components/ui/confirm-dialog";
import { EmptyState } from "@/components/ui/empty-state";
import { PageHeader } from "@/components/ui/page-header";
import { LoadingBlock } from "@/components/ui/spinner";

export default function MyListingsPage() {
  const tools = useQuery(api.tools.myListings);
  const removeTool = useMutation(api.tools.remove);
  const [formOpen, setFormOpen] = useState(false);
  const [editing, setEditing] = useState<MyTool | null>(null);
  const [deleting, setDeleting] = useState<MyTool | null>(null);
  const [busy, setBusy] = useState(false);

  function openCreate() {
    setEditing(null);
    setFormOpen(true);
  }

  function openEdit(tool: MyTool) {
    setEditing(tool);
    setFormOpen(true);
  }

  async function confirmDelete() {
    if (!deleting) return;
    setBusy(true);
    try {
      await removeTool({ toolId: deleting._id });
      toast.success("Listing removed", {
        description: "Pending requests were cancelled. Existing loan history is preserved.",
      });
      setDeleting(null);
    } catch (caught) {
      toast.error(errorMessage(caught));
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="space-y-6">
      <PageHeader
        title="My listings"
        description="Create, edit, and retire the tools you lend. Removing a listing is a soft delete for auditability."
        action={
          <Button onClick={openCreate}>
            <Plus className="h-4 w-4" />
            List a tool
          </Button>
        }
      />

      {tools === undefined ? (
        <LoadingBlock label="Loading your listings…" />
      ) : tools.length === 0 ? (
        <EmptyState
          icon={<Wrench className="h-6 w-6" />}
          title="You have not listed a tool yet"
          description="Add the first one. You can edit or remove it at any time."
          action={
            <Button onClick={openCreate}>
              <Plus className="h-4 w-4" />
              List a tool
            </Button>
          }
        />
      ) : (
        <div className="grid gap-4 lg:grid-cols-2">
          {tools.map((tool) => (
            <Card key={tool._id} className="p-5">
              <div className="flex items-start justify-between gap-3">
                <div>
                  <Badge tone="neutral">
                    {CATEGORY_LABELS[tool.category as ToolCategory] ?? tool.category}
                  </Badge>
                  <h2 className="mt-2 text-base font-semibold text-stone-900">{tool.name}</h2>
                  <p className="mt-1 line-clamp-2 text-sm text-stone-500">{tool.description}</p>
                </div>
                <Badge tone={tool.availableNow ? "success" : "warning"}>
                  {tool.availableNow ? "Available" : "On loan"}
                </Badge>
              </div>
              <div className="mt-4 flex flex-wrap items-center gap-2 text-xs text-stone-500">
                <Badge tone="neutral">
                  {CONDITION_LABELS[tool.condition as keyof typeof CONDITION_LABELS] ??
                    tool.condition}
                </Badge>
                <span>{tool.pendingCount} pending requests</span>
              </div>
              <div className="mt-5 flex flex-wrap items-center justify-between gap-2 border-t border-stone-100 pt-4">
                <Link
                  href="/dashboard/incoming"
                  className="inline-flex items-center gap-1.5 text-xs font-medium text-teal-700 hover:text-teal-900"
                >
                  <Inbox className="h-3.5 w-3.5" />
                  View incoming requests
                </Link>
                <div className="flex gap-2">
                  <Button variant="outline" size="sm" onClick={() => openEdit(tool)}>
                    <Edit3 className="h-3.5 w-3.5" />
                    Edit
                  </Button>
                  <Button variant="ghost" size="sm" onClick={() => setDeleting(tool)}>
                    <Trash2 className="h-3.5 w-3.5" />
                    Remove
                  </Button>
                </div>
              </div>
            </Card>
          ))}
        </div>
      )}

      <ToolFormDialog
        key={`${editing?._id ?? "new"}-${formOpen}`}
        open={formOpen}
        onOpenChange={setFormOpen}
        tool={editing}
        onSaved={() => setEditing(null)}
      />
      <ConfirmDialog
        open={Boolean(deleting)}
        onOpenChange={(open) => !open && setDeleting(null)}
        title={`Remove ${deleting?.name ?? "this listing"}?`}
        description="The listing disappears from the board and pending requests are cancelled. If there are approved loans, removal is blocked until they are returned or cancelled."
        confirmLabel="Remove listing"
        destructive
        busy={busy}
        onConfirm={confirmDelete}
      />
    </div>
  );
}
