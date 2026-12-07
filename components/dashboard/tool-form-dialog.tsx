"use client";

import { useMutation } from "convex/react";
import { Plus, Save } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";
import { api } from "@/convex/_generated/api";
import type { Id } from "@/convex/_generated/dataModel";
import {
  TOOL_CATEGORIES,
  TOOL_CONDITIONS,
  CATEGORY_LABELS,
  CONDITION_LABELS,
  type ToolCategory,
  type ToolCondition,
} from "@/convex/lib/constants";
import { toolInputSchema } from "@/convex/lib/validation";
import { errorMessage } from "@/lib/errors";
import { Button } from "@/components/ui/button";
import { Dialog } from "@/components/ui/dialog";
import { Input, Label, Select, Textarea } from "@/components/ui/input";

type EditableTool = {
  _id?: Id<"tools">;
  name: string;
  category: ToolCategory;
  condition: ToolCondition;
  description: string;
};

const emptyTool: EditableTool = {
  name: "",
  category: "power-tools",
  condition: "good",
  description: "",
};

export function ToolFormDialog({
  open,
  onOpenChange,
  tool,
  onSaved,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  tool?: EditableTool | null;
  onSaved?: () => void;
}) {
  const createTool = useMutation(api.tools.create);
  const updateTool = useMutation(api.tools.update);
  const [form, setForm] = useState<EditableTool>(tool ? { ...tool, _id: tool._id } : emptyTool);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const editing = Boolean(tool?._id);

  async function submit(event: React.FormEvent) {
    event.preventDefault();
    setError(null);
    const parsed = toolInputSchema.safeParse({
      name: form.name,
      category: form.category,
      condition: form.condition,
      description: form.description,
    });
    if (!parsed.success) {
      setError(parsed.error.issues[0]?.message ?? "Check the tool details.");
      return;
    }

    setBusy(true);
    try {
      if (editing && tool?._id) {
        await updateTool({ toolId: tool._id, ...parsed.data });
        toast.success("Listing updated");
      } else {
        await createTool(parsed.data);
        toast.success("Tool listed", {
          description: "It is now visible on the public board when available.",
        });
      }
      onSaved?.();
      onOpenChange(false);
    } catch (caught) {
      setError(errorMessage(caught));
    } finally {
      setBusy(false);
    }
  }

  return (
    <Dialog
      open={open}
      onOpenChange={onOpenChange}
      title={editing ? "Edit listing" : "List a tool"}
      description="Only signed-in neighbors can list tools. Your name is shown to other members, never on the public board."
    >
      <form onSubmit={submit} className="space-y-4">
        <div>
          <Label htmlFor="tool-name">Tool name</Label>
          <Input
            id="tool-name"
            value={form.name}
            maxLength={80}
            onChange={(event) => setForm((current) => ({ ...current, name: event.target.value }))}
            placeholder="DeWalt 20V drill"
            required
          />
        </div>
        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <Label htmlFor="tool-category">Category</Label>
            <Select
              id="tool-category"
              value={form.category}
              onChange={(event) =>
                setForm((current) => ({
                  ...current,
                  category: event.target.value as ToolCategory,
                }))
              }
            >
              {TOOL_CATEGORIES.map((category) => (
                <option key={category} value={category}>
                  {CATEGORY_LABELS[category]}
                </option>
              ))}
            </Select>
          </div>
          <div>
            <Label htmlFor="tool-condition">Condition</Label>
            <Select
              id="tool-condition"
              value={form.condition}
              onChange={(event) =>
                setForm((current) => ({
                  ...current,
                  condition: event.target.value as ToolCondition,
                }))
              }
            >
              {TOOL_CONDITIONS.map((condition) => (
                <option key={condition} value={condition}>
                  {CONDITION_LABELS[condition]}
                </option>
              ))}
            </Select>
          </div>
        </div>
        <div>
          <Label htmlFor="tool-description">Short description</Label>
          <Textarea
            id="tool-description"
            value={form.description}
            maxLength={500}
            onChange={(event) =>
              setForm((current) => ({ ...current, description: event.target.value }))
            }
            placeholder="What is included, any quirks, and how to use it safely."
            required
          />
          <p className="mt-1 text-xs text-stone-500">
            Do not include addresses, phone numbers, or other personal data.
          </p>
        </div>
        {error ? (
          <p className="rounded-xl bg-red-50 px-3 py-2 text-sm text-red-700 ring-1 ring-red-200">
            {error}
          </p>
        ) : null}
        <div className="flex justify-end gap-2 pt-1">
          <Button variant="outline" onClick={() => onOpenChange(false)} disabled={busy}>
            Cancel
          </Button>
          <Button type="submit" disabled={busy}>
            {editing ? <Save className="h-4 w-4" /> : <Plus className="h-4 w-4" />}
            {busy ? "Saving…" : editing ? "Save changes" : "Publish listing"}
          </Button>
        </div>
      </form>
    </Dialog>
  );
}
