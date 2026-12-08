export const TOOL_CATEGORIES = [
  "power-tools",
  "garden",
  "kitchen",
  "camping",
  "automotive",
  "electronics",
  "other",
] as const;

export type ToolCategory = (typeof TOOL_CATEGORIES)[number];

export const TOOL_CONDITIONS = ["new", "good", "fair", "worn"] as const;

export type ToolCondition = (typeof TOOL_CONDITIONS)[number];

export const REQUEST_STATUSES = [
  "pending",
  "approved",
  "declined",
  "cancelled",
  "returned",
] as const;

export type RequestStatus = (typeof REQUEST_STATUSES)[number];

export const REMINDER_STATUSES = ["pending", "sent", "failed"] as const;

export type ReminderStatus = (typeof REMINDER_STATUSES)[number];

export const USER_ROLES = ["user", "admin"] as const;

export type UserRole = (typeof USER_ROLES)[number];

export const CATEGORY_LABELS: Record<ToolCategory, string> = {
  "power-tools": "Power tools",
  garden: "Garden",
  kitchen: "Kitchen",
  camping: "Camping",
  automotive: "Automotive",
  electronics: "Electronics",
  other: "Other",
};

export const CONDITION_LABELS: Record<ToolCondition, string> = {
  new: "New",
  good: "Good",
  fair: "Fair",
  worn: "Worn",
};

export const STATUS_LABELS: Record<RequestStatus, string> = {
  pending: "Pending",
  approved: "Approved",
  declined: "Declined",
  cancelled: "Cancelled",
  returned: "Returned",
};

export const AUTOMATION_STATUSES = ["pending", "processing", "sent", "failed", "skipped"] as const;

export type AutomationStatus = (typeof AUTOMATION_STATUSES)[number];

/** A claimed notification is retried if the lease expires without a result. */
export const NOTIFICATION_LEASE_MS = 120_000;

/** Upper bound on delivery attempts before an event is marked failed. */
export const MAX_NOTIFICATION_ATTEMPTS = 5;
