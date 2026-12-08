import { z } from "zod";
import { TOOL_CATEGORIES, TOOL_CONDITIONS } from "./constants";
import { isValidDateOnly, validateDateRange } from "./dates";

const cleanText = (min: number, max: number) =>
  z
    .string()
    .trim()
    .min(min, `Use at least ${min} characters.`)
    .max(max, `Use at most ${max} characters.`);

export const toolInputSchema = z.object({
  name: cleanText(3, 80),
  category: z.enum(TOOL_CATEGORIES),
  condition: z.enum(TOOL_CONDITIONS),
  description: cleanText(10, 500),
});

export type ToolInput = z.infer<typeof toolInputSchema>;

export const requestInputSchema = z
  .object({
    toolId: z.string().min(1),
    startDate: z.string().refine(isValidDateOnly, "Use a valid date."),
    endDate: z.string().refine(isValidDateOnly, "Use a valid date."),
    message: z.string().trim().max(300, "Use at most 300 characters.").optional(),
  })
  .superRefine((value, ctx) => {
    const error = validateDateRange(value.startDate, value.endDate);
    if (error) ctx.addIssue({ code: "custom", message: error, path: ["endDate"] });
  });

export type RequestInput = z.infer<typeof requestInputSchema>;

export const reminderResultSchema = z.object({
  reminderKey: z.string().min(1).max(200),
  status: z.enum(["sent", "failed"]),
  providerMessageId: z.string().max(300).optional(),
  error: z.string().max(500).optional(),
});

export const notificationResultSchema = z.object({
  eventKey: z.string().min(1).max(300),
  status: z.enum(["sent", "failed"]),
  error: z.string().max(500).optional(),
  leaseToken: z.string().min(1).max(200).optional(),
});

export const claimNotificationSchema = z.object({
  eventKey: z.string().min(1).max(300),
  deliveryId: z.string().min(1).max(200),
});

export const overdueQuerySchema = z.object({
  date: z.string().refine(isValidDateOnly, "Use a valid date."),
});
