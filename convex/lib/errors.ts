import { ConvexError } from "convex/values";

export type ErrorCode =
  "UNAUTHENTICATED" | "FORBIDDEN" | "NOT_FOUND" | "VALIDATION" | "CONFLICT" | "INTERNAL";

export function fail(code: ErrorCode, message: string): never {
  throw new ConvexError({ code, message });
}

export function assert(condition: unknown, code: ErrorCode, message: string): asserts condition {
  if (!condition) fail(code, message);
}
