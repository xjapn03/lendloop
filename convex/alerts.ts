import { v } from "convex/values";
import { internalAction } from "./_generated/server";
import { sendDiscordAlert } from "./lib/alerts";

export const notifyOperator = internalAction({
  args: {
    title: v.string(),
    message: v.string(),
    eventKey: v.optional(v.string()),
  },
  handler: async (_ctx, args) => {
    const sent = await sendDiscordAlert(args);
    return { sent };
  },
});
