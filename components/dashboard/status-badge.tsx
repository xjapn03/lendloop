import { Badge } from "@/components/ui/badge";
import { STATUS_LABELS, type RequestStatus } from "@/convex/lib/constants";

const tones: Record<RequestStatus, "neutral" | "success" | "warning" | "danger" | "info"> = {
  pending: "warning",
  approved: "success",
  declined: "danger",
  cancelled: "neutral",
  returned: "info",
};

export function StatusBadge({ status }: { status: RequestStatus }) {
  return <Badge tone={tones[status]}>{STATUS_LABELS[status]}</Badge>;
}
