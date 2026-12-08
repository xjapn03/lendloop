import { v, type Validator } from "convex/values";
import {
  AUTOMATION_STATUSES,
  REMINDER_STATUSES,
  REQUEST_STATUSES,
  TOOL_CATEGORIES,
  TOOL_CONDITIONS,
  USER_ROLES,
} from "./constants";

type LiteralValidators<T extends readonly string[]> = {
  [K in keyof T]: Validator<T[K]>;
};

/**
 * Builds a literal union from a non-empty `as const` array. This keeps the
 * Convex serializers in lockstep with the UI-facing lists in `constants.ts`
 * without losing the literal types used by `Doc<...>`.
 */
function literalUnion<const T extends readonly [string, string, ...string[]]>(
  values: T,
): Validator<T[number]> {
  return v.union(
    ...(values.map((value) => v.literal(value)) as LiteralValidators<T>),
  ) as unknown as Validator<T[number]>;
}

export const toolCategoryValidator = literalUnion(TOOL_CATEGORIES);
export const toolConditionValidator = literalUnion(TOOL_CONDITIONS);
export const requestStatusValidator = literalUnion(REQUEST_STATUSES);
export const automationStatusValidator = literalUnion(AUTOMATION_STATUSES);
export const reminderStatusValidator = literalUnion(REMINDER_STATUSES);
export const userRoleValidator = literalUnion(USER_ROLES);
