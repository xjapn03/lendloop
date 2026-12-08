"use client";

import { useMutation } from "convex/react";
import { CalendarRange } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";
import { api } from "@/convex/_generated/api";
import type { Id } from "@/convex/_generated/dataModel";
import { todayInAppZone } from "@/convex/lib/dates";
import { requestInputSchema } from "@/convex/lib/validation";
import { errorMessage } from "@/lib/errors";
import { Button } from "@/components/ui/button";
import { Dialog } from "@/components/ui/dialog";
import { Input, Label, Textarea } from "@/components/ui/input";

export function RequestDialog({
  tool,
  open,
  onOpenChange,
  onCreated,
}: {
  tool: { _id: Id<"tools">; name: string } | null;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onCreated?: () => void;
}) {
  const createRequest = useMutation(api.requests.create);
  const [startDate, setStartDate] = useState(todayInAppZone());
  const [endDate, setEndDate] = useState(todayInAppZone());
  const [message, setMessage] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  if (!tool) return null;

  async function submit(event: React.FormEvent) {
    event.preventDefault();
    if (!tool) return;
    setError(null);
    const parsed = requestInputSchema.safeParse({
      toolId: tool._id,
      startDate,
      endDate,
      message: message.trim() || undefined,
    });
    if (!parsed.success) {
      setError(parsed.error.issues[0]?.message ?? "Check the dates and try again.");
      return;
    }

    setBusy(true);
    try {
      await createRequest({
        toolId: tool._id,
        startDate: parsed.data.startDate,
        endDate: parsed.data.endDate,
        message: parsed.data.message,
      });
      toast.success("Request sent", {
        description: "The owner will see it in their incoming requests.",
      });
      onCreated?.();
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
      title={`Request ${tool.name}`}
      description="Pick a date range. The owner approves or declines; automated reminders follow overdue loans."
    >
      <form onSubmit={submit} className="space-y-4">
        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <Label htmlFor="request-start">Start date</Label>
            <Input
              id="request-start"
              type="date"
              min={todayInAppZone()}
              value={startDate}
              onChange={(event) => setStartDate(event.target.value)}
              required
            />
          </div>
          <div>
            <Label htmlFor="request-end">End date</Label>
            <Input
              id="request-end"
              type="date"
              min={startDate}
              value={endDate}
              onChange={(event) => setEndDate(event.target.value)}
              required
            />
          </div>
        </div>
        <div>
          <Label htmlFor="request-message">Message (optional)</Label>
          <Textarea
            id="request-message"
            maxLength={300}
            value={message}
            onChange={(event) => setMessage(event.target.value)}
            placeholder="I can pick it up Saturday morning and return it Sunday."
          />
          <p className="mt-1 text-xs text-stone-500">Maximum 60 days per loan.</p>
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
            <CalendarRange className="h-4 w-4" />
            {busy ? "Sending…" : "Send request"}
          </Button>
        </div>
      </form>
    </Dialog>
  );
}
