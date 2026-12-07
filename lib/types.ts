import type { FunctionReturnType } from "convex/server";
import { api } from "@/convex/_generated/api";

export type PublicTool = FunctionReturnType<typeof api.tools.listPublic>[number];
export type CurrentUser = FunctionReturnType<typeof api.users.current>;
