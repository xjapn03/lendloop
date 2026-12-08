import type { FunctionReturnType } from "convex/server";
import { api } from "@/convex/_generated/api";

export type PublicTool = FunctionReturnType<typeof api.tools.listPublic>[number];
export type ToolListItem = FunctionReturnType<typeof api.tools.list>[number];
export type MyTool = FunctionReturnType<typeof api.tools.myListings>[number];
export type MyRequest = FunctionReturnType<typeof api.requests.listMine>[number];
export type IncomingRequest = FunctionReturnType<typeof api.requests.listIncoming>[number];
export type AdminOverview = FunctionReturnType<typeof api.admin.overview>;
export type AutomationActivity = FunctionReturnType<typeof api.admin.automationActivity>;
export type AutomationHealth = FunctionReturnType<typeof api.admin.automationHealth>;
export type CurrentUser = FunctionReturnType<typeof api.users.current>;
export type ActivityItem = FunctionReturnType<typeof api.requests.activity>[number];
