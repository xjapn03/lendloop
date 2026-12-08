import { convexTest } from "convex-test";
import { describe, expect, it } from "vitest";
import type { Doc } from "../_generated/dataModel";
import schema from "../schema";
import {
  AUTOMATION_STATUSES,
  TOOL_CATEGORIES,
  TOOL_CONDITIONS,
  USER_ROLES,
  type AutomationStatus,
  type ToolCategory,
  type ToolCondition,
  type UserRole,
} from "../lib/constants";

const modules = import.meta.glob("../**/*.ts");

// Compile-time guard: the derived validators must keep the literal union types.
const category: Doc<"tools">["category"] = "garden";
const condition: Doc<"tools">["condition"] = "good";
const role: Doc<"users">["role"] = "admin";
const eventStatus: Doc<"automationEvents">["status"] = "processing";
const categoryType: ToolCategory = category;
const conditionType: ToolCondition = condition;
const roleType: UserRole = role;
const eventStatusType: AutomationStatus = eventStatus;
void categoryType;
void conditionType;
void roleType;
void eventStatusType;

describe("schema validators stay in sync with constants", () => {
  it("accepts every category, condition, role, and automation status", async () => {
    const t = convexTest(schema, modules);
    const now = Date.now();
    const ownerId = await t.run((ctx) =>
      ctx.db.insert("users", {
        tokenIdentifier: "test|validator-owner",
        subject: "validator-owner",
        name: "Validator Owner",
        email: "validator-owner@example.com",
        role: "user",
        trustedLender: false,
        createdAt: now,
        updatedAt: now,
      }),
    );

    for (const category of TOOL_CATEGORIES) {
      await t.run((ctx) =>
        ctx.db.insert("tools", {
          ownerId,
          name: `Tool ${category}`,
          category,
          condition: "good",
          description: "A tool used for the validator drift test.",
          isDeleted: false,
          createdAt: now,
          updatedAt: now,
        }),
      );
    }

    for (const condition of TOOL_CONDITIONS) {
      await t.run((ctx) =>
        ctx.db.insert("tools", {
          ownerId,
          name: `Condition ${condition}`,
          category: "other",
          condition,
          description: "A tool used for the validator drift test.",
          isDeleted: false,
          createdAt: now,
          updatedAt: now,
        }),
      );
    }

    for (const role of USER_ROLES) {
      await t.run((ctx) =>
        ctx.db.insert("users", {
          tokenIdentifier: `test|validator-${role}`,
          subject: `validator-${role}`,
          name: `Validator ${role}`,
          email: `validator-${role}@example.com`,
          role,
          trustedLender: false,
          createdAt: now,
          updatedAt: now,
        }),
      );
    }

    for (const status of AUTOMATION_STATUSES) {
      await t.run((ctx) =>
        ctx.db.insert("automationEvents", {
          idempotencyKey: `validator:${status}`,
          kind: "validator",
          status,
          attempts: 1,
          createdAt: now,
          updatedAt: now,
        }),
      );
    }
  });

  it("rejects a value outside the constants", async () => {
    const t = convexTest(schema, modules);
    const now = Date.now();
    const ownerId = await t.run((ctx) =>
      ctx.db.insert("users", {
        tokenIdentifier: "test|validator-invalid",
        subject: "validator-invalid",
        name: "Validator Invalid",
        email: "validator-invalid@example.com",
        role: "user",
        trustedLender: false,
        createdAt: now,
        updatedAt: now,
      }),
    );

    await expect(
      t.run((ctx) =>
        ctx.db.insert("tools", {
          ownerId,
          name: "Invalid tool",
          category: "not-a-category" as never,
          condition: "good",
          description: "A tool that should fail the schema validator.",
          isDeleted: false,
          createdAt: now,
          updatedAt: now,
        }),
      ),
    ).rejects.toThrow();
  });
});
