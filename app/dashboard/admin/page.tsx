"use client";

import { useMutation, useQuery } from "convex/react";
import {
  AlertTriangle,
  CheckCircle2,
  Shield,
  ShieldCheck,
  ShieldOff,
  Trash2,
  Users,
  Wrench,
} from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";
import { api } from "@/convex/_generated/api";
import type { Id } from "@/convex/_generated/dataModel";
import { formatDateOnly, relativeTime } from "@/lib/format";
import { errorMessage } from "@/lib/errors";
import type { AdminOverview, AutomationActivity, AutomationHealth } from "@/lib/types";
import { StatusBadge } from "@/components/dashboard/status-badge";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { ConfirmDialog } from "@/components/ui/confirm-dialog";
import { EmptyState } from "@/components/ui/empty-state";
import { PageHeader } from "@/components/ui/page-header";
import { LoadingBlock } from "@/components/ui/spinner";

export default function AdminPage() {
  const me = useQuery(api.users.current);
  const overview = useQuery(api.admin.overview, me?.role === "admin" ? {} : "skip") as
    AdminOverview | undefined;
  const automation = useQuery(api.admin.automationActivity, me?.role === "admin" ? {} : "skip") as
    AutomationActivity | undefined;
  const health = useQuery(api.admin.automationHealth, me?.role === "admin" ? {} : "skip") as
    AutomationHealth | undefined;
  const setTrusted = useMutation(api.admin.setTrustedLender);
  const removeTool = useMutation(api.admin.removeTool);
  const [busyUser, setBusyUser] = useState<Id<"users"> | null>(null);
  const [removing, setRemoving] = useState<{ _id: Id<"tools">; name: string } | null>(null);
  const [busyTool, setBusyTool] = useState(false);

  if (me === undefined) return <LoadingBlock label="Checking permissions…" />;

  if (me?.role !== "admin") {
    return (
      <EmptyState
        icon={<Shield className="h-6 w-6" />}
        title="Administrator access required"
        description="This page is hidden from non-admin users, and Convex rejects the underlying queries and mutations."
      />
    );
  }

  if (overview === undefined) return <LoadingBlock label="Loading admin overview…" />;

  async function toggleTrusted(userId: Id<"users">, trusted: boolean) {
    setBusyUser(userId);
    try {
      await setTrusted({ userId, trusted });
      toast.success(trusted ? "Trusted lender granted" : "Trusted lender revoked");
    } catch (caught) {
      toast.error(errorMessage(caught));
    } finally {
      setBusyUser(null);
    }
  }

  async function confirmRemove() {
    if (!removing) return;
    setBusyTool(true);
    try {
      await removeTool({ toolId: removing._id });
      toast.success("Listing removed");
      setRemoving(null);
    } catch (caught) {
      toast.error(errorMessage(caught));
    } finally {
      setBusyTool(false);
    }
  }

  return (
    <div className="space-y-8">
      <PageHeader
        title="Admin"
        description="Remove listings, inspect every loan, and grant the Trusted Lender badge. Every action is audited."
      />

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {[
          { label: "Neighbors", value: overview.counts.users, icon: Users },
          { label: "Active tools", value: overview.counts.tools, icon: Wrench },
          { label: "Pending requests", value: overview.counts.pendingRequests, icon: Shield },
          { label: "Approved loans", value: overview.counts.approvedLoans, icon: ShieldCheck },
        ].map((stat) => (
          <Card key={stat.label} className="p-5">
            <div className="flex items-center justify-between">
              <p className="text-xs font-semibold uppercase tracking-wide text-stone-500">
                {stat.label}
              </p>
              <stat.icon className="h-4 w-4 text-stone-400" />
            </div>
            <p className="mt-2 text-3xl font-semibold tracking-tight text-stone-900">
              {stat.value}
            </p>
          </Card>
        ))}
      </div>

      <section className="space-y-3">
        <h2 className="text-lg font-semibold tracking-tight text-stone-900">Neighbors</h2>
        <Card className="overflow-hidden">
          <div className="overflow-x-auto">
            <table className="min-w-full divide-y divide-stone-100 text-sm">
              <thead className="bg-stone-50 text-left text-xs uppercase tracking-wide text-stone-500">
                <tr>
                  <th className="px-4 py-3 font-semibold">Name</th>
                  <th className="px-4 py-3 font-semibold">Email</th>
                  <th className="px-4 py-3 font-semibold">Role</th>
                  <th className="px-4 py-3 font-semibold">Trusted</th>
                  <th className="px-4 py-3 text-right font-semibold">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-stone-100">
                {overview.users.map((user) => (
                  <tr key={user._id}>
                    <td className="px-4 py-3 font-medium text-stone-900">{user.name}</td>
                    <td className="px-4 py-3 text-stone-500">{user.email || "—"}</td>
                    <td className="px-4 py-3">
                      <Badge tone={user.role === "admin" ? "warning" : "neutral"}>
                        {user.role}
                      </Badge>
                    </td>
                    <td className="px-4 py-3">
                      {user.trustedLender ? (
                        <Badge tone="trusted">
                          <ShieldCheck className="h-3 w-3" /> Trusted
                        </Badge>
                      ) : (
                        <span className="text-xs text-stone-400">No</span>
                      )}
                    </td>
                    <td className="px-4 py-3 text-right">
                      <Button
                        variant="outline"
                        size="sm"
                        disabled={busyUser === user._id}
                        onClick={() => void toggleTrusted(user._id, !user.trustedLender)}
                      >
                        {user.trustedLender ? (
                          <ShieldOff className="h-3.5 w-3.5" />
                        ) : (
                          <ShieldCheck className="h-3.5 w-3.5" />
                        )}
                        {user.trustedLender ? "Revoke" : "Mark trusted"}
                      </Button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Card>
      </section>

      <section className="space-y-3">
        <h2 className="text-lg font-semibold tracking-tight text-stone-900">Tools</h2>
        <div className="grid gap-3 lg:grid-cols-2">
          {overview.tools.map((tool) => (
            <Card key={tool._id} className="flex items-center justify-between gap-4 p-4">
              <div>
                <div className="flex flex-wrap items-center gap-2">
                  <p className="font-medium text-stone-900">{tool.name}</p>
                  {tool.isDeleted ? <Badge tone="danger">Removed</Badge> : null}
                </div>
                <p className="mt-1 text-xs text-stone-500">
                  {tool.category} · {tool.condition} · {tool.ownerName}
                </p>
              </div>
              {tool.isDeleted ? null : (
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => setRemoving({ _id: tool._id, name: tool.name })}
                >
                  <Trash2 className="h-3.5 w-3.5" />
                  Remove
                </Button>
              )}
            </Card>
          ))}
        </div>
      </section>

      <section className="space-y-3">
        <h2 className="text-lg font-semibold tracking-tight text-stone-900">All loans</h2>
        <Card className="overflow-hidden">
          <div className="overflow-x-auto">
            <table className="min-w-full divide-y divide-stone-100 text-sm">
              <thead className="bg-stone-50 text-left text-xs uppercase tracking-wide text-stone-500">
                <tr>
                  <th className="px-4 py-3 font-semibold">Tool</th>
                  <th className="px-4 py-3 font-semibold">Owner</th>
                  <th className="px-4 py-3 font-semibold">Borrower</th>
                  <th className="px-4 py-3 font-semibold">Dates</th>
                  <th className="px-4 py-3 font-semibold">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-stone-100">
                {overview.requests.map((request) => (
                  <tr key={request._id}>
                    <td className="px-4 py-3 font-medium text-stone-900">{request.toolName}</td>
                    <td className="px-4 py-3 text-stone-600">{request.ownerName}</td>
                    <td className="px-4 py-3 text-stone-600">{request.borrowerName}</td>
                    <td className="px-4 py-3 text-stone-500">
                      {formatDateOnly(request.startDate)} → {formatDateOnly(request.endDate)}
                    </td>
                    <td className="px-4 py-3">
                      <StatusBadge status={request.status} />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Card>
      </section>

      <section className="space-y-3">
        <div>
          <h2 className="text-lg font-semibold tracking-tight text-stone-900">Automation</h2>
          <p className="mt-1 text-sm text-stone-500">
            Latest n8n write-backs and overdue reminders. Failures stay visible here even if email
            delivery is down.
          </p>
        </div>
        {health ? (
          health.events.failed > 0 || health.events.stale > 0 || health.reminders.failed > 0 ? (
            <Card className="border-amber-200 bg-amber-50/70 p-4">
              <div className="flex items-start gap-3">
                <AlertTriangle className="mt-0.5 h-5 w-5 shrink-0 text-amber-600" aria-hidden />
                <div className="min-w-0">
                  <p className="text-sm font-semibold text-amber-900">Automation needs attention</p>
                  <p className="mt-0.5 text-sm text-amber-800">
                    {health.events.failed} failed event{health.events.failed === 1 ? "" : "s"} ·{" "}
                    {health.events.stale} stale lease{health.events.stale === 1 ? "" : "s"} ·{" "}
                    {health.reminders.failed} failed reminder
                    {health.reminders.failed === 1 ? "" : "s"}
                  </p>
                  {health.lastError ? (
                    <p className="mt-1 truncate text-xs text-amber-700">
                      Last error: {health.lastError}
                    </p>
                  ) : null}
                  {!health.discordConfigured ? (
                    <p className="mt-1 text-xs text-amber-700">
                      Discord alerts are not configured; failures are only visible here.
                    </p>
                  ) : null}
                </div>
              </div>
            </Card>
          ) : (
            <div className="flex items-center gap-2 text-sm text-emerald-700">
              <CheckCircle2 className="h-4 w-4" aria-hidden />
              Automation is healthy.
            </div>
          )
        ) : null}
        <div className="grid gap-4 lg:grid-cols-2">
          <Card className="overflow-hidden">
            <div className="border-b border-stone-100 px-4 py-3">
              <p className="text-sm font-semibold text-stone-900">Notification events</p>
            </div>
            {automation === undefined ? (
              <div className="px-4 py-6 text-sm text-stone-500">Loading automation events…</div>
            ) : automation.events.length === 0 ? (
              <div className="px-4 py-6 text-sm text-stone-500">No notification events yet.</div>
            ) : (
              <ul className="divide-y divide-stone-100">
                {automation.events.map((event) => (
                  <li key={event._id} className="flex items-start justify-between gap-3 px-4 py-3">
                    <div className="min-w-0">
                      <p className="truncate text-sm font-medium text-stone-900">{event.kind}</p>
                      <p className="truncate text-xs text-stone-500">
                        {event.lastError ??
                          `${event.attempts} attempt${event.attempts === 1 ? "" : "s"}`}
                      </p>
                    </div>
                    <div className="flex shrink-0 flex-col items-end gap-1">
                      <Badge
                        tone={
                          event.status === "sent"
                            ? "success"
                            : event.status === "failed"
                              ? "danger"
                              : "neutral"
                        }
                      >
                        {event.status}
                      </Badge>
                      <span className="text-[11px] text-stone-400">
                        {relativeTime(event.updatedAt)}
                      </span>
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </Card>
          <Card className="overflow-hidden">
            <div className="border-b border-stone-100 px-4 py-3">
              <p className="text-sm font-semibold text-stone-900">Overdue reminders</p>
            </div>
            {automation === undefined ? (
              <div className="px-4 py-6 text-sm text-stone-500">Loading reminders…</div>
            ) : automation.reminders.length === 0 ? (
              <div className="px-4 py-6 text-sm text-stone-500">No reminders yet.</div>
            ) : (
              <ul className="divide-y divide-stone-100">
                {automation.reminders.map((reminder) => (
                  <li
                    key={reminder._id}
                    className="flex items-start justify-between gap-3 px-4 py-3"
                  >
                    <div className="min-w-0">
                      <p className="text-sm font-medium text-stone-900">
                        Reminder {reminder.reminderDate}
                      </p>
                      <p className="truncate text-xs text-stone-500">
                        {reminder.error ?? reminder.reminderKey}
                      </p>
                    </div>
                    <div className="flex shrink-0 flex-col items-end gap-1">
                      <Badge
                        tone={
                          reminder.status === "sent"
                            ? "success"
                            : reminder.status === "failed"
                              ? "danger"
                              : "neutral"
                        }
                      >
                        {reminder.status}
                      </Badge>
                      <span className="text-[11px] text-stone-400">
                        {relativeTime(reminder.updatedAt)}
                      </span>
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </Card>
        </div>
      </section>

      <ConfirmDialog
        open={Boolean(removing)}
        onOpenChange={(open) => !open && setRemoving(null)}
        title={`Remove ${removing?.name ?? "this listing"}?`}
        description="The listing is soft-deleted, pending requests are cancelled, and approved loans are cancelled and their borrowers notified. The action is recorded in the audit log."
        confirmLabel="Remove listing"
        destructive
        busy={busyTool}
        onConfirm={confirmRemove}
      />
    </div>
  );
}
